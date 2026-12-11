import unittest

from app.chat import categorize_message, choose_reply
from app.chat_lines import CHAT_LINES
from app.models import Character

TOPICS = {
    "director": ("第77代堂主，你好！", "Hello, 77th Director!"),
    "lions": ("大咪二咪会陪你玩吗？", "Do Whiskers and Mittens play?"),
    "hat": ("乾坤泰卦帽上的梅花", "Your Harmony Hexagram Hat"),
    "border": ("无妄坡下雨了吗？", "Does it rain on Wuwang Hill?"),
    "friends": ("老孟和狼哥在无妄坡玩的是什么？", "Did Big G play on Wuwang Hill?"),
    "poetry": ("讲讲《璃月闲话》吧", "Tell me about Of Common Lives."),
}


class ChatLoreTests(unittest.TestCase):
    def test_specific_questions_win_over_greetings_weather_and_low_stats(self):
        character = Character(mood=10, hunger=10, energy=10, intimacy=90, level=8)
        for topic, (zh, en) in TOPICS.items():
            for message, expected, interface in ((zh, "zh", "en"), (en, "en", "zh")):
                with self.subTest(message=message):
                    self.assertEqual(categorize_message(message), topic)
                    lines = CHAT_LINES[expected][topic]
                    self.assertGreaterEqual(len(lines), 3)
                    replies = []
                    for _ in lines:
                        answer = choose_reply(message, character, replies, interface)
                        self.assertIn(answer, lines)
                        self.assertNotIn(answer, replies)
                        replies.insert(0, answer)
                    self.assertEqual(
                        choose_reply(message, character, replies, interface), replies[-1]
                    )

    def test_alternate_names_and_topic_priority(self):
        for message, expected in (
            ("你是往生堂第七十七代堂主吗？", "director"),
            ("Wangsheng Funeral Parlor", "director"),
            ("你是第几代堂主呀？", "director"),
            ("总务司", "lions"),
            ("神之眼？", "border"),
            ("Pyro Vision", "border"),
            ("总务司门前的石狮子", "lions"),
            ("Can I pet the stone lions?", "lions"),
            ("二咪", "lions"),
            ("Whiskers?", "lions"),
            ("往生堂第七十五代堂主的帽子", "hat"),
            ("Where did you get your hat?", "hat"),
            ("你在边界等到爷爷了吗？", "border"),
            ("The border?", "border"),
            ("往生堂的老孟", "friends"),
            ("Who is Meng?", "friends"),
            ("《柴米油盐》", "poetry"),
            ("Fiddlesticks!", "poetry"),
        ):
            with self.subTest(message=message):
                self.assertEqual(categorize_message(message), expected)

    def test_everyday_chat_is_unaffected(self):
        for message, expected in (
            ("你好胡堂主！", "greeting"),
            ("想和你一起玩", "play"),
            ("How are you?", "status"),
            ("Let's play a big game", "play"),
            ("A hat for my border collie", "fallback"),
            ("救命，今天冷得我得戴帽子和手套", "fallback"),
            ("边界感很重要", "fallback"),
            ("76th director", "fallback"),
            ("My kitten has whiskers", "fallback"),
        ):
            with self.subTest(message=message):
                self.assertEqual(categorize_message(message), expected)
