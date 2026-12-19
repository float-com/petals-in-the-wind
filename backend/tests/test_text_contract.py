import asyncio
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError

from app import chat, v2data
from app.models import Chat
from tests.local_save import LocalSave


class TextContract(LocalSave):
    handlers = (chat,)

    def test_catalog_rejects_unusable_or_asymmetric_copy_before_saving_a_reference(self):
        for en, zh in (("read", []), ({"a": "ok"}, {"b": "好"}), (["ok"], []), (" ", "好"), ("ok", "")):
            with self.assertRaises(ValueError):
                v2data.validate_pair(en, zh)
        with self.assertRaises(TypeError):
            v2data.note_key("time.morning")
        for source, key in ((v2data.LINE_COUNTS, "time.morning"), (v2data.UI_LENGTHS, "common2.nav")):
            with patch.dict(source, {key: 999}), self.assertRaisesRegex(ValueError, key):
                v2data.validate_catalog()
        v2data.validate_catalog()

    def test_mixed_language_and_follow_up_after_an_unrelated_old_message(self):
        self.assertEqual(chat.reply_locale("能陪我再读一会儿吗 please", "en"), "zh")
        self.assertEqual(chat.eligible_categories("status", self.character()), ["status"])
        with self.sessions.begin() as db:
            db.add_all([Chat(user_id=self.uid, role="user", content="hello"),
                        Chat(user_id=self.uid, role="assistant", content="An old reply")])
        with patch.object(chat, "choose_reply", wraps=chat.choose_reply) as reply:
            answer = chat.save_turn("and then?", "zh")
        self.assertTrue(answer.text)
        self.assertIsNone(reply.call_args.kwargs["last_topic"])

    def test_storage_failure_never_logs_the_private_payload(self):
        for lang, key in (("zh", "聊天"), ("en", "chat")):
            with (patch.object(chat, "reserve_chat", side_effect=SQLAlchemyError("private payload")),
                  self.assertLogs(chat.logger, "ERROR") as logs, self.assertRaises(HTTPException) as error):
                asyncio.run(chat.send_chat(chat.ChatInput(message="private payload"), lang))
            self.assertIn(key, error.exception.detail)
            self.assertEqual(error.exception.status_code, 503)
            self.assertNotIn("private", str(logs.output))
