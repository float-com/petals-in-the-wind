import unittest
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import chat
from app.chat_lines import LINE_PAIRS
from app.chat_tales import TOPICS, VIGNETTES
from app.chat_threads import POSITIONS, cue_for, is_follow_up
from app.db import Base
from app.models import Character, Chat, User


class ConversationTests(unittest.TestCase):
    def test_every_new_cue_reaches_its_own_group_and_both_openings(self):
        self.assertEqual(TOPICS.keys(), VIGNETTES.keys())
        self.assertEqual(len(POSITIONS), 2 * sum(map(len, LINE_PAIRS.values())))
        c = Character(mood=45, hunger=80, energy=80, level=1, intimacy=10)
        for topic, keywords in TOPICS.items():
            pairs = VIGNETTES[topic]
            self.assertEqual(len(pairs), 8)
            for index, words in enumerate(keywords):
                for word in words:
                    self.assertEqual(chat.categorize_message(word), topic, word)
                start = chat.choose_reply(words[0], c, [], "en")
                self.assertIn(start, (pairs[0][index], pairs[4][index]))
                repeat = chat.choose_reply(words[0], c, [start], "en")
                self.assertEqual({start, repeat}, {pairs[0][index], pairs[4][index]})
            for offset in (0, 4):
                recent = [pairs[offset][0]]
                for step, text in enumerate(("然后呢？", "And then?", "再讲讲！"), 1):
                    recent.insert(0, chat.choose_reply(text, c, recent, "en"))
                    self.assertEqual(recent[0], pairs[offset + step][step % 2])
                self.assertNotEqual(cue_for(recent[0]), "follow")

    def test_whole_follow_ups_and_quiet_endings(self):
        for text in ("and then", "tell me more!", "然后呢", "为什么呢", "继续讲吧"):
            self.assertTrue(is_follow_up(text))
        for text in ("why is it raining", "然后呢，给我讲个笑话", "more tea", "you", "你今天怎么样"):
            self.assertFalse(is_follow_up(text))
        for topic in ("late_work", "awake", "parting", "anger", "setback", "homesick"):
            for index in (3, 7):
                for line in VIGNETTES[topic][index]:
                    self.assertEqual(cue_for(line), "quiet")


class HistoryTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(chat, "SessionLocal", self.sessions))

    def test_bounded_history_with_interleaved_saves_and_concurrent_append(self):
        with self.sessions.begin() as db:
            owner = chat.lock_player(db)
            guest = User(username="someone_else")
            db.add(guest)
            db.flush()
            for i in range(503):
                db.add(Chat(user_id=owner, role="assistant", content=str(i)))
                db.add(Chat(user_id=guest.id, role="assistant", content="private"))
        latest = chat.history("en")
        self.assertEqual(len(latest), 40)
        self.assertEqual(latest[-1].content, "502")
        with self.sessions.begin() as db:
            db.add(Chat(user_id=owner, role="user", content="503"))
        older = chat.history("zh", before_id=latest[0].id)
        future = chat.history("zh", after_id=older[-1].id, limit=41)
        self.assertEqual(future[:-1], latest)
        self.assertEqual(future[-1].content, "503")
        all_rows = older + latest
        while page := chat.history("en", before_id=all_rows[0].id):
            all_rows = page + all_rows
        self.assertEqual([int(r.content) for r in all_rows], list(range(503)))
        with self.assertRaises(HTTPException) as problem:
            chat.history("zh", before_id=100, after_id=52)
        self.assertEqual(problem.exception.status_code, 422)

    def test_follow_ups_use_the_previous_answer_and_change_subject_immediately(self):
        intro = chat.save_turn("讲讲枫丹", "en")
        self.assertLess(intro.sent_id, intro.id)
        self.assertEqual(intro.cue, "follow")
        pos = POSITIONS[intro.text][1]
        self.assertEqual(chat.save_turn("tell me more", "zh").text, VIGNETTES["fontaine"][pos + 1][0])
        self.assertEqual(chat.save_turn("后来呢", "en").text, VIGNETTES["fontaine"][pos + 2][1])
        change = chat.save_turn("Why is it raining on Dragonspine?", "zh")
        self.assertEqual(POSITIONS[change.text][0], "dragonspine")
        chat.save_turn("你今天穿什么？", "zh")
        self.assertIn("Wangsheng", chat.save_turn("tell me more", "en").text)
        bedtime = chat.save_turn("Good night", "en")
        self.assertEqual(bedtime.cue, "quiet")
        self.assertEqual(chat.history("en")[-1].cue, "quiet")
        self.assertIsNone(chat.history("en")[-2].cue)
