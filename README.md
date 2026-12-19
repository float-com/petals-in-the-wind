# Petals in the Wind · 风中落梅

> **When the wind rises, the petals fall, and she smiles.**
>
> 风起，梅落，她笑。

![Little Hu Tao makes a heart beside a tea table under the lanterns of Wangsheng Hall.](docs/screenshots/tea-for-two.jpg)

[中文介绍](#小胡桃养成所) · [v5.0.0 特刊](#v500-完整特刊与验收总结) · [Gameplay GIF](#a-light-for-wisp) · [Quick start](#quick-start) · [本地启动](#本地启动) · [Developer notes](#developer-notes)

You stop at the door of Wangsheng Hall to look at a plum blossom. By the time you look up, Hu Tao has poured two cups of tea. A little ghost has taken your seat.

**Petals in the Wind** is a single-player 2D browser game about keeping Little Hu Tao company. Tap the floor and she’ll walk over. Tap the tea table and she’ll tell you which cup she saved for you. Play in English or Simplified Chinese on your phone or computer.

## 5.9.0 · Mix and match

Open the [dressing table](http://localhost:5173/wardrobe#looks) or [accessories shop](http://localhost:5173/shop#accessories). Preview one accessory and one aura on any outfit in five poses. Four outfits unlock the tiara and ten photos unlock Moon and Stars. The other ten pieces total 420 coins. Save up to six named combinations of outfit, accessory, aura, travel curio and backdrop. Saving leaves your current look in place. Applying a look changes all five together. A change of travel curio counts toward the cabinet's daily limit.

Choose **Change room** (or **Backdrop** on small screens) below the scene to browse all six backdrops. The shutter captures the room with your current look, including accessories and light effects. See the [four-release test report in Chinese](开发进度.md#v560---v590-大素材扩容验收报告).

Version 5.9.0 exports `petals-local-2` and also restores `petals-local-1` from 5.5.0 through 5.8.0. See the [static pack guide](docs/outfit-packs.md) to add preview-only outfits locally.

## 5.8.0 · Six cottages

Visit the [wardrobe](http://localhost:5173/wardrobe#backgrounds) and switch to the Moonlit Bamboo Pavilion, Lantern Harbor Loft or Hearthside Tea Lodge for free. Try the sailor outfit by the harbor or the reindeer cloak by the fire. Six new four-line scenes bring the total to 30. The sky, reflections, furnishings and wall displays appear in photos. Vite builds the paintings locally. Saves from 5.5.0 through 5.8.0 can be restored.

## 5.7.0 · Fourteen treasures

Collect fourteen curios in the [cabinet](http://localhost:5173/shop#curios). Display two different items and take one on trips. Polish one exhibited item per game day for 3 mood and 4 XP. Both stands and care history travel with your save. Local restore accepts 5.5.0 through 5.7.0.

## 5.6.0 · Three room plans

Open [Decorate](http://localhost:5173/#decorate) to place 12 of 16 furnishings and save three named layouts. The fish and cushion share a scene, and the writing desk borrows a book from the shelf or table. Switch on sound for the gramophone and wind chime. Captures use a 1440 px long edge on both desktop and mobile. This build also imports original 5.5.0 ZIPs. Keep a copy before upgrading.

## 5.5.0 · Take the cottage with you

**On Windows**, start Docker Desktop in Linux container mode. Double-click [Start-Companion.cmd](Start-Companion.cmd) to build the app and open the [small window](http://127.0.0.1:5173/#mini). The first build needs an internet connection for images and packages. The local game needs no provider account or host installation of Node.js or PostgreSQL. See [Quick start](#quick-start) for options.

1. On the old computer, open [Diary → Save archive](http://127.0.0.1:5173/diary#save). If you used another browser or address, open the album there first to sync any browser-only photos. A card without an original keeps its metadata. Check the original count before moving.
2. Choose **Download save archive**. Store the ZIP privately on a different device. It includes chat and photos in plain form. Keep the original ZIP intact. A digest detects damage and does not prove the sender is trustworthy.
3. On a second installation of **5.9.0**, close other game tabs, select the file and check the date, level, counts and SHA-256. Confirm within ten minutes to replace the local game. A new preview supersedes the last one. To undo, download the latest pre-restore snapshot here and select it like any other archive.

The local archive covers 37 game tables, including the diary, shared memories, story choices, furniture, room plans, curios, looks, accessories, auras, backgrounds, progress in games, receipts, favorites, both frames and available WebP originals. Account access, feedback, shared wishes, service quotas, keys, generated audio, unsent taps and device-only preferences stay outside it. AI and speech opt-ins reset in the restoring tab. Invite games use the [server backup procedure](deploy/README.md).

Only the local game accepts these files on a loopback address. The current format is `petals-local-2` at migration `0024`. Limits are 146 MiB per ZIP, 16 MiB and 100,000 rows of game data, and 4,096 still images up to 128 MiB total. Each image is at most 1 MiB and 2048 px per side. Files are stored without compression. The manifest records SHA-256 for each payload. The server checks names, sizes, data types and references and decodes originals before accepting a restore. It keeps the latest three backups in the local `snapshots` volume. Keep a separate copy in case the device fails.

## 5.4.0 · Eight places to wander

Preview all eight landscapes on the [Outings](http://localhost:5173/outing) page. A preview uses no energy or walk. Four new walks lead to Wangshu Inn Terrace, the Qingce Terraces, the Guyun Sea Cliffs and moonlit Luhua Pool. Watch for a mended wind chime, a guiding heron, a shell collector and a moonlit lotus. The collection grows to 36, retaining old stamps and their thresholds. Four different destinations still earn Four Postmarks.

The room camera catches the lantern-lit train and reflections, swaying bamboo and incense, or butterflies in shafts of greenhouse light. Reduced motion and background tabs pause the moving layers. Version 5.4.0 also updated the artwork for cards, goods, the original 26 medals, 12 stamps and seven curios.

## 5.3.0 · A voice at the window

Open **Chat voice** beside the [Chat](http://localhost:5173/chat) heading or in [Our memories](http://localhost:5173/diary#memories) → Settings. The default is **Off**. **Chimes** makes little melodic syllables locally with Web Audio. **Server voice** requires explicit selection for this save and tab. It sends only new assistant replies to a configured speech provider on a cache miss. The provider may charge the operator. Tap the stop button to interrupt. Muting, leaving chat or hiding the page clears the queue. The weather grows quieter as each line plays. Unavailable speech falls back to chimes.

**Optional backend settings**　Privately set `TTS_ENDPOINT` to the full trusted HTTPS speech URL, `TTS_API_KEY` and `TTS_VOICE`. To use a local adapter, the backend also accepts an HTTP loopback URL. Restart the backend or recreate its container. The adapter accepts a bearer-authenticated POST with `model` (`TTS_MODEL` defaults to `tts-1`), `voice`, `input` and `response_format` set to `wav`. Return a complete PCM WAV, 16-bit mono or stereo at 8–48 kHz, 0.05–40 seconds and at most 2 MiB. Never put credentials in a URL.

The private `voice` volume uses `HUTAO_TTS_CACHE_DIR=/data/voice`. Outside Compose, the default is `~/.petals/tts`. Only use a dedicated directory. The cache may contain personal dialogue. Keep it private. Entries use the reply language, voice and text digest. Change the voice ID when replacing its model. `TTS_CACHE_MB` defaults to 64 MiB (2–512). The oldest clips go first. `TTS_DAILY_LIMIT` counts synthesis attempts per player and game day, 30 in invite mode and 120 locally by default, at most 1,000. Zero turns the service off. Allow 2 seconds between new clips and 30 requests per minute including cache hits.

## 5.2.0 · Two ways to chat

Open [Chat](http://localhost:5173/chat) and tap **Local only** to see the options. Local chat is the default and needs no key. With **Prefer AI**, a DeepSeek-compatible service receives this message, up to eight recent messages (including local turns), your nickname, up to three diary excerpts and a summary of this save. Leave private information out of chat. This choice stays with this save in the current tab. The portrait follows the reply’s mood. Local replies take over on timeout, invalid output or exhausted allowance.

**Optional server configuration**　Set `DEEPSEEK_API_KEY` privately in the backend environment. Never put it in the browser, a checked-in file, a command line or a screenshot. Restart the backend or recreate its container. The defaults for `DEEPSEEK_BASE_URL` and `DEEPSEEK_MODEL` are `https://api.deepseek.com` and `deepseek-flash`. The server appends `/chat/completions`. Use a trusted HTTPS endpoint. See [DeepSeek JSON output](https://api-docs.deepseek.com/guides/json_mode/). The model can be wrong and cannot change game state.

`DEEPSEEK_DAILY_LIMIT` defaults to 30 per player in invite mode and 120 in local mode. Zero disables AI. The daily counter follows the game clock, caps at 1,000 and counts attempts, including failures. The provider may bill the operator. Requests have an eight-second deadline and no retries. System and context content together fit in 6,144 UTF-8 bytes, with 300 output tokens. Storage and retrieval use the existing game database.

## 5.1.0 · Keeper of Curios

Browse the [cabinet](http://localhost:5173/shop#curios) or [curio album](http://localhost:5173/collection#curios). Display two of fourteen pieces in all six cottages and pick one to take on walks or to the arcade. Tap the shelf at night to wake the red butterflies. Collect any seven for 35 coins and a title. Your existing stamp book stays intact.

## v5.0.0 release highlights and verification

**A photo for the wall.** Try the [garden](http://localhost:5173/garden) first. If you find a rare plum blossom, tie it with a different color and put the bouquet on the tea table. Wait for dusk, take a picture and open the [album](http://localhost:5173/album) to hang it on the wall. The next photo will show the first one in its frame.

**An evening in the cottage.** Choose *Fireflies on Wuwang Hill* or *A Lantern Rite Promise* from the [story shelf](http://localhost:5173/story). Pick a tempo in Lantern Rhythm, return to a saved Wisp Merge board, or open [Mini mode](http://localhost:5173/#mini) to study by candlelight. The [weekly digest](http://localhost:5173/diary#weekly) makes a bilingual keepsake of your last seven game dates.

**Release checks.** We ran 238 backend and 139 frontend tests and upgraded sample saves from `0008` and `0013` to `0018`. Chrome covered all 14 pages in both languages at desktop and phone sizes. An isolated HTTPS rehearsal restored the database and album together, including the exact photo bytes, wall placement, coin balance and all 16 board cells. Offline mode shows a bilingual notice. Your save stays on the server.

[How to start](#quick-start) · [Gameplay and rewards in Chinese](功能清单.md#v500-完整特刊与验收总结) · [Test scope and limitations in Chinese](开发进度.md#v500-完整特刊与验收总结)

## Two chances to make a wish

<p align="center">
  <a href="docs/screenshots/greenhouse.jpg"><img src="docs/screenshots/greenhouse.jpg" width="49%" alt="Hu Tao rings a cluster of bells as petals fall in the sunny greenhouse."></a>
  <a href="docs/screenshots/lantern-fair.jpg"><img src="docs/screenshots/lantern-fair.jpg" width="49%" alt="A postcard from the Liyue Riverside Lantern Fair, where a paper boat carries a wish downstream."></a>
</p>

In the greenhouse, you have until a petal touches the floor. At the lantern fair, you have until a paper boat rounds the bend. Hu Tao never asks whether you made the same wish twice.

- **Stay for tea.** Grow plum blossoms, save one for the teapot and make little cakes with the rest. Offer the ghost a bite. At level three, it starts playing hide-and-seek.
- **Make the room yours.** Pick from twelve outfits, each with five poses. Try ringing a little gold bell in the Christmas Reindeer cape. Move the bookshelf, turn the lantern around, or spread a rug by the window. Take a photo before she changes her mind.
- **Take the long way home.** A walk brings back a postcard and sometimes a chance encounter. Your journal keeps the day’s small surprises. As your bond grows, five illustrated chapters open up, with paths you can revisit.

## A light for Wisp

The prettier cup is yours. For Wisp, Hu Tao slips into her starry dress and lights the way home.

![In-game footage of Hu Tao walking to the tea table, making a heart with her hands, changing into her Magical Girl dress and lighting the red lantern with her wand.](docs/screenshots/a-light-for-wisp.gif)

## 3.1 · Under One Roof

![Hu Tao reading with Wisp in the new parlor, captured in-game](docs/screenshots/cottage-reading-zh.png)

Pull back to see the whole cottage. Hu Tao can fetch a book, settle into her chair, or leave the tea to cool while she watches the window. Wisp follows along, and 30 four-line scenes respond to the weather, time, furniture, study breaks, framed photos, bouquets, level-five Wisp and outfits.

Leave the [room](http://localhost:5173/) open after the welcome. With the tea table out, the first little scene can start in about a minute. Take over at any time. After ten quiet seconds, she’ll go back to her own plans.

- All twelve outfits have six transparent walking frames and three new poses for sitting, lying down and sipping tea. Tap the floor to guide her around the furniture.
- The Plum Quilt Bed, Cushioned Chair and Round Tea Table come free with every save. The game places them where there is room, and you can move or store them in **Decorate**. Up to twelve pieces share a layout across all six themes.
- The main story and all three side stories play automatically at 1×, 1.5× or 2×. Choose the replies yourself. The reader saves the ending or claims the first-time reward, then opens the next unlocked chapter in the same series.

## 3.0 · A life of her own

Rain taps the lattice. Hu Tao stirs on the rug, still holding Wisp. She hears your footsteps and comes over to tell you she saved you a plum cake. The tiny bite out of it, she insists, was Wisp’s.

![At eleven, one lamp shines beside the rainy window. Hu Tao naps with Wisp on the rug.](docs/screenshots/home-in-the-rain-en.jpg)

Once the game is running, open [Home in the Rain](http://localhost:5173/#rainy-night). You can answer her, skip ahead or replay this scene without changing your save. In your own room, the weather, the hour and the things you’ve done together shape the welcome.

- **Give her a moment.** Leave a bookcase by the window or a desk beneath the lantern. She might wander over to read, write or watch the rain. Tap **Everyday moments** below the room to try [six new poses in each of the twelve outfits](docs/screenshots/life-poses.jpg). Tap the floor to take the lead again.
- **Come back later.** After the first visit, she’ll wait at least 30 minutes before greeting you again. A rainy night after three hours away brings a longer welcome. A table and a memory of plum cake give her something rather specific to confess.
- **Open [Our memories](http://localhost:5173/diary#memories).** Look up your first gift, read the eight milestones or choose a nickname. You can switch off wandering and welcomes separately. Try asking in chat, “Where did we go on our last walk?”

## Quick start

**Windows companion** · The [launcher](scripts/Start-Companion.ps1) checks the local Docker engine and Compose, starts PostgreSQL 16, waits for the backend to run `alembic upgrade head`, then verifies the database, migration and game mode. It uses the standard `hutao` project and the same saves as the default Compose setup. Back up existing data before upgrading. If your old save uses a custom project, back it up, upgrade that project to 5.9.0 and export the ZIP from there before switching. Stop Vite if it occupies port 5173.

```powershell
.\Start-Companion.cmd -CheckOnly
.\Start-Companion.cmd -Full
.\Start-Companion.cmd -Offline -NoOpen
.\Start-Companion.cmd -Port 5174 -ApiPort 8001
docker compose --profile desktop down
```

Run one line at a time. The options check prerequisites, open the full game, reuse existing images without opening a window, or change the two loopback ports. Edge or Chrome opens an app window when installed. Other browsers open a normal tab. Closing a window leaves the containers running. The last command stops the default project and keeps the volumes. To run this profile without the Windows script, use `docker compose --profile desktop up -d --build --wait` in local mode.

The launcher leaves the host's PostgreSQL port 5432 free. For a separate local game, run `.\Start-Companion.cmd -ProjectName hutao-local-demo -Port 5174 -ApiPort 8001` and use `docker compose -p hutao-local-demo --profile desktop down` to stop it. Changing the project changes the volumes. Reuse the same name to return to that game. After updating the source, launch once without `-Offline` to rebuild.

**Private settings** · Leave providers unset for local chat and chimes. For optional services, set `DEEPSEEK_API_KEY` or the set `TTS_ENDPOINT`, `TTS_API_KEY`, `TTS_VOICE` privately in the server environment or in the ignored root `.env` and relaunch. Use a trusted provider. Provider fees and data transfer may apply. Keep credentials out of the frontend, example files, terminal history and screenshots. Validate with `docker compose config --quiet`. The chat and voice sections above describe consent, limits and protocol details.

**Developer setup** · Install **Docker Compose v2** and **Node.js 22+**. From the repository root, start PostgreSQL and FastAPI, then launch the frontend.

```sh
docker compose up --build -d
cd frontend
npm ci
npm run dev
```

Open the [Pet Room](http://localhost:5173/). For a phone on the same Wi-Fi, use the **Network** address printed by Vite. On small screens, open **Menu** for navigation, check-in, **EN / 中文** and sign-out in the friends beta. If you change languages on the invitation screen, the choice applies to the save you open next. Otherwise each save keeps its own preference. Chat uses local dialogue and works without an API key.

The backend runs migrations on startup. In the default local mode, devices connected to it share the save in the `hutao_data` volume. Keep the project’s separate `photos` volume with the database. To stop, press `Ctrl+C` in the Vite terminal and run `docker compose down` from the project root.

**Tea for Two · 3.2.1** On a fresh save, tap the round tea table or select **Have tea**. Pause or advance one line at a time. The scene waits for your reply at three points, and earlier answers shape the ending. **Replay tea** is available after finishing or skipping. Only the completion flag is saved.

**Upgrading an existing save.** Back up PostgreSQL and the matching album originals together. Keep the original Compose project and both volumes, then run the startup commands above. Avoid `docker compose down -v`, which deletes the volumes. Migrations through `0024` keep existing progress and add wall frames, flowers, invitations, story bookmarks, spending receipts, the 2048 board, the curio cabinet, per-save chat and voice allowances, three room plans, a second display, care history and six looks with accessories and auras. Older saves can replay tea. On first use after `0005`, the game imports evidence of past activity. Automatically filled journal dates alone don’t count as days together.

### 4.9.0 · Quest shortcuts and lost connections

Follow an unfinished [quest](http://localhost:5173/quests) to check-in, backgrounds or its game. The final action is yours. If you lose the connection after a purchase, reconnect and check your bag. Any purchase the server completed stays in your save.

### 4.8.0 · Resuming a round

A timed round restores targets only when the round ID still matches. An idle arcade stops polling its clock. The [round controller](frontend/src/useArcade.ts) and [settlement rules](backend/app/arcade_results.py) handle play and rewards separately.

### 4.7.0 · Secret badges and quick commands

- Use **Ctrl+K** or **⌘K**, or tap **Commands** in the menu. Search in either language, use the arrow keys and Enter to choose, or press Esc to close. Pick food, change outfits, choose a beat, start or resume study, open a promise, aim the camera or change lighting. Aiming takes no photo until you press the shutter.
- Visit the [achievement wall](http://localhost:5173/diary#achievements) for 28 badges and wearable titles. `GET /api/achievements` marks 12 with `secret`. Locked secrets show hints and numbered title placeholders. Existing saves receive eligible rewards once from recorded actions.
- Each of sixteen pieces of furniture has a follow-up line for four times of day and three moods, with 192 bilingual pairs.

### 4.6.0 · Wisp Merge, weekly diary and home screen

- In [Games](http://localhost:5173/games), swipe, press an arrow key or tap an arrow to combine matching tiles on a 4×4 board. Wisp appears at 64 and lights a lantern at 2048. Save and leave anytime. Collect after a valid move, up to three rounds a day. The top tile pays up to 64 coins and 8 XP.
- Open the [weekly digest](http://localhost:5173/diary#weekly) for today and the previous six game dates. Check active days, messages sent, finished games, new badges, photos kept and favorite food and outfit. Ties favor the most recent choice. Preview the latest available starred photo or an illustration and save a bilingual 1080×1440 PNG locally.
- On the production build over HTTPS or localhost, use the browser’s install or home screen command where available. The worker caches only a bilingual offline notice, its stylesheet and the plum icon. Connecting to the server is required to view or play a save.

### 4.5.0 · A Lantern Rite Promise

Choose the first cover on the [story shelf](http://localhost:5173/story) to visit the wharf. Look for three keepsakes. Each opens a clue you can take into [chat](http://localhost:5173/chat). Try “A travel tale” and follow with “And then?” to continue in English or “后来呢？” to continue in Chinese. The arrows in chat load 40 earlier or later messages at a time. Resizing the window keeps the latest reply in view if you were at the bottom. You can read older messages without jumping back to the newest one.

### 4.4.0 · Candlelight and the little nook

Tap the lantern in the header or open [companion settings](http://localhost:5173/diary#memories) to choose **Warm paper**, **Candlelight** or **Room time**. Room time follows the save’s clock, with candlelight from 6 pm until 6 am. Windows in this browser share the setting.

Select the small window icon in the header to open [Mini mode](http://localhost:5173/#mini). You can switch views during a study session and keep the same timer. On wider screens, use **Open in a small window** in the nook to request a 390 × 570 browser window. The browser decides where to open it and whether to allow pop-ups.

### 4.3.0 · Purchase receipts and retries

Purchase, use and ghost feeding share a limit of 60 successful actions per player per minute. Send a fresh UUID for each deliberate action. Retry a lost acknowledgment with the same ID and payload to read the current state without paying again. Reusing the ID for a different action returns 409. The client retries a dropped connection once. Upgrade the browser build together with the API.

### 4.2.0 · Fireflies on Wuwang Hill

Choose **Fireflies** on the [story shelf](http://localhost:5173/story). Follow the pine trail to the reed crossing. Swipe or use the arrow keys to turn pages. Each of the three hidden keepsakes gives you a clue to ask Hu Tao about. You can change your answers on a reread and keep the true ending once you find it.

### 4.1.0 · Lantern Rhythm and room invitations

- In **Lantern Rhythm**, choose Still courtyard (96 BPM, 32 notes, 23 seconds) or Petal flurry (120 BPM, 48 notes, 19 seconds). Tap D F J K or a lantern. Perfect and Good earn 100 and 60 points. Each hit gives one coin, every four Perfect notes give one XP and a full combo adds five coins. Both tempos share three plays a day. Leave and rejoin within two minutes to finish the same song. The clock keeps running.
- With autonomous life on, tap the occasional speech bubble to play one hand, finish a poem or name a blossom. These local invitations use no turns and give no rewards. Close the card to let the room carry on.

### 4.0.0 · Framed photos, window skies and bouquets

Pick up to two photos in the album. Hang them by the window or on the beam. Frames and display stands leave room for both the lantern and the wind chime. Open a frame to enlarge or remove it. Removing a frame is free, with up to 24 other changes per game day. The shutter includes the flowers, pictures and the current sky across all six cottages.

Water during one, two or three growing stages for a 20%, 45% or 80% chance of an extra blossom at full bloom. Up to three rare blossoms a day, 75% snow and 25% gilt ink. Tie one blossom of each of two colors. Display one bouquet on a placed table or give it to Hu Tao once a day for +5 mood and +3 bond. The flower bench records the first gift date for each pair.

### 3.9.0 · Diary and badges

In the [diary](http://localhost:5173/diary), combine month, keyword and activity to find entries and shared memories. An earned badge opens a note and its date. Moment dates use the save’s time zone. Filters run in the browser and never send your search text to the server.

### 3.8.0 · Stamps, badges and room scenes

- Open [Collection](http://localhost:5173/collection) to read the congratulations on earned stamps. Each group has three one-time coin gifts of 10, 20 and 40. `GET /api/collection/status` includes `milestones`. Send the displayed `group` and numeric `target` to `POST /api/collection/claim`. A repeated claim grants zero.
- Choose an earned title on the [achievement wall](http://localhost:5173/diary#achievements). `GET /api/titles` returns available labels, selection and revision. `POST /api/titles` takes the latest `revision` and an earned `code`, or null to remove it. The room bootstrap includes the selected title in both languages.
- Place a round tea table with a potted plum, or a little bookshelf with a wooden table. Play either scene from the room, or wait for afternoon tea or evening reading. Keyboard users can skip the navigation and dismiss an achievement with Escape.

### 3.7.0 · Keepsakes and the wishing branch

Visit [Our memories](http://localhost:5173/diary#memories) to make a bilingual PNG from an unlocked story, verse and photo. Wisp learns to carry a lantern at level 4 and petals at level 5. In invite mode, `GET /api/blessings` lists anonymous bilingual wishes. Submit one with `POST /api/blessings` using a 32-character lowercase hex `request_id` and a `motif` and `wish` from the list. Only the preset combinations are accepted.

### 3.6.0 · Promises, poetry and the calendar

Make a promise in the room and return after at least 30 minutes away. Chat has verse and riddle challenges and a bilingual poetry book. Click the weather for tomorrow’s forecast or the season for ornaments and gifts. Hang a red lantern and tap it between 18:00 and 05:59 for a daily fortune. If disconnected, stay on the page and check your progress before retrying the last furniture edit.

- `POST /api/life/promise` accepts `kind` (cake, rain, walk or poem) and a UUID `request_id`.
- `GET /api/poetry` returns the book and current questions. `POST /api/poetry/answer` takes `kind` (verse or riddle), `turn` and a zero-based `choice`.
- Forecasts, fortunes, seasonal ornaments and gifts use the current game date in `day` (YYYY-MM-DD). The API table lists their individual routes.

### 3.5.0 · Study, play and grow

Choose **Study together** for a quiet 25 minutes in the room. Pause, resume or end at any time. The first three completed sessions each day give 3 mood and 5 XP. Reopening the cottage recovers the server timer. In chat, try asking about the weather, outfits, your last snack or your bond.

- `POST /api/focus/start` starts or recovers a timer. Send its `token`, `revision` and an `action` of `pause`, `resume`, `stop` or `finish` to `POST /api/focus/control`.
- Start Plum Blossom Pairs with `memory`, then `POST /api/games/flip` with `round_id` and zero-based `turn` and `index`. Settle using the round ID and game type. Match six pairs in 90 seconds, up to 120 flips and five rounds per day. Each pair gives 4 coins and 1 XP. Ghosts and blossoms pay double coins from the third consecutive hit. Best-of-three uses one turn per throw, including ties.
- Use `POST /api/garden/water` with `plot`, `plant_id` and `step` from garden status. Save up to one hour per growth stage. Wilting still starts at 24 hours. Wisp’s Snow Plum Puff uses three blossoms, one sugar and one hawthorn. Each puff continues a three-part snowman story, even if you serve another treat in between. Cooking requires `last_recipe_id` as `after_id` to avoid repeated orders.

### 3.4.0 · Sounds in the cottage

Turn on **Sound** in the header or companion settings and adjust the volume. Each browser remembers your choice for this save. The game synthesizes sound locally after a gesture. Reduced motion shortens cues and silences the weather. On mobile, open **Menu** for the controls.

### 3.3.0 · Room and photo storage

`GET /api/room/bootstrap` returns character, layout, life, event and ghost together. The individual endpoints still work. Login allows ten failed or pending attempts per IP per minute per process. A 429 includes `Retry-After`.

Send static WebP (up to 1 MiB and 2048 pixels per side, 128 MiB per player) to `PUT /api/photos/capture/{token}` with a unique UUID per shot. Retry with the same token. `GET` and `PUT /api/photos/{id}/image` read and attach originals only for the current player. Run directly with `HUTAO_PHOTO_DIR` (default `var/photos`) or keep the Compose volume at `/data/photos`. Back up both stores before upgrading.

### 3.2.2 · Preparing for the friends beta

The room loads first. Other pages and poses load on demand. See the [archived PNGs](archive/art-originals). The game uses [WebP copies](frontend/src/art/web) with versioned URLs. Signed-in testers can open **Menu → Beta feedback** on mobile or use the feedback button in the desktop header. A failed submission keeps the draft in the current tab. A successful one returns a receipt number.

The [server setup](compose.production.yaml) uses an independent database, invite-only access and HTTPS. From the repository root, copy [the configuration template](.env.production.example) to `.env.production`, set the hostname and two distinct passwords, then follow the [server guide](deploy/README.md). The template binds to loopback. The startup command is `docker compose --env-file .env.production -f compose.production.yaml up -d --build --wait`. Keep local development on the original Compose file.

PostgreSQL backups run daily at 04:00 Beijing time. The default retention period is 14 days in `./var/backups` on the host. The same tar archive includes synchronized photos and a checksum manifest. Keep any unsynced browser originals. Run `docker compose --env-file .env.production -f compose.production.yaml exec -T backend python -m app.feedback --limit 20` to review reports privately. Replace `app.feedback --limit 20` with `app.diagnostics --lang en` to review active days, daily and 7/30-day activity, feedback counts and album health. Add `--format csv` for category totals without identifiers or messages.

### Local friends beta

Use a separate Compose project to try personal access codes with a test database. Run these PowerShell commands from the repository root.

```powershell
$env:HUTAO_MODE = 'invite'
$env:HUTAO_COOKIE_SECURE = 'false'
$env:HUTAO_API_PORT = '18320'
docker compose -p hutao-beta up --build -d --wait
docker compose -p hutao-beta exec backend python -m app.auth issue friend-a
docker compose -p hutao-beta exec backend python -m app.auth issue friend-b
$env:VITE_API_TARGET = 'http://127.0.0.1:18320'
npm --prefix frontend ci
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
```

Open [the beta room](http://127.0.0.1:5174/) in separate browser profiles, one per access code. Keep the generated codes private. Use `rotate friend-a` in place of `issue friend-a` to replace the code while keeping the save, or `revoke friend-a` to revoke the code and its sessions. `HUTAO_COOKIE_SECURE=false` is for loopback HTTP tests. Keep the default `true` with HTTPS. A reverse proxy should preserve the browser-facing host and scheme for same-origin requests.

The browser uses `GET /api/auth/status` to check access, `POST /api/auth/login` with a JSON `code` to sign in, and `POST /api/auth/logout` to sign out. `POST /api/life/first-tea/finish` records completion or skipping for the current save. The rainy preview can still open without a session or API calls.

## Developer notes

[Development progress and handoff notes (Chinese)](开发进度.md) · [Feature catalog (Chinese)](功能清单.md)

React 18 · TypeScript · Vite · Tailwind CSS · React Router<br>
Python 3.12 · FastAPI · Pydantic · SQLAlchemy 2 · Alembic · PostgreSQL

<details>
<summary><strong>Player guide</strong> · Care, daily rewards, minigames and story unlocks</summary>

### How to play

- Feed, pet, play, chat or rest. Mood, fullness, energy and bond range from 0 to 100. The first three drop each hour. Bond falls by one for every six hours without interaction. The game accounts for time away.
- Check in for 100 coins. Each extra consecutive day adds 10, up to a 50-coin bonus. Each 100 XP earns a level and unlocks more dialogue.
- In **Wardrobe**, tap a portrait to try its five poses for free. Your current outfit stays on. Christmas Reindeer costs 100 coins at level 1. The red Christmas Outfit has its own poses and costs 260 coins at level 3. [See all twelve outfits](docs/screenshots/wardrobe-twelve.jpg).
- Walk by tapping the floor or using the arrow keys or WASD. Tap Hu Tao for a reaction. In **Decorate**, drag or nudge furniture, flip it, reset it or put it away. Up to twelve pieces keep their positions across six themes.
- Buy food, gifts, ingredients and furniture in **Shop**. Choose a snack when feeding her or give a gift in the shop. Pick an outcome in each day’s event. The journal fills in missed dates when you return.
- Ghost Catch and Plum Blossom Pick last 30 seconds, with a one-hour cooldown for Ghost Catch. Daily limits are five rounds each for these two games and Plum Blossom Pairs, ten hands of Rock, Paper, Scissors, and three rounds each for Lantern Rhythm and Wisp Merge. Three quests arrive at midnight. Follow a task to its destination and claim 20–50 coins when you finish it.
- Reach 20, 50 and 80 bond to open the first three chapters. Each awards 50 coins and 5 XP on the first read. Reread unlocked chapters at any time.

### Life in the parlor · 3.0

**Days together** count once per game date. Take part in an activity or spend a minute in the foreground room. The eight milestones require both days and distinct activities. Care, chat, gifts, cooking, outings, stories and photos each count as one kind. The last milestone takes 30 days and four kinds. You can take days off. These milestones stay open even if the 0–100 bond meter falls.

| Where | What you can do |
| --- | --- |
| Room | The greeting follows the server time zone (Beijing by default). Morning starts at 06:00, afternoon at 12:00, evening at 18:00 and late night at 22:00. One weather draw lasts all day. Sunshine adds 2 mood and rain takes 2. Spring petals, summer fireflies, autumn leaves and winter snow follow the month. Each season adds one event to the three year-round events. Your first morning care interaction earns 5 extra XP. Late-night rest restores 45 energy. |
| Outings · `/outing` | Spend 10 energy on a walk to one of eight locations. Take three walks per day with 30 minutes between them. Each walk has a 30% encounter chance until the daily encounter is found. Read the postcard, journal entry and chat message afterwards. |
| Ghost companion · room corner | Tap your ghost to chat, rename it, or feed it. A biscuit costs 5 coins. A plum cake uses one from your bag. Three feeds per day each grant 2 bond and 10 ghost XP. The companion starts at 70 XP. Every 100 XP gives a level. From level 3, find it five times in 30 seconds for 30 coins and 20 character XP, once a day. |
| Plum garden · `/garden` | Plant a 20-coin seed in any of three beds. A plant matures in 12 hours, or as little as nine if watered each stage. Harvest three blossoms at full bloom or one after it wilts 24 hours after planting. |
| Kitchen · `/kitchen` | Make plum cake with two blossoms and one sugar, plum tea with one blossom and hot water, tanghulu with two hawthorns and one sugar, or a Snow Plum Puff with three blossoms, one sugar and one hawthorn. Sugar, water and hawthorn cost 5, 3 and 5 coins. All four recipes finish after ten seconds. Feed homemade treats from your bag to hear their special lines. |
| Work · `/work` | Take one shift a day. Welcoming guests takes 30 minutes for 40 coins and 3 bond. Books take 15 minutes for 25 coins and 10 XP. Patrol takes 45 minutes for 60 coins and consumes 10 energy at settlement. Leave and return to claim pay after the server deadline. |
| Album · `/album` | Use the camera in the room to take up to five photos a day. View, enlarge, delete and star up to three favorites. Open the room or album on the original browser to sync legacy images. Export the album as a self-contained bilingual HTML file. PostgreSQL stores its caption ID, date, outfit, weather, scene and favorite status. The first meeting and the dates you reached 50 and 80 bond each earn an anniversary greeting and 50 coins on their yearly return. |
| Main story · `/story` | Auto-play, pause, look back or fast-forward. Chapters 1–3 open at 20, 50 and 80 bond. Each offers two responses. These choices last only for this reading and leave rewards unchanged. |
| Endings · `/story` | At 100 bond, read *Plum Blossoms*. Finish chapter 4 and reach a seven-day check-in streak for *Our Promise*. Revisit choices to collect four branch endings. Reading all four opens the true ending and the 100-coin *Every Secret* medal on the endings wall. |
| *Fireflies on Wuwang Hill* · `/story` | Follow four illustrated acts and six paths. Look for a sign, a bell and a lampshade. Each clue links to local chat and suggests a choice for the true ending. Swipe, use arrows, or jump with Home and End. Reduced motion freezes the fireflies. |
| *A Lantern Rite Promise* · `/story` | Follow the last ferry through four illustrated acts. Collect three keepsakes and follow the hints to unlock Lantern Zero, 60 coins and the Quayside Lamplighter title. |
| *The 77th Letter* · `/story` | Start this fan-written side story anytime, or tap Hu Tao three times in the room for a shortcut. Each of the three episodes has two paths. Your latest answer in each shapes the epilogue. Find the three glints in the illustrations for a postscript. |
| Collection · `/collection` | Tap the meter above the room for 36 entries across outfits (12), food (7), ghost forms (5) and encounters (12). Discoveries reveal artwork and acquisition dates. |
| Quests and achievements | The daily draw still has three tasks. The 18-task pool includes planting, harvesting, cooking, feeding a homemade treat and completing a shift. The achievement wall has 28 coin-paying milestones, including the first outing, level-three ghost, ten harvested blossoms, five cooked treats, three consecutive workdays, ten photos, chapter five, any four outfits and 100 bond. |

</details>

<details>
<summary><strong>Configuration</strong> · Environment variables and a local PostgreSQL setup</summary>

### Environment variables

The defaults are ready to use. Copy `.env.example` to `.env` in the project root to customize the game time zone or the backend port.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_TIMEZONE` | `Asia/Shanghai` | Shared game calendar, greetings, midnight resets and displayed times. |
| `HUTAO_API_PORT` | `8000` | The host port exposed by Compose for the backend. |
| `HUTAO_DESKTOP_PORT` | `5173` | Loopback web port in the optional desktop profile. |
| `HUTAO_ARCHIVE_DIR` | `var/snapshots` | Private pre-restore files when running FastAPI directly. Local Compose uses `/data/snapshots`. |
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

[Interactive FastAPI docs](http://localhost:8000/docs) · [ReDoc](http://localhost:8000/redoc) · [Database health](http://localhost:8000/api/health)

Both documentation pages use the assets packaged in [fastapi-offline](https://pypi.org/project/fastapi-offline/1.7.7/). The browser can render them without external requests. In invite mode, the documentation and its assets require a session. The production proxy only forwards `/api` and its subpaths to FastAPI.

Use `Accept-Language: en` or `Accept-Language: zh` for localized responses and errors. English is the default. Existing chat messages keep their original language.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the backend's database connection. |
| GET | `/api/save/status` | Local archive version, limits, counts and snapshot availability. All five save routes require a loopback host, same-origin browser access and `X-Hutao-Archive: local`. |
| GET | `/api/save/export` | Download the current local save as a ZIP. |
| GET | `/api/save/snapshot` | Download the latest pre-restore ZIP if available. |
| POST | `/api/save/preview` | Send raw `application/zip` to check the archive and receive counts, a digest and a one-use confirmation. |
| POST | `/api/save/restore` | Send the same bytes with the confirmation in `X-Hutao-Confirm`. Back up the destination first and remap photo references. |
| POST | `/api/feedback` | Invite session required. Send `category` (`bug`, `idea` or `other`), `message` (1–1000 characters), `page` (game path), `version` and `request_id` (32 lowercase hex digits). Reuse the same ID on retry to receive the same `{id}`. Limit of five new reports per player in ten minutes. |
| GET | `/api/character` | Read stats, coins, outfit, background, and remaining cooldowns. |
| POST | `/api/character/feed` | Spend 10 coins to raise fullness and mood. |
| POST | `/api/character/pet` | Raise affection and mood. |
| POST | `/api/character/play` | Earn XP and coins, raise mood, and spend energy. |
| POST | `/api/character/rest` | Restore energy. |
| POST | `/api/character/signin` | Collect the daily check-in reward. |
| GET | `/api/chat/history` | Read 40 messages in order by default. Pass `limit` (1–80) and optionally `before_id` or `after_id` for an exclusive cursor. |
| GET | `/api/voice` | Server voice availability and synthesis allowance. |
| POST | `/api/voice/{message_id}` | With `consent` set to true, get private WAV audio for one of this save’s assistant replies. |
| GET | `/api/chat/engine` | Availability, daily limit and remaining attempts for this save. |
| POST | `/api/chat/send` | Send `message`, optional boolean `prefer_ai` (default false) and optional UUID `request_id`. Returns one turn with `engine` and `emotion`. |
| GET | `/api/outfits` | List outfits, prices, required levels, ownership, and backgrounds. |
| POST | `/api/outfits/unlock` | Buy an outfit by ID. For example, `{"outfit":"pajamas"}` buys the Shrine Maiden outfit. |
| POST | `/api/outfits/equip` | Save an `outfit`, a `background`, or both. |
| GET | `/api/diary/weekly` | Last seven game dates, totals, bilingual picks and optional photo reference. |
| GET | `/api/diary` | Read journal entries with recorded daily `activities`, newest first. |
| GET | `/api/achievements` | List achievement descriptions, rewards, and unlock dates. |
| POST | `/api/events/trigger` | Create or retrieve today's event and choices. |
| POST | `/api/events/choose` | Send a `choice` ID and apply its result. |
| GET | `/api/games/today` | Read turns left and remaining cooldowns. |
| POST | `/api/games/start` | Start or resume a timed game with `game_type` set to `ghost`, `blossom` or `memory`. For untimed `merge`, send a UUID `request_id`. For `rhythm` also send a UUID `request_id` and `difficulty` (`calm` or `flurry`). |
| POST | `/api/games/rhythm/tap` | Submit `round_id`, zero-based `index` and `lane` and integer `offset_ms` since the start. Each note accepts one judgement. |
| POST | `/api/games/merge` | Send `round_id`, current `revision` and `direction` (left, right, up or down). No client scores. |
| POST | `/api/games/play` | For `merge` send type, round ID and final `revision`. Settle memory or rhythm by type and round ID. Settle a catch round with its `round_id` and `hits`, or play `rps` with a `move` and a required UUID `request_id`. Reuse it for retries. |
| GET | `/api/quests/today` | Read today's three quests, progress, and reward status. |
| POST | `/api/quests/claim` | Claim a completed quest by `code`, optionally including its `date`. |
| GET | `/api/story` | List chapter metadata and unlocked dialogue. |
| GET / POST | `/api/story/books/fireflies` | Read progress, then send `revision`, `chapter` and `action`. For 10–12 use `a`, `b` or `secret`. Finish 13 with `finish`. Up to 48 changes of path per day. |
| GET / POST | `/api/story/books/lanterns` | Same bookmark fields for acts 14–17. Up to 48 route changes a day for this book. The first true ending returns the updated `character` and unlocks Lantern Zero for 60 coins. |
| GET | `/api/story/letters` | Read unlocked episodes, paths visited, latest choices, hidden finds and epilogue progress. |
| POST | `/api/story/letters` | Send `chapter` 6–8 with `action` set to `a`, `b` or `secret`. Use chapter 9 with `finish` to mark the epilogue read. A new award includes the updated `character`. |
| POST | `/api/story/finish` | Collect the first-time reward by `chapter` number. |
| GET | `/api/shop` | List products, effects, and quantities in your bag. |
| POST | `/api/curios` | Send `action` (buy, display, secondary, carry or polish), `code` (null to clear), the current `character.curios.revision` and a UUID `request_id`. One purchase per item, 100 edits and one shared polish per game day. |
| POST | `/api/shop/buy` | Send `code` and a UUID `request_id` to buy one product. |
| POST | `/api/shop/use` | Feed a purchased snack or give a gift with `code` and a UUID `request_id`. |
| POST | `/api/room/presets` | Send `save`, `rename` or `apply` in `action`, `slot` (1–3) and `revision` (0 if empty). Include `name` up to 16 characters except on apply. |
| POST | `/api/outfits/adorn` | Buy or equip one accessory or aura. Send `action`, `slot`, `code`, and the character’s `style.revision` as `revision`. Buying requires a fresh `request_id` UUID. Use a null code to remove the equipped item. |
| POST | `/api/outfits/wear` | Wear a complete preview atomically. Send `outfit`, `background`, nullable `accessory`, `aura` and `carry`, plus `revision` and `rack_revision` from `style` and `curios`. A stale version returns 409. |
| POST | `/api/outfits/plans` | Save, rename or apply slots 1–6 with `action`, `slot`, and slot `revision` (0 for empty). Save and rename need a `name` of 1–16 characters. Save accepts an optional five-field `selection` and otherwise records what is worn. |
| GET | `/api/room/layout` | Read owned furniture and saved positions. On first use, grant any missing starter pieces and place them where space allows. |
| POST | `/api/room/layout` | Place or store owned furniture with `code` and `placed`. Optionally send `x` and `y` together as integer percentages, or set `flipped`. GET reports the allowed bounds for each item. |
| GET, POST | `/api/preferences` | Read or save the default language for the shared save. POST accepts `{"language":"en"}` or `{"language":"zh"}`. |
| POST | `/api/calendar/season` | Acknowledge a season card. `GET /api/character` includes the current atmosphere, anniversary notices and collection total. |
| POST | `/api/calendar/forecast`, `/api/calendar/fortune`, `/api/calendar/ornament`, `/api/calendar/gift` | Send today’s `day` in game time. For an ornament, also send `ornament` with a season name or an empty string to store it. |
| GET | `/api/outing/today` | Read today’s walks, cooldown and remaining turns. |
| POST | `/api/outing/go` | Take a walk. |
| GET | `/api/ghost/status` | Read the ghost, daily feedings and active hide-and-seek round. The `has_custom_name` flag distinguishes the player’s chosen name from the translated default. |
| POST | `/api/ghost/feed`, `/api/ghost/rename`, `/api/ghost/play` | Supply a UUID `request_id` and optional `food` when feeding. Rename, start a round or submit the current target. |
| GET | `/api/garden/status` | Read beds, materials, recipes, kitchen timer and the flower bench (`florist`). |
| POST | `/api/garden/plant`, `/api/garden/harvest`, `/api/kitchen/cook` | Select bed 1–3 or start a recipe. Harvest requires both `plot` and the current `plant_id`. |
| POST | `/api/garden/bouquet` | Send `revision` from `florist` and `action`. Use `tie` with `pair` (red_snow, red_ink or snow_ink), `place` with `table` (tea_table or wooden_table), `store` or `gift`. |
| POST | `/api/room/wall` | Send `revision`, `rail` (sides or beam), `left` and `right` (owned photo IDs or null). Read `wall` from album list or room layout. Refresh on a stale revision (409). |
| GET | `/api/work/today` | Read the current shift. |
| POST | `/api/work/start`, `/api/work/claim` | Start a shift or collect pay using its `id`. |
| GET | `/api/photos/list` | List photo metadata. |
| POST | `/api/photos/save`, `/api/photos/favorite` | Create a card with a unique UUID `token`, or set its `favorite` flag by `id`. |
| PUT | `/api/photos/capture/{token}` | Save a card and its WebP together. Reuse the same UUID on retry. |
| GET / PUT | `/api/photos/{id}/image` | Read an original or attach a WebP to a card that has no image. |
| DELETE | `/api/photos/{id}` | Delete a card. A deleted photo still counts toward the daily limit and lifetime achievement. |
| POST | `/api/story/read` | Submit chapter 4 or 5 with branch `a` or `b`. |
| GET | `/api/story/endings` | Read the endings wall. |
| GET | `/api/collection/status`, `/api/achievements/list` | Read the collection and all 28 achievements. |
| GET | `/api/life/status` | Read nickname, switches, days together, activity categories, stage and memories. |
| GET | `/api/life/memories` | Read localized entries with counts and first and latest dates. |
| PUT | `/api/life/preferences` | Set any of `nickname` (up to 16 characters, empty to clear), `autonomy` and `greetings` (booleans). |
| POST | `/api/life/visit` | Send a UUID `visit_id` and `phase` of `enter`, `stay` or `leave`. Reuse that ID for the visit. Only a new arrival can return a greeting. |
| POST | `/api/life/respond` | Send the active welcome’s `visit_id` and `choice` of `home` or `busy`. Only the first answer is recorded. |

Chat can answer specific questions from saved memories. Its everyday library has 411 paired lines in 55 categories, selected using the message, Hu Tao’s stats and her recent replies. Ambiguous messages follow the interface language. After a 300–800 ms pause for local chat, the response returns `text`, `sent_id` (your line), `id` (the reply), `cue`, `created_at` and `character` together as JSON.

Nine new illustrations set the scene for the main story and *The 77th Letter*. Six Liyue topics add 18 replies per language. Try asking about Whiskers and Mittens or the plum blossoms on Hu Tao’s hat. The fan story draws on [Hu Tao’s character stories](https://wiki.biligame.com/ys/Hutao) and the [Papilio Charontis Chapter](https://wiki.biligame.com/ys/引蝶之章).

</details>

<details>
<summary><strong>Development</strong> · Artwork, dialogue files and tests</summary>

The 3.1 cottage and wardrobe previews use WebP backgrounds in [frontend/public/art/cottage](frontend/public/art/cottage). Mini-games still use [frontend/public/art/rooms](frontend/public/art/rooms). Character art is in [frontend/public/assets/hutao](frontend/public/assets/hutao). Story pages use full illustrations, wardrobe cards use single portraits, and the original collages appear on the art wall. If you change the composition of a default interactive pose, update its silhouette in [frontend/src/art](frontend/src/art).

The shared [everyday dialogue library](backend/app/data/hutao_lines_2.json) contains 276 lines per language, along with interface text, choices and captions. [Homecomings and room activities](frontend/src/lifeLines.ts) add 246 bilingual lines in 41 groups. Run these checks from the project root with Node.js 22.6+ and the Python 3.12 environment active.

```sh
npm --prefix frontend run build
npm --prefix frontend test
cd backend
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```

For the optional migration test set `TEST_UPGRADE_URL` to a dedicated PostgreSQL test database before running the backend suite. It creates and rolls back a temporary schema.

**Browser regression suite.** Run `npm ci` and `npm run build` in `frontend`. Create an empty database named `petals_e2e` on an isolated PostgreSQL instance. Set `TEST_E2E_URL` to its `postgresql+psycopg` URL with a loopback IP. Set `E2E_CHROME` to an installed Chrome or Chromium executable if needed. From `backend` run `python tests/browser_check.py` with the backend dependencies installed. The suite starts two loopback servers, uses a disposable schema and album, and removes them on exit. Screenshots are off by default. To review them, set `E2E_SCREENSHOTS=1` and clean up `.venv/tmp/check-*.png` afterwards. The default run also opens both local API references while signed in, plays all three room invitations and finishes full songs using the keyboard and emulated touch.

**Portable archive check.** Use `E2E_SCENARIOS=archive` with the disposable browser database and run `python tests/browser_check.py`. This local-only journey downloads, cancels, restores, checks the original bytes and reopens the safety copy in both languages on desktop and mobile. Unset the variable before the full invite run.

**Player journeys.** With the same disposable database, set `E2E_SCENARIOS=all` and run `python tests/browser_check.py` again. You can also select `arrival`, `collector` or `mobile`. Leave the variable unset for the full 14-page suite. [Save fixtures](backend/tests/player_profiles.py) and [browser actions](frontend/tests/players.mjs) cover ten independent saves. Beginners start from scratch. Collectors start one outfit and two achievements short, with 200 chat entries. The two mobile runs emulate touch and a 370 ms delay in Chrome, discard selected responses after the server commits, go offline and reconnect. Each player signs out, returns and checks the saved state. These are simulations, with no physical handset or external service required.

**Coverage.** Use Node.js 24 and the development requirements above. Start again in the repository root with the virtual environment in `.venv`. Point `DATABASE_URL` and `TEST_UPGRADE_URL` at disposable local PostgreSQL databases for the concurrency and migration tests. Never point the tests at a live save. Node measures the TypeScript modules loaded by the unit tests. To measure page code too, run the [browser suite](backend/tests/browser_check.py) with `E2E_COVERAGE=1`. It builds a temporary preview with hidden source maps and reports the TS/TSX lines reached in Chromium separately. An original line counts once if any mapped segment ran.

```sh
npm --prefix frontend run coverage
cd backend
python -W error -m coverage run --branch --source=app --data-file=../.venv/petals.coverage -m unittest discover -s tests
python -m coverage report --data-file=../.venv/petals.coverage --precision=2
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

### 5.9.0 · 自由混搭与穿搭方案

在[衣柜的妆奁](http://localhost:5173/wardrobe#looks)或[商店的配饰页](http://localhost:5173/shop#accessories)任选一件配饰和一种光效，试穿十二套原版衣装并切换五种姿势。收集四套衣装获鎏金小皇冠，累计拍摄十张获金色星月光晕，另十件共 420 金币。衣装、配饰、光效、随行奇物和背景可一起存入六个命名槽位。保存不改变当前穿着，应用时五项一起切换。改变随行奇物会占用当天一次奇物操作。

小屋画面下方的「换景」可直达六张背景卡。旁边的快门会拍下当时的穿搭、光效和小屋布置。详见[第四阶段验收报告](开发进度.md#v560---v590-大素材扩容验收报告)。

5.9.0 导出 `petals-local-2`，兼容 5.5.0 至 5.8.0 的 `petals-local-1`。额外服装可按[本地服装包开发指南](docs/outfit-packs.md)加入试搭区，仅供预览。

### 5.8.0 · 六间全景小屋

到[换装页](http://localhost:5173/wardrobe#backgrounds)免费切换望舒竹月阁、海灯港湾阁楼和雪夜暖阁茶寮。穿上海风来信去港口，或换上圣诞小鹿守着壁炉。新增六段四句小剧场，共 30 段。窗外天色、灯光、家具与陈列都会被拍进相册。Vite 在本地生成画稿，可恢复 5.5.0 至 5.8.0 的单机存档包。

### 5.7.0 · 藏兵珍玩阁与拂尘拭光

在[奇物图鉴](http://localhost:5173/collection#curios)挑选十四件藏品，两个展架各放一件，还可独立选择一件随行。每天选一件展品养护，心情 +3、经验 +4。装修方案会保存双展位，单机包包含养护记录，可导入 5.5.0 至 5.7.0 的存档。

### 5.6.0 · 三套装修方案

打开[装修](http://localhost:5173/#decorate)，从 16 件家具里摆出最多 12 件，连同朝向、挂画、展架存入三个可命名的槽位。鱼缸与蒲团可观鱼，书画案配书架或木桌可题诗。开启音效可听八音盒和风铃。电脑和手机拍照长边统一为 1440 像素。支持导入 5.5.0 原版 ZIP，升级前请另存一份。

### 5.5.0 · 把小屋带到新电脑

**Windows 用户**打开 Docker Desktop，选用 Linux 容器。双击 [Start-Companion.cmd](Start-Companion.cmd) 即可启动[桌面小窗](http://127.0.0.1:5173/#mini)。首次构建需联网下载镜像和依赖，单机游玩无需服务商账号，也不用在宿主机安装 Node.js 或 PostgreSQL。可选参数见[本地启动](#本地启动)。

1. 在旧电脑打开[成长日记 → 单机存档](http://127.0.0.1:5173/diary#save)。曾换过浏览器或访问地址的玩家，先用原浏览器和原地址打开相册，同步只存在浏览器里的照片。缺图的照片卡会保留记录，换机前请核对原图数。
2. 点「下载完整存档包」，把 ZIP 另存到安全的设备上。聊天和照片都没有加密，请勿公开分享。请保持原包完整，摘要能发现文件损坏，无法鉴别文件来源。
3. 新电脑安装 **5.9.0**，关闭其他游戏窗口，选择存档包。核对时间、等级、条数和 SHA-256，十分钟内勾选确认后替换本机进度。重新选包会使上次确认失效。要撤销恢复，请下载最近一次恢复前快照，再按相同步骤导入。

存档包含 37 张游戏表，覆盖养成、日记、共同回忆、聊天、剧情分支、家具、装修方案、奇物、穿搭方案、配饰、光效、背景、小游戏、消费回执、相册星标、左右相框和可用 WebP 原图。账号与会话、反馈、公共祈愿、服务额度、密钥、语音缓存、尚未提交的点击和浏览器偏好均留在原处。恢复后本标签页需要重新开启 AI 或语音。好友模式请用[服务器备份与恢复流程](deploy/README.md)。

仅限回环地址上的单机模式。当前格式为 `petals-local-2`，迁移版本 `0024`。每包最多 146 MiB，进度数据最多 16 MiB、10 万行，相册最多 4,096 张、合计 128 MiB，单张静态图最多 1 MiB、单边最多 2048 像素。ZIP 使用存储模式，每份数据都有 SHA-256 摘要。导入时检查文件名、尺寸、数据类型和引用，并解码原图。单机 `snapshots` 卷保留最近三份恢复前快照，建议再留一份异机副本。

### 5.4.0 · 三间小屋，八处风景

在[散步页](http://localhost:5173/outing)点开任一风景就能预览，不耗精力和次数。新增望舒客栈露台、轻策庄梯田、孤云阁海崖和渌华池夜月，分别能遇见风铃、白鹭、拾贝人和月下白莲。图鉴扩到 36 项，已有邮票和门槛不变，到过任意四地仍可获得「四方邮戳」。

赛博夜景有轻轨、窗上雨痕和霓虹倒影，往生堂有竹影、炉烟和落梅，温室有随时间转向的光束、浮尘与蝴蝶。相机能拍下这些光影。减弱动态和后台标签页会停止动画。5.4.0 同步修饰了当时的道具、26 枚勋章、12 枚邮票和七件奇物。

### 5.3.0 · 听她接话

在[聊天](http://localhost:5173/chat)标题旁或[我们的回忆](http://localhost:5173/diary#memories)的设置里选择语音。默认关闭。轻音拟声用 Web Audio 在本机合成起伏的铃音。服务端语音须为当前标签页的存档主动开启，缓存未命中时会把新回复正文发给配置的语音服务，服务商可能向运营者收费。点停止可打断，静音、离开聊天或隐藏页面会清空队列。播报时雨雪声变轻，服务不可用时由拟声接替。

**服务端可选配置**　仅在后端私有环境设置完整的可信 HTTPS 合成地址 `TTS_ENDPOINT`、`TTS_API_KEY` 和音色 `TTS_VOICE`，再重启后端或重建容器。本机适配器可用 HTTP 回环地址。接口须支持 Bearer 认证的 POST，接收 `model`（`TTS_MODEL` 默认为 `tts-1`）、`voice`、`input` 及固定为 `wav` 的 `response_format`。返回完整 PCM WAV，16 位，单或双声道，8–48 kHz，0.05–40 秒，最大 2 MiB。不要将密钥放进地址。

独立私有卷 `voice` 对应 `HUTAO_TTS_CACHE_DIR=/data/voice`。直接运行后端时默认使用 `~/.petals/tts`。请用专用目录并保护缓存中的私人对话。相同语言、音色与正文摘要复用缓存，替换模型时请换音色标识。`TTS_CACHE_MB` 默认 64 MiB，范围 2–512，先清理最旧的音频。`TTS_DAILY_LIMIT` 按玩家和游戏日统计合成尝试，默认好友 30 次、单机 120 次，最高 1,000 次，设为 0 关闭。两次新合成至少间隔 2 秒，含缓存命中每分钟最多请求 30 次。

### 5.2.0 · 有共同回忆的双引擎聊天

在[聊天](http://localhost:5173/chat)页点「仅用本地」，就能查看可用方式。默认不需要密钥。选择「优先 AI」后，服务端会将这次消息、最近至多 8 条聊天（含本地对话）、昵称、最近至多 3 篇日记节选和本档经历摘要发送给配置的 DeepSeek 兼容服务。请勿输入隐私信息。选择只对本标签页的这份存档生效。回复会带动头像变换动作，超时、输出异常或次数用完时由本地词库接话。

**服务端可选配置**　只在后端进程的私有环境中设置 `DEEPSEEK_API_KEY`，不要写进前端、版本库、命令行或截图。重启后端或重建后端容器即可。默认 `DEEPSEEK_BASE_URL` 为 `https://api.deepseek.com`，程序会追加 `/chat/completions`，`DEEPSEEK_MODEL` 默认为 `deepseek-flash`。请只指定可信 HTTPS 服务，参见 [DeepSeek JSON 输出](https://api-docs.deepseek.com/guides/json_mode/)。模型可能说错，游戏进度由本地规则决定。

`DEEPSEEK_DAILY_LIMIT` 按游戏日、按玩家计数，好友默认 30 次，单机默认 120 次，最大 1,000 次，设为 0 关闭。尝试调用即扣一次，失败也计数。服务商可能向运营者收费。请求上限 8 秒，不重试。系统提示和上下文合计最多 6,144 个 UTF-8 字节，输出最多 300 个 token。检索直接使用游戏数据库。

### 5.1.0 · 往生堂奇物武器架

从[商店](http://localhost:5173/shop#curios)或[图鉴](http://localhost:5173/collection#curios)挑选十四件奇物。展架两件，随行一件，六间小屋共用。入夜触碰护摩之杖会唤起红蝶。任意七件奖励 35 金币和称谓，原有纪念印进度不变。

### v5.0.0 完整特刊与验收总结

**让一张照片住进下一张。** 去[梅花园](http://localhost:5173/garden)看看。收到了稀有梅花，就用另一种颜色配一束，摆到茶几上。等窗外染上晚霞，拍张照片，再从[相册](http://localhost:5173/album)把它挂上墙。明天早晨按下快门，画框里还留着昨晚的天色。

**给自己留一个晚上。** 在[书架](http://localhost:5173/story)翻开《无妄坡的萤火》或《海灯节的约定》，选一首节拍灯笼，或接着上回的棋盘合成阿飘。想安静自习就把[角落小屋](http://localhost:5173/#mini)调成烛光夜读。最后从[陪伴周报](http://localhost:5173/diary#weekly)保存一张双语卡片，记下最近七个游戏日。

**本轮验收。** 后端 238 项、前端 139 项测试通过，两份旧档分别从 `0008` 和 `0013` 升至 `0018`。Chrome 按桌面和手机尺寸走完中英文全部 14 页。隔离的 HTTPS 演练联合恢复了数据库和相册，原图字节、挂位、金币余额和棋盘 16 格均与备份前一致。断网时只显示双语提示，存档留在服务器。

[本地启动](#本地启动) · [玩法和奖励](功能清单.md#v500-完整特刊与验收总结) · [测试范围与限制](开发进度.md#v500-完整特刊与验收总结)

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

## 3.1 · 屋檐下的日常

![小胡桃和阿飘一起看书 · 3.1 实机画面](docs/screenshots/cottage-reading-zh.png)

镜头拉远，整间屋子都看得见。小胡桃取了书，找张椅子坐下。茶还热着，她已经走到窗边去看雨了。阿飘也跟过去，屋里的 30 段小剧场会随天气、时段、家具、自习、挂画、花束、阿飘 5 级和服装上演。

[回到房间](http://localhost:5173/)，摆好茶几。迎接结束后等半分钟到一分钟，就有机会遇上第一场小剧场。随时可以接管角色，闲下来十秒钟，她又会自己找点事做。

- 十二套衣服各有六帧透明走路动作，以及坐下、躺下、喝茶三个新姿势。点一下地面，她会绕过挡路的家具走过去。
- 梅纹小床、软垫椅和圆茶几随存档免费赠送，有空位就自动摆好。在「装饰」里可以移动或收回，六个场景共用同一份布局，最多摆十二件。
- 主线和三部外传默认自动播放，可选 1×、1.5× 或 2×，遇到分支等你选。读完自动保存或领取首次奖励，再续播同系列已解锁的下一章。

## 3.0 · 她也有自己的生活

窗外的雨敲着木格窗。地毯上，小胡桃抱着阿飘打了个盹。听见你的脚步声，她揉揉眼睛，跑过来告诉你，桌上还留着一块梅花糕。

至于缺的那一小口嘛……她说是阿飘咬的。

![夜里十一点，窗边留着一盏灯。小胡桃穿着月兔睡衣，抱着阿飘在地毯上打盹。](docs/screenshots/home-in-the-rain-zh.jpg)

启动游戏后，可以直接看[《雨夜归人》](http://localhost:5173/#rainy-night)。你可以接她的话、跳到下一幕，或从头再看一次。预览不会改动存档。回到自己的房间，迎接你的那几句话，就要看天色、离开了多久，还有你们一起做过什么了。

- **留一点空闲给她。** 书架旁能翻书，木桌边能写字。雨下起来，她也会走到窗前。点房间下方的「生活动作」，就能试试[十二套衣服各自的六个新姿势](docs/screenshots/life-poses.jpg)。想带她走走，点一下地面就好。
- **过一阵再回家。** 初见之后，离开满半小时才会再次迎接。深夜下雨时，离开满三小时再回来，能看到一段更长的演出。摆好木桌，曾经做过或喂过梅花糕，才有那句关于糕点的小秘密。
- **翻开[我们的回忆](http://localhost:5173/diary#memories)。** 找找送给她的第一件礼物，读一读八段羁绊故事，或留个喜欢的昵称。自主生活和回家迎接都能单独关闭。也可以在聊天里问她「上次散步去了哪里？」

## 本地启动

**Windows 桌面伴侣**　[启动脚本](scripts/Start-Companion.ps1)检查本机 Docker 引擎和 Compose，启动 PostgreSQL 16，等待后端执行 `alembic upgrade head`，再检查数据库、迁移版本与单机模式。沿用默认 `hutao` 项目和原 Compose 存档。升级前请备份存档。若以前自定义过项目名，请先备份，再在原项目升级到 5.9.0 并导出 ZIP，之后再切换。5173 已被 Vite 占用时，可先停止 Vite。

```powershell
.\Start-Companion.cmd -CheckOnly
.\Start-Companion.cmd -Full
.\Start-Companion.cmd -Offline -NoOpen
.\Start-Companion.cmd -Port 5174 -ApiPort 8001
docker compose --profile desktop down
```

以上命令按需单独执行，前四行分别用于仅检查、打开完整房间、使用已有镜像离线启动且不弹窗，以及另选本机网页和接口端口。有 Edge 或 Chrome 时会打开独立应用窗口，否则使用普通浏览器标签页。关闭小窗后容器仍在运行，最后一行可停止默认项目并保留数据卷。其他系统可在单机模式下运行 `docker compose --profile desktop up -d --build --wait`。

桌面伴侣不会占用宿主机 PostgreSQL 的 5432 端口。如需独立试玩，可运行 `.\Start-Companion.cmd -ProjectName hutao-local-demo -Port 5174 -ApiPort 8001`。停止试玩用 `docker compose -p hutao-local-demo --profile desktop down`。不同项目使用独立数据卷，重新进入请用相同项目名。更新源码后先去掉 `-Offline` 启动一次，重新构建镜像。

**私有配置**　不配置服务商即可使用本地聊天和轻音拟声。按需在服务端环境或仓库根目录已忽略的 `.env` 中私下设置 `DEEPSEEK_API_KEY`，语音则同时设置 `TTS_ENDPOINT`、`TTS_API_KEY` 和 `TTS_VOICE`，然后重新启动。只选可信服务，启用后可能产生费用并传输内容。密钥请勿放进前端、示例文件、命令行历史或截图。用 `docker compose config --quiet` 校验配置。上方聊天和语音小节列出授权方式、额度和协议。

**开发环境启动**　准备好 **Docker Compose v2** 和 **Node.js 22 或更高版本**，在项目根目录运行下面的命令。

```sh
docker compose up --build -d
cd frontend
npm ci
npm run dev
```

打开[养成房间](http://localhost:5173/)。手机连上同一局域网后，访问 Vite 输出的 **Network** 地址。小屏上点右上角「菜单」可切换页面、签到、切换 **EN / 中文**，好友模式下还能退出存档。访问码页主动选择的语言会应用到接下来成功打开的存档。直接登录时沿用该档的语言偏好。聊天使用本地预设台词，开箱就能聊。

后端启动时会自动迁移数据库。默认本地模式下，连到同一后端的设备共用 `hutao_data` 数据卷中的存档。请一并保留独立的 `photos` 原图卷。退出时，在前端终端按 `Ctrl+C`，回到项目根目录运行 `docker compose down`。

**一起喝杯茶 · 3.2.1**　新档第一次进屋时，点圆茶几或「坐下喝茶」开始。可以暂停或逐句阅读，三处选择都会等你回应，前面的回答会影响结尾。完成或跳过后可点「重看喝茶」。存档只记录是否完成首访。

**旧存档升级。** 先把 PostgreSQL 和对应的相册原图一起备份。沿用原来的 Compose 项目和两个数据卷，再运行上面的启动命令。请勿执行 `docker compose down -v`，它会删除数据卷。迁移至 `0024` 会保留既有进度，新增挂画、花艺、邀约、外传书签、消费回执、2048 棋盘、奇物架、每档聊天与语音额度、三套装修、第二展位、养护记录、配饰光效和六套穿搭。旧档可用「重看喝茶」。首次使用 `0005` 后，游戏会根据既有记录补记相伴日和回忆。仅有自动补写日记的日期不计入相伴日。

### 4.9.0 · 任务引导和断线核对

在[每日任务](http://localhost:5173/quests)选「去完成」，可直达签到、背景或对应小游戏。跳转不会代你操作。如果购买后断线，重连再核对背包。买到了的物品仍会留在存档里。

### 4.8.0 · 限时局恢复

重返限时局时，只恢复与当前局号匹配的有效目标。没有计时和冷却时，小游戏会停掉定时刷新。[前端对局](frontend/src/useArcade.ts)和[后端结算](backend/app/arcade_results.py)分别管理操作和奖励。

### 4.7.0 · 隐藏勋章与快捷指令

- 按 **Ctrl+K** 或 **⌘K**，也可在菜单点「快捷指令」。中英文都能搜索，方向键选择，回车执行，Esc 关闭。可选点心、换装、选节拍、开始或继续自习、打开约定笺、拍照、切换灯色。取景后按快门才消耗拍照次数。
- [成就墙](http://localhost:5173/diary#achievements)有 28 枚勋章与配套称谓。`GET /api/achievements` 用 `secret` 标记其中 12 枚。解锁前只给线索和称谓编号。旧存档根据已有记录一次性补发符合条件的奖励。
- 16 件家具按 4 个时段和 3 种心情接话，共有 192 对双语台词。

### 4.6.0 · 幽幽合成、陪伴周报和桌面入口

- 在[小游戏](http://localhost:5173/games)里滑动、按方向键或点箭头，在 4×4 棋盘合并相同数字。合到 64 遇见阿飘，2048 点灯。随时保存离开，有效移动后可结算，每天 3 局。按最大合成奖励，最高 64 金币与 8 经验。
- [陪伴周报](http://localhost:5173/diary#weekly)汇总今天和此前六个游戏日的相伴天数、发言、已结算游戏、新成就和保留的照片。常喂食物和常换服装同次数时选最近一次。可用最近的收藏原图或插画，在本机导出 1080×1440 双语 PNG。
- 生产构建通过 HTTPS 或 localhost 打开，支持安装的浏览器可从菜单添加到桌面。仅缓存静态双语离线提示、样式和梅花图标，查看存档及操作仍需连接服务器。

### 4.5.0 · 海灯节的约定

从[剧情书架](http://localhost:5173/story)第一本书赴约。三件信物都可以带去[聊天](http://localhost:5173/chat)。试着问「旅途见闻」，再用「后来呢？」或 “And then?” 接着听，途中可以换语言。翻阅聊天时一次可往前或往后读 40 条。在底部看新消息时，缩放窗口会跟随最后一条回复。翻阅旧消息时会保留阅读位置。

### 4.4.0 · 烛光夜读与角落小屋

点顶栏灯笼或进入[回忆里的陪伴设置](http://localhost:5173/diary#memories)，选择「日间暖纸」「烛光夜读」或「跟随小屋」。自动模式按存档时区每晚六点亮灯，次日清晨六点熄灯。同一浏览器里的小屋窗口会同步灯色。

点顶栏小窗图标进入[迷你模式](http://localhost:5173/#mini)。自习途中也能切换，计时继续。宽屏下可在角落小屋点「另开小窗」，请求打开 390 × 570 的浏览器窗口。实际位置和弹窗权限由浏览器决定。

### 4.3.0 · 消费回执与重试

购买、使用道具和喂阿飘共用每位玩家每分钟 60 次成功操作的上限。每次主动操作生成新 UUID。回包丢失时，原编号和原内容重试可取回最新状态，不会再次扣款。编号与操作冲突返回 409。网页在连接中断时自动重试一次。升级时请同步更新前后端。

### 4.2.0 · 无妄坡的萤火

在[书架](http://localhost:5173/story)选「萤火」，从松径走到芦苇渡口。用方向键或左右滑动翻页，找到画中三件信物就能向小胡桃问线索。重读时可改选，已发现的真结局会保留。

### 4.1.0 · 节拍灯笼与原地邀约

- **檐下接花瓣 · 节拍灯笼**有闲庭（96 BPM，32 音，23 秒）和飞花（120 BPM，48 音，19 秒）。按 D F J K 或点灯笼，完美和不错各得 100 和 60 分。每次命中得 1 金币，每 4 个完美得 1 经验，全连另奖 5 金币。两档共用每日 3 局。两分钟内重进接续原曲，计时不停。
- 开启自主生活后，偶尔会有猜拳、对诗或赏梅的小气泡。点开可在屋里玩一回，关掉卡片就回到日常演出。邀约只在本机进行，不扣次数也不发奖励。

### 4.0.0 · 小屋相框、窗外天色与花艺台

从相册选最多两张照片，挂到窗两侧或横梁下。相框和展架会与灯笼、铜风铃错开，点击可放大或摘下。每天最多换挂 24 次，单独摘下不限次。六间小屋拍照都会收进花束、挂画与窗外当时的天色。

在 1、2、3 个生长阶段浇水，盛开采收多得一朵稀有花的概率为 20%、45%、80%，每天最多 3 朵，其中雪白梅占 75%、金边墨梅占 25%。两种花色各用一朵扎成花束，一次保留一束。可摆在已放好的木桌或茶几上，每天可送一束给小胡桃，心情 +5、亲密度 +3。花艺台记录各配色首次赠送的日期。

### 3.9.0 · 日记与勋章

在[成长日记](http://localhost:5173/diary)组合月份、关键词与活动筛选日记和共同经历。点已获得的徽章可以读到小记和获得日期。回忆按存档时区归日。筛选在浏览器里完成，关键词不会上传。

### 3.8.0 · 图鉴纪念印、称谓与家具小剧场

- 打开[图鉴](http://localhost:5173/collection)看纪念印和贺词。每类三档分别可领 10、20、40 金币。`GET /api/collection/status` 包含 `milestones`，用其中的分组 `group` 和数字门槛 `target` 调用 `POST /api/collection/claim`，已领过的奖励不会重复发放。
- 到[成就墙](http://localhost:5173/diary#achievements)佩戴已解锁称谓。`GET /api/titles` 返回名称、当前选择和版本。`POST /api/titles` 传最新 `revision` 和已解锁的 `code`，摘下时传 null。房间首屏数据会带上当前称谓的双语名称。
- 摆好圆茶几和梅花盆栽，或小书架和木桌，就能在房间点播家具小剧场，也可以等她午后喝茶或夜里读书。键盘可跳过导航，按 Esc 可关闭成就弹窗。

### 3.7.0 · 梅花诗笺与好友寄语

从[我们的回忆](http://localhost:5173/diary#memories)选一段已解锁的故事，配上打油诗和照片，导出双语 PNG。阿飘 4 级学会提灯，5 级学会衔花瓣。好友模式下，`GET /api/blessings` 返回匿名双语祝福及可选片段。`POST /api/blessings` 传 32 位小写十六进制 `request_id` 和列表里的 `motif`、`wish`。只允许使用预设短句组合。

### 3.6.0 · 下次见、随身诗集与节令簿

在房间立约，离开至少 30 分钟再回来赴约。聊天页可对诗、猜灯谜和翻阅双语诗集。点天气预知明天，点季节换摆件、领礼物。18 点至次日 6 点前可点已挂好的红灯笼抽签。断网时请留在本页，恢复后核对进度，再手动重试上次装修。

- `POST /api/life/promise` 传约定 `kind`（cake、rain、walk 或 poem）和 UUID 格式的 `request_id`。
- `GET /api/poetry` 读诗集和当前题目。`POST /api/poetry/answer` 传 `kind`（verse 或 riddle）、`turn` 和从 0 起算的 `choice`。
- 天气预报、抽签、节令摆件和礼物均传游戏当天的 `day`（YYYY-MM-DD）。各自路径见接口表。

### 3.5.0 · 自习、翻牌与种花

从房间「一起自习」开始 25 分钟专注。可暂停、继续、提前结束，重新打开可接回计时。每天前 3 次自然完成各加 3 心情和 5 经验。聊天可问天气、穿搭、上次吃的点心和羁绊阶段。

- `POST /api/focus/start` 开始或接回计时。向 `POST /api/focus/control` 发送 `token`、`revision` 和 `action`（`pause`、`resume`、`stop` 或 `finish`）。
- 翻翻乐用 `memory` 开局，向 `POST /api/games/flip` 发送 `round_id` 和从 0 开始的 `turn`、`index`，按游戏类型和局号结算。每日 5 局，每局 90 秒、至多翻 120 次，6 对牌每对 4 金币和 1 经验。抓幽灵和摘梅花从连续第 3 次命中起金币翻倍。猜拳挑战三局两胜，平局重比也计次数。
- `POST /api/garden/water` 传入花园状态的 `plot`、`plant_id`、`step`，每阶最多省 1 小时，仍在播种后 24 小时枯萎。幽幽雪梅酥需要 3 朵梅花、1 份糖、1 份山楂。每喂一份听一段小雪人的故事，三段循环，期间换别的点心也能接着听。开灶须把 `last_recipe_id` 作为 `after_id` 传入，防止重复下单。

### 3.4.0 · 小屋声景

从顶栏或陪伴设置开启「声音」并调节音量，手机先打开「菜单」。默认关闭，偏好按浏览器和存档记忆。默认音效在操作后由浏览器本地合成。减弱动态模式会缩短音效并关闭雨雪环境声。

### 3.3.0 · 小屋与相册

`GET /api/room/bootstrap` 合并角色、布局、生活、事件和幽灵状态，原接口仍可用。登录按来源 IP 和进程限制，每分钟最多 10 次失败或待处理尝试，429 返回 `Retry-After`。

`PUT /api/photos/capture/{token}` 以 UUID 标记一次拍摄，重试复用。只接收静态 WebP，单图最多 1 MiB，宽高均不超过 2048 像素，每人 128 MiB。`GET` 和 `PUT /api/photos/{id}/image` 只读写当前玩家的原图。直接运行时用 `HUTAO_PHOTO_DIR`（默认 `var/photos`），Compose 挂载至 `/data/photos`。升级前同时备份数据库和原图。

### 3.2.2 · 上线准备

优先加载房间，其他页面和姿势按需加载。仓库[归档原始 PNG](archive/art-originals)，游戏使用带版本标识的 [WebP 副本](frontend/src/art/web)。好友登录后可从手机「菜单 → 内测反馈」或电脑顶部按钮提交问题和建议。失败时当前标签页保留草稿，成功后会显示反馈编号。[查看手机截图](docs/screenshots/beta-feedback-zh.png)

[服务器配置](compose.production.yaml)使用独立数据库、访问码和 HTTPS。准备上线时，在项目根目录复制[配置示例](.env.production.example)为 `.env.production`，填写主机名和两个不同的密码，按[服务器手册](deploy/README.md)检查后运行 `docker compose --env-file .env.production -f compose.production.yaml up -d --build --wait`。示例默认仅监听本机。本地开发仍用原来的 Compose 文件。

PostgreSQL 每天北京时间 04:00 自动备份，默认在宿主机 `./var/backups` 保留 14 天。同一 tar 归档内包含已同步原图和校验清单，未同步照片仍需保留原浏览器数据。管理员可用 `docker compose --env-file .env.production -f compose.production.yaml exec -T backend python -m app.feedback --limit 20` 私下查看最近的反馈。把命令里的 `app.feedback --limit 20` 换成 `app.diagnostics` 可以只读查看活跃天数分布、今日及近 7/30 日人数、反馈分类和相册健康摘要。加 `--format csv` 仅导出分类计数，不含身份或正文。

### 本地好友内测

用独立的 Compose 项目测试个人访问码和新档。在仓库根目录运行以下 PowerShell 命令。

```powershell
$env:HUTAO_MODE = 'invite'
$env:HUTAO_COOKIE_SECURE = 'false'
$env:HUTAO_API_PORT = '18320'
docker compose -p hutao-beta up --build -d --wait
docker compose -p hutao-beta exec backend python -m app.auth issue friend-a
docker compose -p hutao-beta exec backend python -m app.auth issue friend-b
$env:VITE_API_TARGET = 'http://127.0.0.1:18320'
npm --prefix frontend ci
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
```

在两个独立的浏览器配置中打开[内测房间](http://127.0.0.1:5174/)，各输入一枚访问码。请单独保存生成的访问码。将上述 `issue friend-a` 换成 `rotate friend-a` 可以换码并保留存档，换成 `revoke friend-a` 可撤销访问码和已登录的会话。`HUTAO_COOKIE_SECURE=false` 用于回环地址的 HTTP 测试，HTTPS 环境使用默认的 `true`。反向代理需要保留浏览器看到的主机名和协议，以便后端检查同源请求。

浏览器通过 `GET /api/auth/status` 查看登录状态，用 `POST /api/auth/login` 提交含 `code` 的 JSON，退出使用 `POST /api/auth/logout`。「一起喝杯茶」完成或跳过时，`POST /api/life/first-tea/finish` 会更新当前玩家的首访状态。雨夜预览无需登录，也不调用 API。

## 往生堂的日常 · 3.0

[开发进度与交接说明](开发进度.md) · [完整功能清单](功能清单.md)

**相伴日**按游戏日期计算。每天一起玩一次，或让房间在前台保持一分钟，即可记一天。照顾、聊天、送礼、料理、散步、剧情、拍照共七类经历。八个羁绊阶段同时看相伴天数和经历种类，最后一阶段需要累计 30 天、4 类经历。中途可以休息，亲密度下降也不会让已点亮的花熄灭。

<details>
<summary><strong>玩法手册</strong> · 养成数值、每日奖励、小游戏与剧情解锁</summary>

### 玩法

- 投喂、摸头、玩耍、聊天或休息。心情、饱食度、精力和亲密度都在 0–100 之间。前三项每小时自然下降，亲密度每连续 6 小时未互动下降 1 点。回来时会补算离线变化。
- 每日签到给 100 金币，连续签到每天多送 10 金币，额外奖励上限为 50 金币。每满 100 经验升一级，升级也会解锁新台词。圣诞小鹿从 1 级起可用 100 金币购买，红色圣诞装从 3 级起可用 260 金币购买。全部服装的等级和价格见[换装与场景](功能清单.md#8-换装与场景)。
- 点地面或用方向键、WASD 走动，点角色听她说话。十二套衣服各有五个专属动作。打开「装饰」可以拖动家具、用方向键微调、翻转、还原或收回。最多十二件家具的位置和朝向会在六个场景间保留。
- 去商店买食材、食物、礼物和家具。投喂时可选背包里的点心，礼物在商店送出。每天首次进入会遇到一件小插曲，选定后当天可回看结果，成长日记会补记错过的日期。
- 抓小幽灵和梅花收集每局 30 秒，抓小幽灵另有 1 小时冷却。这两款游戏和翻翻乐每天各 5 局，猜拳每天 10 手，节拍灯笼和幽幽合合成每天各 3 局。每日零点更换 3 项任务，可点「去完成」直达对应位置，每项完成后可领取 20–50 金币。
- 亲密度达到 20、50、80 时分别解锁前三章。首次读完每章可领 50 金币和 5 经验，已解锁的章节可以随时重读。

| 入口 | 玩法与规则 |
| --- | --- |
| 养成房间 | 游戏时区（默认北京时间）06、12、18、22 点分别进入早上、下午、晚上和深夜。每天抽一次天气，晴天心情 +2，雨天 −2。春季飘梅花、夏季有萤火虫、秋季落叶、冬季飘雪。每季有一个限定事件加入当日事件池。早上首次养成互动额外 +5 经验，深夜休息恢复 45 精力。 |
| 出门散步 `/outing` | 每次消耗 10 精力，随机到八个地点之一。每天 3 次，间隔 30 分钟。遇到当天首个奇遇前，每次散步有 30% 几率遇到该地点的奇遇。地点和经历会出现在明信片、日记和聊天记录里。 |
| 房间角落的小幽灵 | 点击阿飘可改名、看台词、喂食。5 金币买小饼干，也可用背包里的梅花糕。每天喂 3 次，每次 +2 亲密度、+10 幽灵经验。初始 70 经验，满 100 升级。3 级起每天可一起捉迷藏一次，30 秒找出 5 次，得 30 金币和 20 角色经验。 |
| 梅花园 `/garden` | 三块花圃，种子每颗 20 金币。正常生长 12 小时成熟，三阶都浇水最快 9 小时。盛开时收 3 朵，播种满 24 小时枯萎后只能收 1 朵。 |
| 厨房 `/kitchen` | 两朵梅花和一份糖做梅花糕，一朵梅花和一份热水泡梅花茶，两份山楂和一份糖做糖葫芦，三朵梅花、一份糖和一份山楂做幽幽雪梅酥。糖、热水、山楂价格分别为 5、3、5 金币。制作需 10 秒。成品进背包，自制食物有专属投喂台词。 |
| 打工 `/work` | 每天接一单。接待客人 30 分钟得 40 金币、3 亲密度。整理账本 15 分钟得 25 金币、10 经验。夜里巡逻 45 分钟得 60 金币，结算消耗 10 精力。后端保存截止时间，回来后手动领钱。 |
| 相册 `/album` | 房间右下角可拍照，每天 5 张。照片卡可放大、删除、最多收藏 3 张置顶。回到拍摄时使用的浏览器，打开房间或相册自动同步旧图。可一键导出离线双语 HTML 纪念册。数据库保存日期、台词编号、场景、天气、服装和收藏状态。初见、亲密度首次到 50 和 80 的周年当天分别送台词和 50 金币。 |
| 主线剧情 `/story` | 支持自动播放、暂停、回看和快进。前三章在亲密度 20、50、80 时依次解锁，每章各有一次二选一。重读时可以换个回答，这些选择不另存，也不影响奖励。 |
| 分支剧情 `/story` | 亲密度 100 解锁第四章《梅花开了》。完成第四章且连续签到 7 天解锁第五章《我们的约定》。重读可改选另一个分支，四个小结局都读过可得真结局，并在结局墙获得「全都知道了」勋章和 100 金币。 |
| 同人外传《无妄坡的萤火》 · `/story` | 四幕六分支。找路牌、铜铃、灯罩，按线索重选路线解锁真结局。信物可带入本地聊天。支持左右滑动、方向键和 Home、End，减弱动态时萤火静止。 |
| 同人外传《海灯节的约定》 · `/story` | 跟随末班船读完四幕。找齐三件信物，按提示选择路线。真结局可获得勋章「第零盏灯」、60 金币和「渡口燃灯人」称谓。 |
| 同人外传《第七十七封信》 · `/story` | 随时可读，也可以在房间点三下小胡桃，找到外传入口。三话各有两条分支，每一话最后一次的选择共同决定尾声。找齐画中的三处闪光，信末还会多出一段附言。 |
| 图鉴 `/collection` | 从首页完成度进入。共 36 项，包括 12 套服装、7 种食物、5 种幽灵形态、12 种奇遇。收集后显示插画和日期。 |
| 每日任务与成就 | 任务池扩大到 18 项，每天仍抽 3 项。新增播种、收花、做点心、喂自制点心和完成打工。成就墙共 28 项，包括首次出门、幽灵 3 级、收获 10 朵、制作 5 份、连续打工 3 天、累计 10 张照片、读完第五章、任意四套服装和亲密度 100。 |

更多基础数值见[功能清单](功能清单.md)。

</details>

<details>
<summary><strong>环境配置</strong> · 端口、时区与本机 PostgreSQL</summary>

### 环境变量

默认配置可以直接启动。需要修改游戏时区或后端端口时，把根目录的 `.env.example` 复制为 `.env` 再调整。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `APP_TIMEZONE` | `Asia/Shanghai` | 游戏日历、迎接、每日刷新和界面时间共用的时区。 |
| `HUTAO_API_PORT` | `8000` | Compose 映射到宿主机的后端端口。 |
| `HUTAO_DESKTOP_PORT` | `5173` | 可选桌面模式仅绑定本机的网页端口。 |
| `HUTAO_ARCHIVE_DIR` | `var/snapshots` | 单独运行后端时存放私有快照的目录。单机 Compose 使用 `/data/snapshots`。 |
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

[交互式接口文档](http://localhost:8000/docs) · [ReDoc 接口手册](http://localhost:8000/redoc) · [数据库健康检查](http://localhost:8000/api/health)

两套接口文档均使用 [fastapi-offline](https://pypi.org/project/fastapi-offline/1.7.7/) 随包提供的本地资源，浏览器无需访问外网。好友模式下，文档和静态资源都要求登录。生产代理只向后端转发 `/api` 及其子路径。

请求头 `Accept-Language: en` 或 `Accept-Language: zh` 可指定响应和报错的语言，默认英文。已保存的聊天记录保留原文。

| 方法 | 路径 | 行为 |
| --- | --- | --- |
| GET | `/api/health` | 检查后端与数据库。 |
| GET | `/api/save/status` | 单机存档版本、上限、记录数和快照状态。五个存档接口都要求回环主机、浏览器同源访问和请求头 `X-Hutao-Archive: local`。 |
| GET | `/api/save/export` | 下载当前单机 ZIP 存档包。 |
| GET | `/api/save/snapshot` | 下载最近一次恢复前的快照。 |
| POST | `/api/save/preview` | 发送原始 `application/zip` 文件，核对版本、数据和摘要，返回预览与一次性确认值。 |
| POST | `/api/save/restore` | 重传同一文件，在 `X-Hutao-Confirm` 传入确认值。自动备份后替换进度并映射照片编号。 |
| POST | `/api/feedback` | 仅限已登录的好友。传入 `category`（`bug`、`idea` 或 `other`）、`message`（1–1000 字符）、`page`（游戏路径）、`version` 和 `request_id`（32 位小写十六进制）。重试时复用同一个请求编号，返回同一份 `{id}`。每位玩家 10 分钟内最多新增 5 条。 |
| GET | `/api/character` | 读取养成状态、金币、服装、背景和剩余冷却秒数。 |
| POST | `/api/character/feed` | 花费 10 枚金币，增加饱食度和心情。 |
| POST | `/api/character/pet` | 增加亲密度和心情。 |
| POST | `/api/character/play` | 增加心情、经验和金币，消耗精力。 |
| POST | `/api/character/rest` | 恢复精力。 |
| POST | `/api/character/signin` | 每日签到。 |
| GET | `/api/chat/history` | 按时间顺序返回当前存档最近 40 条。`limit` 可取 1–80，`before_id` 与 `after_id` 二选一，不含游标本身。 |
| GET | `/api/voice` | 查看语音服务是否开启及合成额度。 |
| POST | `/api/voice/{message_id}` | 传入布尔值 `consent` 为真，获取本档一条角色回复的 WAV 音频。 |
| GET | `/api/chat/engine` | 本档能否启用 AI、每日限额和剩余次数。 |
| POST | `/api/chat/send` | 接收 `message`，可选布尔值 `prefer_ai`（默认关闭）与 UUID `request_id`。一次返回完整回复、`engine` 与 `emotion`。 |
| GET | `/api/outfits` | 查看服装、等级要求、售价、已拥有状态以及背景列表。 |
| POST | `/api/outfits/unlock` | 传入服装 ID 购买服装，例如用 `{"outfit":"pajamas"}` 购买巫女服。 |
| POST | `/api/outfits/equip` | 传入 `outfit`、`background` 或两者，保存装扮。 |
| GET | `/api/diary/weekly` | 近七个游戏日、累计项、双语偏好与可选照片引用。 |
| GET | `/api/diary` | 从新到旧读取日记及当天记录的活动列表 `activities`。 |
| GET | `/api/achievements` | 查看成就、奖励和达成日期。 |
| POST | `/api/events/trigger` | 创建或读回当天事件和选项。 |
| POST | `/api/events/choose` | 传入 `{"choice":"选项 ID"}`，保存选择并结算状态。 |
| GET | `/api/games/today` | 查看每日剩余次数与冷却。 |
| POST | `/api/games/start` | 按 `game_type` 开始或继续一局限时游戏，支持 `ghost`、`blossom`、`memory` 或 `rhythm`。不限时合成 `merge` 另传 UUID `request_id`。音游另传 UUID `request_id` 和难度 `difficulty`（`calm` 或 `flurry`）。 |
| POST | `/api/games/rhythm/tap` | 传 `round_id`、从 0 开始的音符 `index` 和灯笼 `lane`，以及相对开局的整数毫秒 `offset_ms`。每音只判一次。 |
| POST | `/api/games/merge` | 传 `round_id`、当前 `revision` 和方向 `direction`（left、right、up、down）。服务器计算得分。 |
| POST | `/api/games/play` | 合成局用类型、局号和最后的 `revision` 结算。翻翻乐和音游只用游戏类型和局号结算，抓幽灵与收集梅花另传 `hits`，或用 `move` 进行猜拳 `rps`，必填 UUID 格式的 `request_id`，重试沿用原编号。 |
| GET | `/api/quests/today` | 查看今天的三项任务、进度和领奖状态。 |
| POST | `/api/quests/claim` | 按 `code` 领取已完成任务的奖励，可附带 `date`。 |
| GET | `/api/story` | 查看章节信息和已解锁对话。 |
| GET / POST | `/api/story/books/fireflies` | 读取书签，写入时带 `revision`、`chapter`、`action`。10–12 传 `a`、`b` 或 `secret`，第 13 传 `finish`。每日最多变更路线 48 次。 |
| GET / POST | `/api/story/books/lanterns` | 书签参数同上。14–16 传选项或信物，17 传完成。每日独立限 48 次改选。首次读到真结局解锁「第零盏灯」，加 60 金币并返回更新后的 `character`。 |
| GET | `/api/story/letters` | 读取外传解锁进度、已读分支、各话最新选择、彩蛋和尾声状态。 |
| POST | `/api/story/letters` | `chapter` 为 6–8 时，`action` 可传 `a`、`b` 或 `secret`。传 9 和 `finish` 标记尾声已读。新获勋章时返回更新后的 `character`。 |
| POST | `/api/story/finish` | 按章节编号 `chapter` 领取首次读完奖励。 |
| GET | `/api/shop` | 查看商品、效果与背包数量。 |
| POST | `/api/curios` | 提交 `action`（buy、display、secondary、carry、polish）、`code`（取下用 null）、当前 `character.curios.revision` 和 UUID `request_id`。每件限购一次，每游戏日共 100 次变更，另有一次养护。 |
| POST | `/api/shop/buy` | 按 `code` 购买商品，必填 UUID 格式的 `request_id`。 |
| POST | `/api/shop/use` | 按 `code` 投喂背包食物或送出礼物，必填 UUID 格式的 `request_id`。 |
| POST | `/api/room/presets` | `action` 传 `save`、`rename` 或 `apply`，`slot` 为 1–3，`revision` 为空位传 0。保存和改名另传不超过 16 字的 `name`。 |
| POST | `/api/outfits/adorn` | 购买或佩戴配饰、光效。传入 `action`、`slot`、`code`，并把角色 `style.revision` 作为 `revision`。购买需另传 UUID `request_id`。佩戴时传空值可取下。 |
| POST | `/api/outfits/wear` | 整套穿上试搭。提交 `outfit`、`background` 和可为空的 `accessory`、`aura`、`carry`，另传 `style` 和 `curios` 的版本号 `revision`、`rack_revision`。版本过期返回 409。 |
| POST | `/api/outfits/plans` | 传 `action`（`save`、`rename` 或 `apply`）、`slot`（1–6）和槽位 `revision`（空位为 0）。保存和改名需 1–16 字的 `name`。保存可附带五项试搭 `selection`，省略时记录当前穿着。 |
| GET | `/api/room/layout` | 读取已拥有家具和保存的摆放状态。首次使用会发放缺少的起始家具，有空位时自动摆放。 |
| POST | `/api/room/layout` | 传入 `code` 与 `placed` 摆放或收回家具。可选参数包括成对提交的整数百分比坐标 `x`、`y`，以及翻转开关 `flipped`。GET 返回每件家具可摆放的范围。 |
| GET、POST | `/api/preferences` | 读取或保存存档语言，提交 `{"language":"zh"}` 或 `{"language":"en"}`。 |
| POST | `/api/calendar/season` | 确认季节卡。原 `GET /api/character` 增加时段、天气、纪念日和图鉴进度。 |
| POST | `/api/calendar/forecast`、`/api/calendar/fortune`、`/api/calendar/ornament`、`/api/calendar/gift` | 传入游戏当天的 `day`。摆件另传 `ornament` 季节名或空串收起。 |
| GET | `/api/outing/today` | 查看当天散步记录、冷却和剩余次数。 |
| POST | `/api/outing/go` | 出门散步。 |
| GET | `/api/ghost/status` | 查看幽灵状态、喂食次数和捉迷藏进度。`has_custom_name` 标识是否使用玩家取的名字，默认名随语言切换。 |
| POST | `/api/ghost/feed`、`/api/ghost/rename`、`/api/ghost/play` | 喂养必填 UUID 格式的 `request_id`，可选 `food`。另可改名、开始捉迷藏或提交找到的目标。 |
| GET | `/api/garden/status` | 查看花圃、材料、配方、厨房计时和花艺台 `florist`。 |
| POST | `/api/garden/plant`、`/api/garden/harvest`、`/api/kitchen/cook` | 在第 1–3 块花圃播种或收获，或开始制作指定点心。收获须同时传入 `plot` 与当前 `plant_id`。 |
| POST | `/api/garden/bouquet` | 传花艺台的 `revision` 和 `action`。扎花 `tie` 带 `pair`（red_snow、red_ink、snow_ink），摆放 `place` 带 `table`（tea_table、wooden_table），收回用 `store`，赠送用 `gift`。 |
| POST | `/api/room/wall` | 从相册列表或房间布局读取 `wall`。提交其 `revision`、`rail`（sides、beam）、`left` 与 `right`（自己的照片编号或 null）。版本过期返回 409，需重新读取。 |
| GET | `/api/work/today` | 查看当天委托。 |
| POST | `/api/work/start`、`/api/work/claim` | 接单，或用订单 `id` 结算。 |
| GET | `/api/photos/list` | 查看照片卡列表。 |
| POST | `/api/photos/save`、`/api/photos/favorite` | 传唯一 UUID `token` 新建照片卡，或传 `id` 和布尔值 `favorite` 设置星标。 |
| PUT | `/api/photos/capture/{token}` | 保存照片卡和 WebP 原图。重试时复用同一 UUID。 |
| GET / PUT | `/api/photos/{id}/image` | 读取原图或为缺图的照片卡补传 WebP。 |
| DELETE | `/api/photos/{id}` | 删除指定照片。当天已拍次数和累计拍摄成就保留。 |
| POST | `/api/story/read` | 传入第 4 或 5 章和分支 `a` 或 `b`。 |
| GET | `/api/story/endings` | 查看结局墙。 |
| GET | `/api/collection/status`、`/api/achievements/list` | 读取图鉴和全部 28 项成就。 |
| GET | `/api/life/status` | 查看昵称、陪伴开关、相伴天数、经历类别、羁绊阶段和回忆。 |
| GET | `/api/life/memories` | 获取本地化回忆、累计次数、首次和最近发生时间。 |
| PUT | `/api/life/preferences` | 按需提交昵称 `nickname`（最多 16 个字符，空字符串清除），以及布尔开关 `autonomy`、`greetings`。 |
| POST | `/api/life/visit` | 传入 UUID 格式的 `visit_id`，同次到访复用它。`phase` 可取 `enter`、`stay`、`leave`，仅新到访可能返回迎接内容。 |
| POST | `/api/life/respond` | 传入当前迎接的 `visit_id`，`choice` 选 `home` 或 `busy`。只记录首次回答。 |

聊天可以根据存档里的共同经历回答特定问题。本地台词分为 55 类，共 411 对中英文台词，按消息语言、关键词、小胡桃的状态和近期回复选句。消息语言不明确时跟随界面语言。纯本地聊天等待 300–800 毫秒后，一次返回含 `text`、`sent_id`（提问）、`id`（回答）、`cue`、`created_at` 和 `character` 的 JSON。

主线与外传共新增九张场景插画。六组璃月话题带来中英文各 18 条新回复。想听点画外的事，试着问问小胡桃「大咪二咪」或「乾坤泰卦帽」。同人创作取材于[胡桃的角色故事](https://wiki.biligame.com/ys/Hutao)和[引蝶之章](https://wiki.biligame.com/ys/引蝶之章)。

</details>

<details>
<summary><strong>开发与测试</strong> · 插画、台词和检查命令</summary>

3.1 小屋和换装页预览使用 [frontend/public/art/cottage](frontend/public/art/cottage) 里的 WebP 背景，小游戏仍使用 [frontend/public/art/rooms](frontend/public/art/rooms)。角色素材在 [frontend/public/assets/hutao](frontend/public/assets/hutao)。剧情插画展示整张图，换装卡使用单角色图，原始拼图放在展示墙。替换默认互动姿势时，如果构图变化，请同步调整 [frontend/src/art](frontend/src/art) 里的轮廓。

前后端共用的[生活台词包](backend/app/data/hutao_lines_2.json)包含中英文各 276 条配对台词，以及界面文案、事件选项和照片配文。[回家迎接与房间日常](frontend/src/lifeLines.ts)另有 41 组、246 对中英台词。使用 Node.js 22.6 或更高版本并激活后端的 Python 3.12 环境后，在项目根目录运行以下检查。

```sh
npm --prefix frontend run build
npm --prefix frontend test
cd backend
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```

可选迁移测试在后端测试前将 `TEST_UPGRADE_URL` 指向独立 PostgreSQL 测试库。测试会在事务内创建临时模式，结束时回滚。

**浏览器回归。** 在 `frontend` 运行 `npm ci` 和 `npm run build`。在隔离的 PostgreSQL 实例建空库 `petals_e2e`，把 `TEST_E2E_URL` 设为带本机回环 IP 的 `postgresql+psycopg` 连接串。必要时用 `E2E_CHROME` 指定已安装的 Chrome 或 Chromium。装好后端依赖后在 `backend` 运行 `python tests/browser_check.py`。测试启动两个本机服务，结束时清理临时数据库模式和相册。默认不写截图。需要目检时设置 `E2E_SCREENSHOTS=1`，检查后清理 `.venv/tmp/check-*.png`。默认流程还会在已登录的临时存档中打开两套本地接口文档、操作三种小屋邀约，并用键盘和模拟触屏各完成整首曲子。

**单机存档回归**　沿用浏览器隔离库，设置 `E2E_SCENARIOS=archive` 后运行 `python tests/browser_check.py`。在中英文桌面和手机测试下载、取消与确认、原图逐字节核对和快照回读。运行好友全站回归前请移除这个变量。

**玩家剧本。** 沿用上述隔离库，设置 `E2E_SCENARIOS=all` 后再次运行 `python tests/browser_check.py`。也可以单选 `arrival`、`collector` 或 `mobile`。取消设置后恢复 14 页全站回归。[测试存档](backend/tests/player_profiles.py)和[浏览器操作](frontend/tests/players.mjs)覆盖十份独立存档。新手从零开始，收集玩家已有 200 条聊天记录，距离集齐还差一套衣服和两枚成就。两次手机测试由 Chrome 模拟触控与 370 毫秒网络延迟，在服务端提交后丢弃指定回执，再验证断网重连。每位玩家都会退出、重新登录并核对存档。无需实体手机或外部服务。

**覆盖率。** 使用 Node.js 24 和上面的开发依赖。回到项目根目录，将 Python 虚拟环境放在 `.venv`。并发和迁移测试的 `DATABASE_URL`、`TEST_UPGRADE_URL` 都应指向独立的本机测试库，切勿使用正式存档。Node 统计单测实际加载的 TypeScript 模块。测页面时，设置 `E2E_COVERAGE=1` 再运行[浏览器回归](backend/tests/browser_check.py)。临时预览包附带隐藏源码映射，单独报告 Chromium 触达的 TS 和 TSX 行。源代码一行中任一映射片段执行过，就计为触达一行。

```sh
npm --prefix frontend run coverage
cd backend
python -W error -m coverage run --branch --source=app --data-file=../.venv/petals.coverage -m unittest discover -s tests
python -m coverage report --data-file=../.venv/petals.coverage --precision=2
```

</details>

> 晚安！最小的那盏灯笼我给你留着。
>
> *Goodnight! I'll leave the smallest lantern on for you.*
