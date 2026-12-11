# Petals in the Wind · 风中落梅

> **When the wind rises, the petals fall, and she smiles.**
>
> 风起，梅落，她笑。

 # Little Hu Tao

[中文说明](#小胡桃养成所)

Little Hu Tao is a cozy, single-player 2D virtual pet game. Visit her room to share a snack, give her head pats, chat, and try on outfits. It's built for a quick Merry Shipmas demo, with local PostgreSQL saves and a bilingual dialogue library that works offline.

## Run locally

Install Docker Compose v2 and Node.js 22 or later. From the project root, start FastAPI and PostgreSQL.

```sh
docker compose up --build -d
docker compose ps
```

FastAPI runs the Alembic migrations at startup. The database is named `hutao`, and the `hutao_data` Docker volume keeps your save between runs. Use `docker compose down` to stop the services.

Start the React, TypeScript, Vite, and Tailwind frontend in a second terminal.

```sh
cd frontend
npm ci
npm run dev
```

Open the [Pet Room](http://localhost:5173). On a phone connected to the same local network, use the Vite `Network` address shown in the terminal.

The API listens on `127.0.0.1:8000` by default. See the [interactive API docs](http://localhost:8000/docs) and [health check](http://localhost:8000/api/health).

## Environment variables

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

## How to play

- Feed Little Hu Tao, pet her, play, chat, or let her rest. Mood, fullness, energy, and affection range from 0 to 100. Mood, fullness, and energy decline each hour. Affection falls by one point per six hours without an interaction. The game accounts for your time away when you return.
- Check in once a day for 100 coins. The streak bonus grows by 10 coins per consecutive day, up to 50 extra coins. Playing also earns coins and XP.
- Each 100 XP earns a level. Buy the Shrine Maiden outfit at level 1, Magical Girl at level 2, and Christmas at level 3. Higher levels also open up more lines of dialogue.
- With the default Wangsheng outfit equipped, clicking or playing makes her wave, petting makes her form a heart, feeding makes her blush, and resting makes her doze off with her ghost companion.
- Click or tap the room floor to walk there. With the room focused, use the arrow keys or WASD to steer. Each outfit has five poses to play, plus a two-frame walk cycle. Ring the shrine bells, twirl the magical dress, or sip cocoa in the Christmas outfit. The camera captures her current pose and position.
- Pick an option in the daily event and collect achievements as you play. The journal records each day and fills in missed dates the next time you visit.
- Visit **Games** for 30-second Ghost Catch and Plum Blossom Pick rounds or a quick round of Rock, Paper, Scissors. The daily turn limits are 5, 5, and 10 respectively. Ghost Catch also has a one-hour cooldown between rounds.
- Open **Quests** to see three tasks drawn at midnight from the daily pool. Claim each finished quest for 20–50 coins. Open **Stories** at 20, 50, and 80 bond to unlock a chapter. Each chapter pays 50 coins and 5 XP the first time you finish it and stays available to reread.
- Buy food, gifts, and furniture in the **Shop**. Choose a purchased food when feeding and give gifts from the shop. Use **Decorate** to place, reposition, flip or put away up to five pieces of furniture. Drag a piece or select it in the room and use the arrow keys for small adjustments. Positions and facing carry over when you reload or change the background. Outside the editor, tap a piece to interact with it.
- English is the default. Use **EN / 中文** to switch languages. Your browser remembers the choice even when you reload. The backend uses one shared local save, so devices that connect to it share progress.

## Life in the parlor · 2.0

| Where | What you can do |
| --- | --- |
| Room | The greeting follows Beijing time. Morning starts at 06:00, afternoon at 12:00, evening at 18:00 and late night at 22:00. One weather draw lasts all day. Sunshine adds 2 mood and rain takes 2. Spring petals, summer fireflies, autumn leaves and winter snow follow the month. Each season adds one event to the three year-round events. Your first morning care interaction earns 5 extra XP. Late-night rest restores 45 energy. |
| Outings · `/outing` | Spend 10 energy on a walk to one of four locations. Take three walks per day with 30 minutes between them. Each walk has a 30% encounter chance until the daily encounter is found. Read the postcard, journal entry and chat message afterwards. |
| Ghost companion · room corner | Tap your ghost to chat, rename it, or feed it. A biscuit costs 5 coins. A plum cake uses one from your bag. Three feeds per day each grant 2 bond and 10 ghost XP. The companion starts at 70 XP. Every 100 XP gives a level. From level 3, find it five times in 30 seconds for 30 coins and 20 character XP, once a day. |
| Plum garden · `/garden` | Plant a 20-coin seed in any of three beds. A plant advances every four hours, gives three blossoms from hour 12 and one from hour 24. |
| Kitchen · `/kitchen` | Make plum cake with two blossoms and one sugar, plum tea with one blossom and hot water, or tanghulu with two hawthorns and one sugar. Sugar, water and hawthorn cost 5, 3 and 5 coins. All three recipes finish after ten seconds. Feed homemade treats from your bag to hear their special lines. |
| Work · `/work` | Take one shift a day. Welcoming guests takes 30 minutes for 40 coins and 3 bond. Books take 15 minutes for 25 coins and 10 XP. Patrol takes 45 minutes for 60 coins and consumes 10 energy at settlement. Leave and return to claim pay after the server deadline. |
| Album · `/album` | Use the camera in the room to take up to five photos a day. View, enlarge, delete and star up to three favorites. The browser stores the picture in localStorage. PostgreSQL stores its caption ID, date, outfit, weather, scene and favorite status. The first meeting and the dates you reached 50 and 80 bond each earn an anniversary greeting and 50 coins on their yearly return. |
| Stories · `/story` | At 100 bond, read *Plum Blossoms*. Finish chapter 4 and reach a seven-day check-in streak for *Our Promise*. Revisit choices to collect four branch endings. Reading all four opens the true ending and the 100-coin *Every Secret* medal on the endings wall. |
| Collection · `/collection` | Tap the meter above the room for 23 entries across outfits (4), food (6), ghost forms (5) and encounters (8). Discoveries reveal artwork and acquisition dates. |
| Quests and achievements | The daily draw still has three tasks. The 18-task pool includes planting, harvesting, cooking, feeding a homemade treat and completing a shift. The achievement wall now has 12 coin-paying milestones, including the first outing, level-three ghost, ten harvested blossoms, five cooked treats, three consecutive workdays, ten photos, chapter five, all four outfits and 100 bond. |

The shared [2.0 preset library](backend/app/data/hutao_lines_2.json) contains 225 paired dialogue lines per language plus interface text, event choices and captions. Both clients of this data use matching keys and line indices. To verify the file, run `python -m json.tool backend/app/data/hutao_lines_2.json` from the project root. The backend validates the content when it starts.

### 2.0 API additions

| Method | Path | Purpose |
| --- | --- | --- |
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

## API

Send `Accept-Language: en` or `Accept-Language: zh` for localized content and errors. English is the default. Language preferences are saved in the browser and the shared save. Existing chat messages retain the language in which they were written.

| Method | Path | Purpose |
| --- | --- | --- |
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
| POST | `/api/story/finish` | Collect the first-time reward by `chapter` number. |
| GET | `/api/shop` | List products, effects, and quantities in your bag. |
| POST | `/api/shop/buy` | Buy a product by `code`. |
| POST | `/api/shop/use` | Feed a purchased snack or give a gift by `code`. |
| GET | `/api/room/layout` | Read owned furniture and saved positions. |
| POST | `/api/room/layout` | Place or store owned furniture with `code` and `placed`. Optionally send `x` and `y` together as integer percentages, or set `flipped`. GET reports the allowed bounds for each item. |
| GET | `/api/health` | Check the backend's database connection. |

Chat looks for an intent in what you wrote and takes Little Hu Tao's current stats into account. The dialogue library has 162 lines in each language. The server uses the language of a clear message and falls back to the selected UI language when it's ambiguous. A 300–800 ms pause gives her a moment to think before returning the full reply and updated game state. The JSON contains `text`, `id`, `created_at`, and `character`.

## Development

The illustrated room backgrounds are WebP files in [frontend/public/art/rooms](frontend/public/art/rooms). Character art is in [frontend/public/assets/hutao](frontend/public/assets/hutao). Story pages use full illustrations, wardrobe cards use single portraits, and the original collages appear on the art wall. If you change the composition of a default interactive pose, update its silhouette in [frontend/src/art](frontend/src/art).

```sh
# Run in frontend/
npm run build

# Run in backend/ with the Python 3.12 virtual environment active
python -m unittest discover -s tests -v
```

---

# 小胡桃养成所

一个本地单人玩的 2D 网页养成小游戏。来小屋找小胡桃玩、给她挑衣服，顺便读读她的成长日记。四套服装和默认服装的互动姿势使用用户提供的 PNG，房间场景使用本地 WebP 插画。

## 启动

准备 Docker Compose v2 和 Node.js 22 或更新版本。先在项目根目录启动 FastAPI 和 PostgreSQL。

```sh
docker compose up --build -d
docker compose ps
```

后端会在启动前自动运行 Alembic 迁移。默认数据库名为 `hutao`，存档保存在 Compose 的 `hutao_data` 数据卷中。平时用 `docker compose down` 停止服务，下次启动会接着上次的存档。

再开一个终端启动 React 前端。

```sh
cd frontend
npm ci
npm run dev
```

打开 [养成房间](http://localhost:5173)。如果手机和电脑在同一个局域网，手机可打开 Vite 在终端显示的 `Network` 地址。

后端默认监听 `127.0.0.1:8000`。接口说明见 [FastAPI 文档](http://localhost:8000/docs)，数据库连通状态见 [健康检查](http://localhost:8000/api/health)。

## 环境变量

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

## 玩法

- 四项状态值的范围都是 0–100。心情、饱食度、精力每小时自然下降，亲密度每 6 小时未互动下降 1 点。回到游戏时会补算离线变化。
- 签到每天一次，基础奖励 100 枚金币。连续签到逐日多送 10 枚，额外奖励最高 50 枚。玩耍也会给金币和经验。
- 每累计 100 经验升一级。默认衣服已拥有，巫女服可以直接攒金币解锁。魔法少女和圣诞装分别在 2 级和 3 级可购买。升级还能听到新台词。
- 穿往生堂服时，点击角色或玩耍会挥手，摸头会比心，投喂会害羞，休息时会抱着小幽灵打盹。
- 点房间地面，小胡桃就会走过去。房间获得焦点后，也可以用方向键或 WASD 控制。每套衣服有五个可选动作，走路时会交替迈步和收脚。巫女可以摇神乐铃，魔法少女可以提裙转圈，圣诞装可以捧杯喝可可。按相机会拍下她当下的姿势和位置。
- 每天首次进入游戏会生成一件随机事件。同一天只有一次选择，刷新能看到已选结果。日记会在进入时生成并补记错过的日期。
- 在 **小游戏** 里玩 30 秒的抓小幽灵和梅花收集，也可以和小胡桃猜拳。每天分别能玩 5、5、10 局，抓小幽灵结算后还需要等 1 小时。
- **每日任务** 每天零点随机抽取三项，完成后手动领 20–50 金币。亲密度到 20、50、80 时分别解锁一章 **剧情**，首次读完每章领 50 金币和 5 经验，之后可随时回看。
- 在 **商店** 买食物、礼物和家具。投喂时可选已买的食物，礼物在商店送出。在房间打开 **装饰** 可以摆放、移动、翻转或收回最多五件家具，可以拖动家具，或选中场景中的家具后用方向键微调。位置和朝向随存档保存。退出装饰后可以点家具互动。
- 项目只使用一个本地存档。用同一台后端打开游戏的设备会读写同一份进度。
- 默认显示英文。点击右上角 **EN / 中文** 可切换语言，刷新或下次打开时会沿用当前浏览器保存的选择。

## 往生堂的日常 · 2.0

| 入口 | 玩法与规则 |
| --- | --- |
| 养成房间 | 北京时间 06、12、18、22 点分别进入早上、下午、晚上和深夜。每天抽一次天气，晴天心情 +2，雨天 −2。春季飘梅花、夏季有萤火虫、秋季落叶、冬季飘雪。每季有一个限定事件加入当日事件池。早上首次养成互动额外 +5 经验，深夜休息恢复 45 精力。 |
| 出门散步 `/outing` | 每次消耗 10 精力，随机到四个地点之一。每天 3 次，间隔 30 分钟。遇到当天首个奇遇前，每次散步有 30% 几率遇到糖葫芦奶奶、迷路幽灵、梅瓣或熟人。地点和经历会出现在明信片、日记和聊天记录里。 |
| 房间角落的小幽灵 | 点击阿飘可改名、看台词、喂食。5 金币买小饼干，也可用背包里的梅花糕。每天喂 3 次，每次 +2 亲密度、+10 幽灵经验。初始 70 经验，满 100 升级。3 级起每天可一起捉迷藏一次，30 秒找出 5 次，得 30 金币和 20 角色经验。 |
| 梅花园 `/garden` | 三块花圃，种子每颗 20 金币。每 4 小时长一阶，播种后第 12 小时起收 3 朵，第 24 小时起枯萎，只能收 1 朵。 |
| 厨房 `/kitchen` | 两朵梅花和一份糖做梅花糕，一朵梅花和一份热水泡梅花茶，两份山楂和一份糖做糖葫芦。糖、热水、山楂价格分别为 5、3、5 金币。制作需 10 秒。成品进背包，自制食物有专属投喂台词。 |
| 打工 `/work` | 每天接一单。接待客人 30 分钟得 40 金币、3 亲密度。整理账本 15 分钟得 25 金币、10 经验。夜里巡逻 45 分钟得 60 金币，结算消耗 10 精力。后端保存截止时间，回来后手动领钱。 |
| 相册 `/album` | 房间右下角可拍照，每天 5 张。照片卡可放大、删除、最多收藏 3 张置顶。照片画面保存在拍摄时使用的浏览器，数据库保存日期、台词编号、场景、天气、服装和收藏状态。初见、亲密度首次到 50 和 80 的周年当天分别送台词和 50 金币。 |
| 分支剧情 `/story` | 亲密度 100 解锁第四章《梅花开了》。完成第四章且连续签到 7 天解锁第五章《我们的约定》。重读可改选另一个分支，四个小结局都读过可得真结局，并在结局墙获得「全都知道了」勋章和 100 金币。 |
| 图鉴 `/collection` | 从首页完成度进入。共 23 项，包括 4 套服装、6 种食物、5 种幽灵形态、8 种奇遇。收集后显示插画和日期。 |
| 每日任务与成就 | 任务池扩大到 18 项，每天仍抽 3 项。新增播种、收花、做点心、喂自制点心和完成打工。成就墙共 12 项，新增首次出门、幽灵 3 级、收获 10 朵、制作 5 份、连续打工 3 天、累计 10 张照片、读完第五章、全服装和亲密度 100。 |

[2.0 预设包](backend/app/data/hutao_lines_2.json) 由前后端共用，含中英文各 225 条配对台词及界面文案、事件选项和照片配文。项目根目录运行 `python -m json.tool backend/app/data/hutao_lines_2.json` 可检查 JSON。后端启动时还会检查中英结构及台词数量。

### 2.0 新增接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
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

## API

请求头 `Accept-Language: en` 或 `Accept-Language: zh` 可指定接口文案的语言，默认英文。语言偏好会写入浏览器和存档，历史聊天保留原文。

| 方法 | 路径 | 行为 |
| --- | --- | --- |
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
| POST | `/api/story/finish` | 按章节编号 `chapter` 领取首次读完奖励。 |
| GET | `/api/shop` | 查看商品、效果与背包数量。 |
| POST | `/api/shop/buy` | 按 `code` 购买商品。 |
| POST | `/api/shop/use` | 按 `code` 投喂背包食物或送出礼物。 |
| GET | `/api/room/layout` | 读取已拥有家具和保存的摆放状态。 |
| POST | `/api/room/layout` | 传入 `code` 与 `placed` 摆放或收回家具。可选参数包括成对提交的整数百分比坐标 `x`、`y`，以及翻转开关 `flipped`。GET 返回每件家具可摆放的范围。 |
| GET | `/api/health` | 检查后端与数据库。 |

聊天按消息关键词和小胡桃的状态选句，中英文各有 162 条。消息语言明确时按消息语言回复，判断不出时采用界面语言。等小胡桃想 300–800 毫秒后，JSON 会一次带回 `text`、`id`、`created_at` 和最新养成状态 `character`。

## 替换画面与开发检查

房间插画以 WebP 格式保存在 [frontend/public/art/rooms](frontend/public/art/rooms)，角色素材在 [frontend/public/assets/hutao](frontend/public/assets/hutao)。剧情插画展示整张图，换装卡使用单角色图，原始拼图放在展示墙。替换默认互动姿势时，如果构图变化，请同步调整 [frontend/src/art](frontend/src/art) 里的轮廓。

```sh
# 在 frontend 目录检查 TypeScript 和打包
npm run build

# 在 backend 目录的 Python 3.12 虚拟环境运行测试
python -m unittest discover -s tests -v
```
