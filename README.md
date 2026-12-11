# Petals in the Wind · 风中落梅

> **When the wind rises, the petals fall, and she smiles.**
>
> 风起，梅落，她笑。

![Little Hu Tao makes a heart beside a tea table under the lanterns of Wangsheng Hall.](docs/screenshots/tea-for-two.jpg)

[中文介绍](#小胡桃养成所) · [Gameplay GIF](#a-light-for-wisp) · [Quick start](#quick-start) · [本地启动](#本地启动) · [Developer notes](#developer-notes)

You stop at the door of Wangsheng Hall to look at a plum blossom. By the time you look up, Hu Tao has poured two cups of tea. A little ghost has taken your seat.

**Petals in the Wind** is a single-player 2D browser game about keeping Little Hu Tao company. Tap the floor and she’ll walk over. Tap the tea table and she’ll tell you which cup she saved for you. Play in English or Simplified Chinese on your phone or computer.

## Two chances to make a wish

<p align="center">
  <a href="docs/screenshots/greenhouse.jpg"><img src="docs/screenshots/greenhouse.jpg" width="49%" alt="Hu Tao rings a cluster of bells as petals fall in the sunny greenhouse."></a>
  <a href="docs/screenshots/lantern-fair.jpg"><img src="docs/screenshots/lantern-fair.jpg" width="49%" alt="A postcard from the Riverside Lantern Fair, where a paper boat carries a wish downstream."></a>
</p>

In the greenhouse, you have until a petal touches the floor. At the lantern fair, you have until a paper boat rounds the bend. Hu Tao never asks whether you made the same wish twice.

- **Stay for tea.** Grow plum blossoms, save one for the teapot and make little cakes with the rest. Offer the ghost a bite. At level three, it starts playing hide-and-seek.
- **Make the room yours.** Pick from twelve outfits, each with five poses. Try ringing a little gold bell in the Christmas Reindeer cape. Move the bookshelf, turn the lantern around, or spread a rug by the window. Take a photo before she changes her mind.
- **Take the long way home.** A walk brings back a postcard and sometimes a chance encounter. Your journal keeps the day’s small surprises. As your bond grows, five illustrated chapters open up, with paths you can revisit.

## A light for Wisp

The prettier cup is yours. For Wisp, Hu Tao slips into her starry dress and lights the way home.

![In-game footage of Hu Tao walking to the tea table, making a heart with her hands, changing into her Magical Girl dress and lighting the red lantern with her wand.](docs/screenshots/a-light-for-wisp.gif)

## Quick start

Install **Docker Compose v2** and **Node.js 22+**. From the repository root, start PostgreSQL and FastAPI, then launch the frontend.

```sh
docker compose up --build -d
cd frontend
npm ci
npm run dev
```

Open the [Pet Room](http://localhost:5173/). For a phone on the same Wi-Fi, use the **Network** address printed by Vite. The **EN / 中文** switch remembers your choice. Chat uses local dialogue and works without an API key.

The backend runs migrations on startup. All devices connected to it share one save in the `hutao_data` volume. Photos stay in the browser that took them. To stop, press `Ctrl+C` in the Vite terminal and run `docker compose down` from the project root.

## Developer notes

React 18 · TypeScript · Vite · Tailwind CSS · React Router<br>
Python 3.12 · FastAPI · Pydantic · SQLAlchemy 2 · Alembic · PostgreSQL

<details>
<summary><strong>Player guide</strong> · Care, daily rewards, minigames and story unlocks</summary>

### How to play

- Feed, pet, play, chat or rest. Mood, fullness, energy and bond range from 0 to 100. The first three drop each hour. Bond falls by one for every six hours without interaction. The game accounts for time away.
- Check in for 100 coins. Each extra consecutive day adds 10, up to a 50-coin bonus. Each 100 XP earns a level and unlocks more dialogue.
- In **Wardrobe**, tap a portrait to try its five poses for free. Your current outfit stays on. Christmas Reindeer costs 100 coins at level 1. The red Christmas Outfit has its own poses and costs 260 coins at level 3. [See all twelve outfits](docs/screenshots/wardrobe-twelve.jpg).
- Walk by tapping the floor or using the arrow keys or WASD. Tap Hu Tao for a reaction. In **Decorate**, drag or nudge furniture, flip it, reset it or put it away. All five pieces keep their positions across three backgrounds.
- Buy food, gifts, ingredients and furniture in **Shop**. Choose a snack when feeding her or give a gift in the shop. Pick an outcome in each day’s event. The journal fills in missed dates when you return.
- Catch ghosts or collect plum blossoms in 30-second rounds, or play Rock, Paper, Scissors. The daily limits are 5, 5 and 10 rounds respectively. Ghost Catch has a one-hour cooldown. Three quests arrive at midnight. Claim 20–50 coins for each one you finish.
- Reach 20, 50 and 80 bond to open the first three chapters. Each awards 50 coins and 5 XP on the first read. Reread unlocked chapters at any time.

### Life in the parlor · 2.0

| Where | What you can do |
| --- | --- |
| Room | The greeting follows Beijing time. Morning starts at 06:00, afternoon at 12:00, evening at 18:00 and late night at 22:00. One weather draw lasts all day. Sunshine adds 2 mood and rain takes 2. Spring petals, summer fireflies, autumn leaves and winter snow follow the month. Each season adds one event to the three year-round events. Your first morning care interaction earns 5 extra XP. Late-night rest restores 45 energy. |
| Outings · `/outing` | Spend 10 energy on a walk to one of four locations. Take three walks per day with 30 minutes between them. Each walk has a 30% encounter chance until the daily encounter is found. Read the postcard, journal entry and chat message afterwards. |
| Ghost companion · room corner | Tap your ghost to chat, rename it, or feed it. A biscuit costs 5 coins. A plum cake uses one from your bag. Three feeds per day each grant 2 bond and 10 ghost XP. The companion starts at 70 XP. Every 100 XP gives a level. From level 3, find it five times in 30 seconds for 30 coins and 20 character XP, once a day. |
| Plum garden · `/garden` | Plant a 20-coin seed in any of three beds. A plant advances every four hours, gives three blossoms from hour 12 and one from hour 24. |
| Kitchen · `/kitchen` | Make plum cake with two blossoms and one sugar, plum tea with one blossom and hot water, or tanghulu with two hawthorns and one sugar. Sugar, water and hawthorn cost 5, 3 and 5 coins. All three recipes finish after ten seconds. Feed homemade treats from your bag to hear their special lines. |
| Work · `/work` | Take one shift a day. Welcoming guests takes 30 minutes for 40 coins and 3 bond. Books take 15 minutes for 25 coins and 10 XP. Patrol takes 45 minutes for 60 coins and consumes 10 energy at settlement. Leave and return to claim pay after the server deadline. |
| Album · `/album` | Use the camera in the room to take up to five photos a day. View, enlarge, delete and star up to three favorites. The browser stores the picture in localStorage. PostgreSQL stores its caption ID, date, outfit, weather, scene and favorite status. The first meeting and the dates you reached 50 and 80 bond each earn an anniversary greeting and 50 coins on their yearly return. |
| Main story · `/story` | Read all five chapters line by line, look back or fast-forward. Chapters 1–3 open at 20, 50 and 80 bond. Each offers two responses. These choices last only for this reading and leave rewards unchanged. |
| Endings · `/story` | At 100 bond, read *Plum Blossoms*. Finish chapter 4 and reach a seven-day check-in streak for *Our Promise*. Revisit choices to collect four branch endings. Reading all four opens the true ending and the 100-coin *Every Secret* medal on the endings wall. |
| *The 77th Letter* · `/story` | Start this fan-written side story anytime, or tap Hu Tao three times in the room for a shortcut. Each of the three episodes has two paths. Your latest answer in each shapes the epilogue. Find the three glints in the illustrations for a postscript. |
| Collection · `/collection` | Tap the meter above the room for 31 entries across outfits (12), food (6), ghost forms (5) and encounters (8). Discoveries reveal artwork and acquisition dates. |
| Quests and achievements | The daily draw still has three tasks. The 18-task pool includes planting, harvesting, cooking, feeding a homemade treat and completing a shift. The achievement wall now has 12 coin-paying milestones, including the first outing, level-three ghost, ten harvested blossoms, five cooked treats, three consecutive workdays, ten photos, chapter five, any four outfits and 100 bond. |

</details>

<details>
<summary><strong>Configuration</strong> · Environment variables and a local PostgreSQL setup</summary>

### Environment variables

The defaults are ready to use. Copy `.env.example` to `.env` in the project root to customize the game time zone or the backend port.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_TIMEZONE` | `Asia/Shanghai` | The midnight reset for check-ins, events, journal entries, minigame turns, and quests. |
| `HUTAO_API_PORT` | `8000` | The host port exposed by Compose for the backend. |
| `VITE_API_TARGET` | `http://127.0.0.1:8000` | The API proxy target. If you change the backend port, set the matching URL in `frontend/.env.local` and restart Vite. |
| `DATABASE_URL` | `postgresql+psycopg://hutao:hutao@localhost:5432/hutao` | PostgreSQL connection URL when running FastAPI directly. Compose supplies the container URL. |

### Use an existing PostgreSQL server

If PostgreSQL is already running with a database named `hutao`, you can run the backend directly with Python 3.12. These PowerShell commands use a local development connection. Set `DATABASE_URL` for your instance, then start the frontend as above. If `backend/.venv` is already set up, skip the first two Python commands.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DATABASE_URL = 'postgresql+psycopg://hutao:hutao@127.0.0.1:5432/hutao'
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

</details>

<details>
<summary><strong>API reference</strong> · Requests, saved data and local dialogue</summary>

### API

[Interactive FastAPI docs](http://localhost:8000/docs) · [Database health](http://localhost:8000/api/health)

Use `Accept-Language: en` or `Accept-Language: zh` for localized responses and errors. English is the default. Existing chat messages keep their original language.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the backend's database connection. |
| GET | `/api/character` | Read stats, coins, outfit, background, and remaining cooldowns. |
| POST | `/api/character/feed` | Spend 10 coins to raise fullness and mood. |
| POST | `/api/character/pet` | Raise affection and mood. |
| POST | `/api/character/play` | Earn XP and coins, raise mood, and spend energy. |
| POST | `/api/character/rest` | Restore energy. |
| POST | `/api/character/signin` | Collect the daily check-in reward. |
| GET | `/api/chat/history` | Read the saved chat history. |
| POST | `/api/chat/send` | Send `{"message":"Tell me a joke!"}` and receive one complete preset reply as JSON. |
| GET | `/api/outfits` | List outfits, prices, required levels, ownership, and backgrounds. |
| POST | `/api/outfits/unlock` | Buy an outfit by ID. For example, `{"outfit":"pajamas"}` buys the Shrine Maiden outfit. |
| POST | `/api/outfits/equip` | Save an `outfit`, a `background`, or both. |
| GET | `/api/diary` | Read journal entries, newest first. |
| GET | `/api/achievements` | List achievement descriptions, rewards, and unlock dates. |
| POST | `/api/events/trigger` | Create or retrieve today's event and choices. |
| POST | `/api/events/choose` | Send a `choice` ID and apply its result. |
| GET | `/api/games/today` | Read turns left and remaining cooldowns. |
| POST | `/api/games/start` | Start or resume a timed game with `game_type` set to `ghost` or `blossom`. |
| POST | `/api/games/play` | Settle a timed round with its `round_id` and `hits`, or play `rps` with a `move` and optional retry-safe `request_id`. |
| GET | `/api/quests/today` | Read today's three quests, progress, and reward status. |
| POST | `/api/quests/claim` | Claim a completed quest by `code`, optionally including its `date`. |
| GET | `/api/story` | List chapter metadata and unlocked dialogue. |
| GET | `/api/story/letters` | Read unlocked episodes, paths visited, latest choices, hidden finds and epilogue progress. |
| POST | `/api/story/letters` | Send `chapter` 6–8 with `action` set to `a`, `b` or `secret`. Use chapter 9 with `finish` to mark the epilogue read. |
| POST | `/api/story/finish` | Collect the first-time reward by `chapter` number. |
| GET | `/api/shop` | List products, effects, and quantities in your bag. |
| POST | `/api/shop/buy` | Buy a product by `code`. |
| POST | `/api/shop/use` | Feed a purchased snack or give a gift by `code`. |
| GET | `/api/room/layout` | Read owned furniture and saved positions. |
| POST | `/api/room/layout` | Place or store owned furniture with `code` and `placed`. Optionally send `x` and `y` together as integer percentages, or set `flipped`. GET reports the allowed bounds for each item. |
| GET, POST | `/api/preferences` | Read or save the default language for the shared save. POST accepts `{"language":"en"}` or `{"language":"zh"}`. |
| POST | `/api/calendar/season` | Acknowledge a season card. `GET /api/character` includes the current atmosphere, anniversary notices and collection total. |
| GET / POST | `/api/outing/today` / `/api/outing/go` | Read today's walks or take a walk. |
| GET | `/api/ghost/status` | Read the ghost, daily feedings and active hide-and-seek round. |
| POST | `/api/ghost/feed`, `/api/ghost/rename`, `/api/ghost/play` | Feed, rename, start a round or submit the current target. |
| GET | `/api/garden/status` | Read beds, materials, recipes and kitchen timer. |
| POST | `/api/garden/plant`, `/api/garden/harvest`, `/api/kitchen/cook` | Select bed 1–3 or start a recipe. |
| GET / POST | `/api/work/today` / `/api/work/start`, `/api/work/claim` | Read the current shift, start one or claim pay. |
| GET / POST | `/api/photos/list` / `/api/photos/save`, `/api/photos/favorite` | List photo metadata, create a card or change a star. |
| DELETE | `/api/photos/{id}` | Delete a card. A deleted photo still counts toward the daily limit and lifetime achievement. |
| POST / GET | `/api/story/read` / `/api/story/endings` | Submit chapter 4 or 5 with branch `a` or `b`, or read the endings wall. |
| GET | `/api/collection/status`, `/api/achievements/list` | Read the collection and all twelve achievements. |

Chat picks from 180 lines per language using the message, Hu Tao’s stats and her recent replies. Ambiguous messages follow the interface language. After 300–800 ms, the response returns `text`, `id`, `created_at` and `character` together as JSON.

Nine new illustrations set the scene for the main story and *The 77th Letter*. Six Liyue topics add 18 replies per language. Try asking about Whiskers and Mittens or the plum blossoms on Hu Tao’s hat. The fan story draws on [Hu Tao’s character stories](https://wiki.biligame.com/ys/Hutao) and the [Papilio Charontis Chapter](https://wiki.biligame.com/ys/引蝶之章).

</details>

<details>
<summary><strong>Development</strong> · Artwork, dialogue files and tests</summary>

The illustrated room backgrounds are WebP files in [frontend/public/art/rooms](frontend/public/art/rooms). Character art is in [frontend/public/assets/hutao](frontend/public/assets/hutao). Story pages use full illustrations, wardrobe cards use single portraits, and the original collages appear on the art wall. If you change the composition of a default interactive pose, update its silhouette in [frontend/src/art](frontend/src/art).

The shared [everyday dialogue library](backend/app/data/hutao_lines_2.json) contains 225 lines per language, along with interface text, choices and captions. The backend checks the language pairs and line counts on startup. Run these checks from the project root with the Python 3.12 environment active.

```sh
npm --prefix frontend run build
cd backend
python -m unittest discover -s tests -v
```

</details>

---

## 小胡桃养成所

你蹲在往生堂门口，看门槛边上的一朵梅花。

小胡桃以为你在等门槛先开口，就替它说了声「你好」。她搬来一张小凳，沏了两杯茶。等你坐下，小幽灵已经占了另一把椅子。

**那第三把椅子，是谁搬来的？**

![小胡桃穿着魔法少女裙，抱着一弯月亮。窗外是夜色，右侧是养成状态，下方是五个专属动作和日常互动。](docs/screenshots/moonlit-room.jpg)

《风中落梅》是一款中英双语的单人 2D 网页养成游戏。点一下地面，小胡桃就会走过去。点亮窗边的灯笼，她会告诉你，这盏灯是给谁留的。至于那把椅子，第一次见面的故事里有答案。

[看 15 秒实机演示](#a-light-for-wisp) · 从茶桌走到灯下，小胡桃还抽空换了条缀满星星的裙子。

### 今天穿哪一身出门？

![换装小铺的十二套造型，小胡桃正穿着松绿斗篷，戴着鹿角发箍。](docs/screenshots/wardrobe-twelve.jpg)

圣诞节有两身衣服可挑。穿红披肩的小胡桃会递给你一盒礼物，戴鹿角的那位却把姜饼人抱得紧紧的。点任意一张服装图，就能免费预览五个动作。

- **趁花还没落。** 换上巫女服，去阳光温室摇一摇神乐铃。碰一下梅花盆栽，她会催你赶紧许愿。
- **等茶凉一点。** 花圃里收来的梅花，两朵做糕，一朵泡茶。糕可以分给阿飘，等它升到三级，就来找你玩捉迷藏。
- **晚一点回家。** 去河边放一盏许愿灯，带回一张明信片。回屋把地毯挪到窗前，给她拍张照。日记会记得你们今天去了哪儿。

<details>
<summary><strong>翻读一页故事</strong> · 含第三章《往生堂的夜晚》对白</summary>

![第三章里，小胡桃抱着熟睡的阿飘，讲起雨滴给诗打拍子的那个晚上。](docs/screenshots/a-rainy-night.jpg)

</details>

## 本地启动

准备好 **Docker Compose v2** 和 **Node.js 22 或更高版本**，在项目根目录运行下面的命令。

```sh
docker compose up --build -d
cd frontend
npm ci
npm run dev
```

打开[养成房间](http://localhost:5173/)。手机连上同一局域网后，访问 Vite 输出的 **Network** 地址。右上角 **EN / 中文** 可切换语言，刷新后保留选择。聊天使用本地预设台词，开箱就能聊。

后端启动时会自动迁移数据库。同一后端上的设备共用一份存档，保存在 `hutao_data` 数据卷中。照片画面保存在拍照时的浏览器里。退出时，在前端终端按 `Ctrl+C`，回到项目根目录运行 `docker compose down`。

## 往生堂的日常 · 2.0

<details>
<summary><strong>玩法手册</strong> · 养成数值、每日奖励、小游戏与剧情解锁</summary>

### 玩法

- 投喂、摸头、玩耍、聊天或休息。心情、饱食度、精力和亲密度都在 0–100 之间。前三项每小时自然下降，亲密度每连续 6 小时未互动下降 1 点。回来时会补算离线变化。
- 每日签到给 100 金币，连续签到每天多送 10 金币，额外奖励上限为 50 金币。每满 100 经验升一级，升级也会解锁新台词。圣诞小鹿从 1 级起可用 100 金币购买，红色圣诞装从 3 级起可用 260 金币购买。全部服装的等级和价格见[换装与场景](功能清单.md#8-换装与场景)。
- 点地面或用方向键、WASD 走动，点角色听她说话。十二套衣服各有五个专属动作。打开「装饰」可以拖动家具、用方向键微调、翻转、还原或收回。五件家具的位置和朝向会在三个场景间保留。
- 去商店买食材、食物、礼物和家具。投喂时可选背包里的点心，礼物在商店送出。每天首次进入会遇到一件小插曲，选定后当天可回看结果，成长日记会补记错过的日期。
- 抓小幽灵、梅花收集每局 30 秒，每天各 5 局，抓小幽灵另有 1 小时冷却。猜拳每天 10 局。每项每日任务完成后可领取 20–50 金币。
- 亲密度达到 20、50、80 时分别解锁前三章。首次读完每章可领 50 金币和 5 经验，已解锁的章节可以随时重读。

| 入口 | 玩法与规则 |
| --- | --- |
| 养成房间 | 北京时间 06、12、18、22 点分别进入早上、下午、晚上和深夜。每天抽一次天气，晴天心情 +2，雨天 −2。春季飘梅花、夏季有萤火虫、秋季落叶、冬季飘雪。每季有一个限定事件加入当日事件池。早上首次养成互动额外 +5 经验，深夜休息恢复 45 精力。 |
| 出门散步 `/outing` | 每次消耗 10 精力，随机到四个地点之一。每天 3 次，间隔 30 分钟。遇到当天首个奇遇前，每次散步有 30% 几率遇到糖葫芦奶奶、迷路幽灵、梅瓣或熟人。地点和经历会出现在明信片、日记和聊天记录里。 |
| 房间角落的小幽灵 | 点击阿飘可改名、看台词、喂食。5 金币买小饼干，也可用背包里的梅花糕。每天喂 3 次，每次 +2 亲密度、+10 幽灵经验。初始 70 经验，满 100 升级。3 级起每天可一起捉迷藏一次，30 秒找出 5 次，得 30 金币和 20 角色经验。 |
| 梅花园 `/garden` | 三块花圃，种子每颗 20 金币。每 4 小时长一阶，播种后第 12 小时起收 3 朵，第 24 小时起枯萎，只能收 1 朵。 |
| 厨房 `/kitchen` | 两朵梅花和一份糖做梅花糕，一朵梅花和一份热水泡梅花茶，两份山楂和一份糖做糖葫芦。糖、热水、山楂价格分别为 5、3、5 金币。制作需 10 秒。成品进背包，自制食物有专属投喂台词。 |
| 打工 `/work` | 每天接一单。接待客人 30 分钟得 40 金币、3 亲密度。整理账本 15 分钟得 25 金币、10 经验。夜里巡逻 45 分钟得 60 金币，结算消耗 10 精力。后端保存截止时间，回来后手动领钱。 |
| 相册 `/album` | 房间右下角可拍照，每天 5 张。照片卡可放大、删除、最多收藏 3 张置顶。照片画面保存在拍摄时使用的浏览器，数据库保存日期、台词编号、场景、天气、服装和收藏状态。初见、亲密度首次到 50 和 80 的周年当天分别送台词和 50 金币。 |
| 主线剧情 `/story` | 五章都能逐句读、回看或快进。前三章在亲密度 20、50、80 时依次解锁，每章各有一次二选一。重读时可以换个回答，这些选择不另存，也不影响奖励。 |
| 分支剧情 `/story` | 亲密度 100 解锁第四章《梅花开了》。完成第四章且连续签到 7 天解锁第五章《我们的约定》。重读可改选另一个分支，四个小结局都读过可得真结局，并在结局墙获得「全都知道了」勋章和 100 金币。 |
| 同人外传《第七十七封信》 · `/story` | 随时可读，也可以在房间点三下小胡桃，找到外传入口。三话各有两条分支，每一话最后一次的选择共同决定尾声。找齐画中的三处闪光，信末还会多出一段附言。 |
| 图鉴 `/collection` | 从首页完成度进入。共 31 项，包括 12 套服装、6 种食物、5 种幽灵形态、8 种奇遇。收集后显示插画和日期。 |
| 每日任务与成就 | 任务池扩大到 18 项，每天仍抽 3 项。新增播种、收花、做点心、喂自制点心和完成打工。成就墙共 12 项，新增首次出门、幽灵 3 级、收获 10 朵、制作 5 份、连续打工 3 天、累计 10 张照片、读完第五章、任意四套服装和亲密度 100。 |

更多基础数值见[功能清单](功能清单.md)。

</details>

<details>
<summary><strong>环境配置</strong> · 端口、时区与本机 PostgreSQL</summary>

### 环境变量

默认配置可以直接启动。需要修改游戏时区或后端端口时，把根目录的 `.env.example` 复制为 `.env` 再调整。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `APP_TIMEZONE` | `Asia/Shanghai` | 签到、事件、日记、小游戏次数和每日任务的零点刷新时区。 |
| `HUTAO_API_PORT` | `8000` | Compose 映射到宿主机的后端端口。 |
| `VITE_API_TARGET` | `http://127.0.0.1:8000` | Vite 的 API 代理地址。修改后端端口时，把对应地址写入 `frontend/.env.local` 并重启 Vite。 |
| `DATABASE_URL` | `postgresql+psycopg://hutao:hutao@localhost:5432/hutao` | 直接运行后端时的 PostgreSQL 连接地址。Compose 自动提供容器内地址。 |

### 直接使用本机 PostgreSQL

如果本机已有 PostgreSQL 及一个名为 `hutao` 的数据库，可以在 PowerShell 里直接启动后端。把连接地址换成你的本机配置，再按前面的命令启动前端。已经配好 `backend/.venv` 和依赖时，可以跳过新建虚拟环境和安装依赖的两条命令。

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DATABASE_URL = 'postgresql+psycopg://hutao:hutao@127.0.0.1:5432/hutao'
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

</details>

<details>
<summary><strong>接口清单</strong> · 请求参数、存档与本地聊天</summary>

### 后端接口

[交互式接口文档](http://localhost:8000/docs) · [数据库健康检查](http://localhost:8000/api/health)

请求头 `Accept-Language: en` 或 `Accept-Language: zh` 可指定响应和报错的语言，默认英文。已保存的聊天记录保留原文。

| 方法 | 路径 | 行为 |
| --- | --- | --- |
| GET | `/api/health` | 检查后端与数据库。 |
| GET | `/api/character` | 读取养成状态、金币、服装、背景和剩余冷却秒数。 |
| POST | `/api/character/feed` | 花费 10 枚金币，增加饱食度和心情。 |
| POST | `/api/character/pet` | 增加亲密度和心情。 |
| POST | `/api/character/play` | 增加心情、经验和金币，消耗精力。 |
| POST | `/api/character/rest` | 恢复精力。 |
| POST | `/api/character/signin` | 每日签到。 |
| GET | `/api/chat/history` | 读取当前存档的聊天历史。 |
| POST | `/api/chat/send` | 接收 `{"message":"你好呀"}`，以 JSON 一次返回完整的预设回复。 |
| GET | `/api/outfits` | 查看服装、等级要求、售价、已拥有状态以及背景列表。 |
| POST | `/api/outfits/unlock` | 传入服装 ID 购买服装，例如用 `{"outfit":"pajamas"}` 购买巫女服。 |
| POST | `/api/outfits/equip` | 传入 `outfit`、`background` 或两者，保存装扮。 |
| GET | `/api/diary` | 按日期从新到旧查看成长日记。 |
| GET | `/api/achievements` | 查看成就、奖励和达成日期。 |
| POST | `/api/events/trigger` | 创建或读回当天事件和选项。 |
| POST | `/api/events/choose` | 传入 `{"choice":"选项 ID"}`，保存选择并结算状态。 |
| GET | `/api/games/today` | 查看每日剩余次数与冷却。 |
| POST | `/api/games/start` | 按 `game_type` 开始或继续一局限时游戏，支持 `ghost` 或 `blossom`。 |
| POST | `/api/games/play` | 用 `round_id` 和 `hits` 结算限时游戏，或用 `move` 进行猜拳 `rps`，可选 `request_id` 用于重试。 |
| GET | `/api/quests/today` | 查看今天的三项任务、进度和领奖状态。 |
| POST | `/api/quests/claim` | 按 `code` 领取已完成任务的奖励，可附带 `date`。 |
| GET | `/api/story` | 查看章节信息和已解锁对话。 |
| GET | `/api/story/letters` | 读取外传解锁进度、已读分支、各话最新选择、彩蛋和尾声状态。 |
| POST | `/api/story/letters` | `chapter` 为 6–8 时，`action` 可传 `a`、`b` 或 `secret`。传 9 和 `finish` 标记尾声已读。 |
| POST | `/api/story/finish` | 按章节编号 `chapter` 领取首次读完奖励。 |
| GET | `/api/shop` | 查看商品、效果与背包数量。 |
| POST | `/api/shop/buy` | 按 `code` 购买商品。 |
| POST | `/api/shop/use` | 按 `code` 投喂背包食物或送出礼物。 |
| GET | `/api/room/layout` | 读取已拥有家具和保存的摆放状态。 |
| POST | `/api/room/layout` | 传入 `code` 与 `placed` 摆放或收回家具。可选参数包括成对提交的整数百分比坐标 `x`、`y`，以及翻转开关 `flipped`。GET 返回每件家具可摆放的范围。 |
| GET、POST | `/api/preferences` | 读取或保存存档语言，提交 `{"language":"zh"}` 或 `{"language":"en"}`。 |
| POST | `/api/calendar/season` | 确认季节卡。原 `GET /api/character` 增加时段、天气、纪念日和图鉴进度。 |
| GET、POST | `/api/outing/today`、`/api/outing/go` | 查看当天散步记录或出门。 |
| GET | `/api/ghost/status` | 查看幽灵状态、喂食次数和捉迷藏进度。 |
| POST | `/api/ghost/feed`、`/api/ghost/rename`、`/api/ghost/play` | 喂养、改名、开始捉迷藏或提交找到的目标。 |
| GET | `/api/garden/status` | 查看花圃、材料、配方和厨房计时。 |
| POST | `/api/garden/plant`、`/api/garden/harvest`、`/api/kitchen/cook` | 在第 1–3 块花圃播种或收获，或开始制作指定点心。 |
| GET、POST | `/api/work/today`、`/api/work/start`、`/api/work/claim` | 查看订单、接单、结算。 |
| GET、POST | `/api/photos/list`、`/api/photos/save`、`/api/photos/favorite` | 查看照片卡、拍摄或切换星标。 |
| DELETE | `/api/photos/{id}` | 删除指定照片。当天已拍次数和累计拍摄成就保留。 |
| POST、GET | `/api/story/read`、`/api/story/endings` | 传入第 4 或 5 章和分支 `a` 或 `b`，或查看结局墙。 |
| GET | `/api/collection/status`、`/api/achievements/list` | 读取图鉴和全部 12 项成就。 |

聊天按消息语言、关键词、小胡桃的状态和近期回复选句，中英文各有 180 条。消息语言不明确时跟随界面语言。等待 300–800 毫秒后，一次返回含 `text`、`id`、`created_at` 和 `character` 的 JSON。

主线与外传共新增九张场景插画。六组璃月话题带来中英文各 18 条新回复。想听点画外的事，试着问问小胡桃「大咪二咪」或「乾坤泰卦帽」。同人创作取材于[胡桃的角色故事](https://wiki.biligame.com/ys/Hutao)和[引蝶之章](https://wiki.biligame.com/ys/引蝶之章)。

</details>

<details>
<summary><strong>开发与测试</strong> · 插画、台词和检查命令</summary>

房间插画以 WebP 格式保存在 [frontend/public/art/rooms](frontend/public/art/rooms)，角色素材在 [frontend/public/assets/hutao](frontend/public/assets/hutao)。剧情插画展示整张图，换装卡使用单角色图，原始拼图放在展示墙。替换默认互动姿势时，如果构图变化，请同步调整 [frontend/src/art](frontend/src/art) 里的轮廓。

前后端共用的[生活台词包](backend/app/data/hutao_lines_2.json)包含中英文各 225 条配对台词，以及界面文案、事件选项和照片配文。后端启动时会检查中英结构及台词数量。激活后端的 Python 3.12 环境后，在项目根目录运行以下检查。

```sh
npm --prefix frontend run build
cd backend
python -m unittest discover -s tests -v
```

</details>

> 晚安！最小的那盏灯笼我给你留着。
>
> *Goodnight! I'll leave the smallest lantern on for you.*
