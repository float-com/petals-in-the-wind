import unittest

from app.game_text import localized_diary


class DiaryLocalizationTests(unittest.TestCase):
    def test_historical_note_labels_remain_readable(self):
        snapshot = "亲密度 52 · 等级 Lv.2\n旧日记"
        notes = [
            "和小胡桃玩耍，获得 15 枚金币，升到了 Lv.2",
            "给小胡桃换上了「哥特洛丽塔裙」",
            "和小胡桃去了「阳光温室」",
            "她认真记下了你的笑话，打算明天讲给花盆听",
            "不认识的旧记录",
        ]

        localized = localized_diary(snapshot, notes, "en")

        self.assertTrue(localized.startswith("Bond 52 · Level 2\n"))
        self.assertIn("15 coins and reached level 2.", localized)
        self.assertIn("Gothic Lolita Dress", localized)
        self.assertIn("Sunny Greenhouse", localized)
        self.assertIn("flowerpot", localized)
        self.assertIn(notes[-1], localized)
        self.assertEqual(localized_diary(snapshot, notes, "zh"), snapshot)

    def test_a_quiet_day_uses_the_current_language(self):
        content = "亲密度 20 · 等级 Lv.1\n今天是安静的一天。"
        self.assertEqual(
            localized_diary(content, [], "en"),
            "Bond 20 · Level 1\nIt was a quiet day.",
        )

    def test_a_non_template_entry_without_notes_is_preserved(self):
        content = "从旧版本导入的一条特殊日记。"
        self.assertEqual(localized_diary(content, [], "en"), content)
