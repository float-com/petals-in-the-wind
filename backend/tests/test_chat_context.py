import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import chat, game
from app.catalog import OUTFITS
from app.chat_context import BONDS, WEATHER_LINES, scene_replies
from app.chat_lines import CHAT_LINES
from app.db import Base
from app.inventory import PRODUCTS
from app.life_records import STAGES, LifeProfile, remember
from app.models import User
from app.v2progress import WEATHER, calendar_day


class IntentTests(unittest.TestCase):
    def test_mixed_phrases_and_typos_are_matched_as_whole_words(self):
        for message, intent in (
            ("Hu Tao，今天的 weahter 呢？", "weather"),
            ("ｗｈｅａｔｈｅｒ?", "weather"),
            ("ＨＥＬＬＯＯＯ，胡桃！", "greeting"),
            ("我今天有点 down...", "comfort"),
            ("今天心情不 太好，feeling down", "comfort"),
            ("I’m not happy", "comfort"),
            ("How r u?", "status"),
            ("有一点点 hunrgy", "hungry"),
            ("给我讲个笑…话！", "joke"),
            ("can I rua 一下", "pet"),
            ("今天的 outfit 怎么样？", "outfit"),
            ("What did you eat last time?", "last_snack"),
            ("咱们有多熟？", "bond"),
            ("🥰", "affection"),
            ("I tried to catch the train", "fallback"),
            ("a gamekeeper at the airport", "fallback"),
            ("how is Big G in this weahter?", "friends"),
        ):
            with self.subTest(message=message):
                self.assertEqual(chat.categorize_message(message), intent)
        self.assertEqual(chat.reply_locale("ＨｕＴａｏ 晚安", "en"), "zh")
        self.assertEqual(chat.reply_locale("Tell me a joke 啦", "zh"), "en")
        self.assertEqual(chat.reply_locale("🥰", "zh"), "zh")


class ChatContextTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.sessions = sessionmaker(engine, expire_on_commit=False)
        self.enterContext(patch.object(chat, "SessionLocal", self.sessions))

    def test_turn_uses_this_saves_sky_and_current_outfit_even_after_a_change(self):
        self.assertEqual(set(WEATHER_LINES), set(WEATHER))
        for weather in WEATHER:
            with self.sessions.begin() as db:
                c = game.load_game(db)
                c.outfit = "jade"
                calendar_day(db, c).weather = weather
            for index, (message, ui) in enumerate((("窗外天气如何？", "en"), ("Weather?", "zh"))):
                answer = chat.save_turn(message, ui)
                self.assertEqual(answer.character.atmosphere["weather"], weather)
                self.assertTrue(any(pair[index] in answer.text for pair in WEATHER_LINES[weather]))
        self.assertIn("碧荷听雨", chat.save_turn("你今天穿哪套衣服？", "en").text)
        with self.sessions.begin() as db:
            game.load_game(db).outfit = "neon"
        self.assertIn("Neon Cat", chat.save_turn("What are you wearing?", "zh").text)
        self.assertIn("blank", chat.save_turn("Your favorite outfit?", "zh").text)

    def test_only_an_actual_feeding_in_this_save_counts_as_the_last_treat(self):
        with self.sessions.begin() as db:
            uid = game.load_game(db).user_id
            other = User(username="separate")
            db.add(other)
            db.flush()
            remember(db, other.id, "food", "tanghulu")
            remember(db, uid, "cook", "plum_tea")
        for locale, text in (("zh", "上次吃的是什么？"), ("en", "Last snack?")):
            self.assertIn(chat.save_turn(text, locale).text, CHAT_LINES[locale]["last_snack"])
        with self.sessions.begin() as db:
            today = datetime.now(UTC)
            for _ in range(3):
                remember(db, uid, "food", "plum_cake", today - timedelta(days=1))
            remember(db, uid, "food", "milk_tea", today)
        for locale, message in (("zh", "刚才的点心"), ("en", "Last treat?")):
            answer = chat.save_turn(message, locale).text
            self.assertIn(PRODUCTS["milk_tea"].name.in_locale(locale), answer)
            self.assertIn(PRODUCTS["plum_cake"].name.in_locale(locale),
                          chat.save_turn("你常吃什么？" if locale == "zh" else "Favorite snack?", locale).text)

    def test_all_bond_stages_and_outfits_have_translated_responses(self):
        self.assertEqual(len(BONDS), len(STAGES))
        with self.sessions.begin() as db:
            c = game.load_game(db)
            profile = db.get(LifeProfile, c.user_id)
            for stage, (name, _) in enumerate(BONDS, start=1):
                profile.stage = stage
                for index, lang in enumerate(("zh", "en")):
                    lines = scene_replies(db, c, "bond", lang)
                    self.assertTrue(all(name[index] in line for line in lines))
                    self.assertGreaterEqual(len(set(lines)), 2)
            for code, outfit in OUTFITS.items():
                c.outfit = code
                for lang in ("zh", "en"):
                    lines = scene_replies(db, c, "outfit", lang)
                    self.assertTrue(all(outfit.name.in_locale(lang) in line for line in lines))

    def test_open_turns_avoid_repeating_echoes_and_respect_low_stats(self):
        with self.sessions.begin() as db:
            c = game.load_game(db)
            recent = []
            for _ in range(5):
                answer = chat.choose_reply("👻", c, recent, "en", session=db)
                self.assertNotIn(answer, recent)
                self.assertIn(answer, scene_replies(db, c, "fallback", "en"))
                recent.insert(0, answer)
            c.energy = 10
            self.assertIn(chat.choose_reply("Hello", c, recent, "en", session=db),
                          CHAT_LINES["en"]["tired"])
