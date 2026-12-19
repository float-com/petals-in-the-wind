import unittest
from unittest.mock import patch

from app.chat import KEYWORDS, categorize_message, choose_reply, reply_locale
from app.chat_lines import CHAT_LINES
from app.models import Character

LINES = {
    "en": {
        "fallback": ("Hello there", "Guess what", "Let's play"),
        "mischief": ("Too late, I swapped the lanterns.",),
        "close": ("Lean closer, I have a secret.",),
        "comfort": ("I'll stay right here.",),
        "hungry": ("Got a cookie for me?",),
        "tired": ("A tiny nap, please.",),
        "joke": ("Why was the lantern laughing?",),
    },
    "zh": {"joke": ("我有个关于灯笼的笑话！",)},
}


class ChatReplyTests(unittest.TestCase):
    def character(self, **overrides: int) -> Character:
        values = {"mood": 70, "hunger": 65, "energy": 75, "intimacy": 20, "level": 1}
        values.update(overrides)
        return Character(**values)

    def test_recognizes_language_and_falls_back_to_interface_locale(self):
        self.assertEqual(reply_locale("Tell me a joke!", "zh"), "en")
        self.assertEqual(reply_locale("给我讲个笑话吧！", "en"), "zh")
        self.assertEqual(reply_locale("Hu Tao 早上好", "en"), "zh")
        self.assertEqual(reply_locale("👻", "zh"), "zh")

    def test_both_catalogs_cover_all_categories_with_350_unique_presets(self):
        categories = set(KEYWORDS) | {"fallback", "mischief", "close"}
        self.assertEqual(set(CHAT_LINES), {"en", "zh"})
        for locale, catalog in CHAT_LINES.items():
            with self.subTest(locale=locale):
                self.assertEqual(set(catalog), categories)
                self.assertTrue(all(catalog.values()))
                lines = [line for pool in catalog.values() for line in pool]
                self.assertGreaterEqual(len(catalog), 45)
                self.assertGreaterEqual(len(lines), 350)
                self.assertEqual(len(lines), len(set(lines)))

    def test_recognizes_context_without_matching_word_fragments(self):
        self.assertEqual(categorize_message("I'm very hungry"), "hungry")
        self.assertEqual(categorize_message("摸摸头！"), "pet")
        self.assertEqual(categorize_message("It's raining outside"), "weather")
        self.assertEqual(categorize_message("This is a thought"), "fallback")

    def test_low_stats_change_greetings_and_status_replies(self):
        for stat, expected in (
            ("mood", "I'll stay right here."),
            ("hunger", "Got a cookie for me?"),
            ("energy", "A tiny nap, please."),
        ):
            with self.subTest(stat=stat), patch("app.chat.CHAT_LINES", LINES):
                character = self.character(**{stat: 12})
                for message in ("What's new?", "Hello!", "👻"):
                    self.assertEqual(
                        choose_reply(message, character, [], "en"), expected
                    )

    def test_clear_intent_beats_low_stats_and_uses_message_language(self):
        character = self.character(mood=12)
        with patch("app.chat.CHAT_LINES", LINES):
            self.assertEqual(
                choose_reply("给我讲个笑话吧！", character, [], "en"),
                "我有个关于灯笼的笑话！",
            )

    def test_recent_replies_are_excluded_until_the_pool_is_exhausted(self):
        character = self.character()
        with patch("app.chat.CHAT_LINES", LINES):
            self.assertEqual(
                choose_reply("👻", character, ["Hello there", "Guess what"], "en"),
                "Let's play",
            )
            self.assertEqual(
                choose_reply(
                    "👻", character, ["Let's play", "Guess what", "Hello there"], "en"
                ),
                "Hello there",
            )

    def test_progress_and_intimacy_each_make_new_lines_eligible(self):
        with patch("app.chat.CHAT_LINES", LINES):
            self.assertEqual(
                choose_reply("👻", self.character(intimacy=95), [], "en"),
                "Lean closer, I have a secret.",
            )
            self.assertEqual(
                choose_reply("👻", self.character(level=8), [], "en"),
                "Too late, I swapped the lanterns.",
            )
