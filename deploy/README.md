# 好友内测服务器手册 · 3.8.0

[回到项目说明](../README.md) · [服务配置](../compose.production.yaml) · [环境变量模板](../.env.production.example) · [反向代理](Caddyfile)

以下是将来决定上线时的操作步骤。命令在 Linux 服务器的项目根目录执行，使用带 Compose v2 的 Docker。开发机继续用原有的 `compose.yaml`。线上项目名默认为 `hutao-friends`，首次启动会新建独立数据库、相册、语音缓存和证书卷。

## 1. 首次配置

```sh
umask 077
test -e .env.production || cp .env.production.example .env.production
chmod 600 .env.production
openssl rand -hex 32
openssl rand -hex 32
```

将两次生成的不同密码分别填入 `.env.production`。把密码另存到安全位置。不要提交该文件，也不要把带有密码的完整 Compose 输出发给其他人。

| 变量 | 设置方式 |
| --- | --- |
| `HUTAO_SITE` | 填域名，例如 `play.example.com`。省略协议、端口和路径。本机测试可填 `localhost`。 |
| `HUTAO_BIND_ADDRESS` | 默认 `127.0.0.1`。确认要让朋友从公网访问时再改为 `0.0.0.0`。 |
| `HUTAO_HTTP_PORT` / `HUTAO_HTTPS_PORT` | 公网使用默认的 80 / 443。域名应指向本机，防火墙和安全组需允许这两个 TCP 端口，确认没有其他程序占用。 |
| `HUTAO_DB_ADMIN_PASSWORD` | 首次初始化 PostgreSQL 和执行备份的管理员密码。 |
| `HUTAO_GAME_PASSWORD` | 后端使用的普通数据库角色 `hutao_game` 的密码。仅在创建新数据卷时运行[初始化脚本](init-game.sql)。之后只改环境文件不会更改库内密码。 |
| `HUTAO_BACKUP_DIR` | 默认 `./var/backups`。每个项目都要设置独立目录，备份脚本会将目录权限设为 `0700`。同一工作区中仅改 Compose 项目名仍会共用默认宿主路径。 |
| `BACKUP_RETENTION_DAYS` | 默认 14 天，可填 1 至 3650 的整数。 |

可选的 AI 聊天默认关闭。只有后端接入单独的 `providers` 出站网络，密钥仅通过服务端环境注入。请先向好友说明发送范围和计费，再按[聊天说明](../README.md#小胡桃养成所)配置。不要复制或分享包含变量值的 Compose 配置输出。

Caddy 提供静态页面并将同域 `/api/*` 转给后端。公网证书申请和续期由 [Caddy 自动 HTTPS](https://caddyserver.com/docs/automatic-https) 处理。本机 `localhost` 使用本地证书。生产配置固定启用个人访问码及 Secure 会话 Cookie。只有 Web 服务发布端口。后端信任私有网络内的代理头，请保持数据库和后端端口仅在容器网络中可用，不要把不受信任的容器接入。参见 [Caddy 反向代理](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) 和 [Uvicorn 代理设置](https://uvicorn.dev/settings/)。

单机存档包仅供本机搬家。生产配置固定使用好友模式，已登录的用户也不能访问单机存档接口。请继续按下方步骤联合备份 PostgreSQL 和相册原图，完整归档包含用户和服务额度。不要将单机 ZIP 当成服务器备份。

可选语音默认关闭。只给后端设置语音环境变量。两个 Compose 项目的独立 `voice` 卷只挂载到各自后端的 `/data/voice`，可能包含私人回复。缓存可重新生成，不随数据库和相册归档。仅在停服时按需清理该缓存，保留相册和数据库卷。

两个 Compose 配置都将各自的 `photos` 卷挂到后端的 `HUTAO_PHOTO_DIR=/data/photos`。生产备份服务只读挂载该卷。Web 服务不挂载原图，读取必须经过存档鉴权。Caddy 允许两个照片 PUT 接口最多接收 2 MiB，后端单图限制 1 MiB，其余 API 请求体上限仍为 256 KB。

## 2. 启动和验收

每次新开终端，先在项目根目录重新定义下面的 `hutao_friends` 函数。`config --quiet` 校验变量而不打印密码。后端启动时自动迁移至当前版本。

```sh
hutao_friends() {
  docker compose --env-file .env.production -f compose.production.yaml "$@"
}
hutao_friends config --quiet && hutao_friends up -d --build --wait
hutao_friends ps
hutao_friends logs --tail 30 backup
```

确认 `web`、`backend`、`db`、`backup` 均健康。用实际域名替换下方示例，检查证书、数据库以及访问码模式。未登录时应看到 `required` 为 `true`，`authenticated` 为 `false`。

```sh
curl -fsS https://play.example.com/api/health
curl -fsS https://play.example.com/api/auth/status
```

首次开放前，用两份独立浏览器资料、两个不同的访问码验证登录、喝茶、刷新续档、提交反馈与退出。再用手机蜂窝网络打开链接，检查小屏菜单和照片显示。

## 3. 访问码和反馈

```sh
hutao_friends exec -T backend python -m app.auth issue friend-a
hutao_friends exec -T backend python -m app.auth issue friend-b
hutao_friends exec -T backend python -m app.feedback --limit 20
```

访问码分别私发给对应的朋友。换码时将 `issue friend-a` 换成 `rotate friend-a`，原有进度保留。停用时使用 `revoke friend-a`，已有会话也会失效。

手机上打开「菜单 → 内测反馈」。管理员命令按时间从新到旧输出 JSON 行，`--limit` 支持 1 至 100。可凭反馈编号核对玩家编号、类型、版本、页面、正文和时间。反馈不自动附带聊天、截图、访问码或 URL 参数。正文按玩家提交的文字保存，避免在群里公开反馈和日志。游戏没有公开读取反馈的接口。

### 只读诊断和反馈统计

以下命令只需要后端容器的终端权限。第一条输出 JSON 摘要，第二条仅将反馈分类计数导出到当前目录。加 `--lang en` 可切换到英文。两种格式都不含玩家编号、昵称、反馈正文、照片路径或访问码。

```sh
hutao_friends exec -T backend python -m app.diagnostics
hutao_friends exec -T backend python -m app.diagnostics --format csv > feedback-summary.csv
```

| 字段 | 统计范围 |
| --- | --- |
| `activity` | 已有角色的存档按游戏日历统计。每个玩家每天最多计一次羁绊活跃日。`player_days` 是累计人天，`players_by_active_days` 是各活跃天数区间的人数。`active_players` 给出今日、近 7 天和近 30 天的去重人数，均含今天。 |
| `feedback` | 所有历史反馈的总数及问题、建议、其他三类计数。CSV 只导出三类的代码、译名和数量。 |
| `storage` | 检查能否读取数据库，并在相册中按玩家和照片编号核对未删除卡片。统计可解码 WebP、缺图、损坏、孤立和读取异常，列出图片占用与磁盘可用字节。 |

退出码 `0` 表示检查通过或 CSV 已输出，`1` 表示需复核图片或剩余空间不足 1 MiB，`2` 表示参数错误或无法查询数据库。新安装且没有照片时，相册目录可以尚未创建。旧卡片缺原图可能是原浏览器还未补传。命令不修复文件，也不锁住拍摄和删除操作。活跃时段出现差异可稍后复查。

## 4. 自动备份和恢复演练

[备份服务](backup/backup.sh)按北京时间每天 04:00 生成一个 `.tar` 文件，内含 PostgreSQL 归档 `database.dump`、`photos/<玩家编号>/<照片编号>.webp` 和 `SHA256SUMS` 校验清单。启动后若最近一次的归档缺失，会用当前数据补做一次。失败后每分钟重试。仅成功生成后才会清理超过保留期的自动和手动归档，包括旧版 `.dump`。

[创建快照时](backup/snapshot.sh)会短暂锁定照片表，防止拍摄、补传或删除与复制同时进行。此时获取原图也可能要等待。只有未删除且归属匹配的原图才会入包。旧卡片可能仍在等待原浏览器上传。归档在备份目录临时组装，校验可读后再更名。请预留至少两份新归档的可用空间，定期检查备份日志和容器健康状态。

```sh
hutao_friends exec -T backup sh /scripts/backup.sh now
hutao_friends exec -T backup sh /scripts/backup.sh health
hutao_friends exec -T backup ls -lh /backups
```

用上一步列出的实际文件名替换下方示例。仅对自己可信的备份执行[恢复演练](backup/restore-check.sh)。脚本在容器临时目录解包，校验文件清单和每个文件的 SHA-256，把数据库恢复到随机命名的临时库，逐张核对图片与对应玩家的有效卡片，汇报原图和卡片数量，最后清理临时库与目录。旧版 `.dump` 只恢复数据库。演练不会写入相册卷或覆盖原存档。

```sh
hutao_friends exec -T backup sh /scripts/restore-check.sh /backups/hutao-daily-2026-12-19.tar
```

需要真正回档时，先保留当前数据库和相册卷。在独立项目中用同一份归档恢复 [PostgreSQL 16 自定义格式](https://www.postgresql.org/docs/16/app-pgdump.html)的数据库，并将解包的 `photos/` 目录内容放入该项目空白相册卷根目录。核对日期、迁移版本、玩家存档与照片后再决定切换。

归档含照片、聊天、反馈和会话等私密数据。默认只保存在同一台主机，建议另存加密的异地副本。证书、配置文件和未补传的浏览器原图仍需分别保留。

## 5. 朋友试玩期间更新

沿用相同的项目名、环境文件和卷。先准备已测试的版本，检查迁移说明。通知朋友先结算限时游戏，避开短暂重启。切换版本前先手动备份，确认成功后再切换代码、构建和重启。特别是从 3.2.2 升级时，要在替换挂载的备份脚本之前使用旧版备份命令，新版脚本需要相册卷。

```sh
hutao_friends exec -T backup sh /scripts/backup.sh now
# 确认成功并切换代码后执行后续命令
hutao_friends config --quiet && hutao_friends up -d --build --wait
hutao_friends ps
```

升级后复查第 2 节的健康接口和一份旧存档。旧标签页若提示页面加载失败，刷新即可获取新版页面。启动失败时先检查 `hutao_friends logs --tail 80 backend web backup`，保留数据卷和升级前归档。避免执行 `down -v`。涉及数据库迁移时，回退代码前需确认旧版本与现有数据库结构兼容。

## English quick reference

Run the commands above from the repository root on a Linux host with Docker Compose v2. Copy the template once. Set a bare DNS hostname and distinct database passwords. The template listens on loopback by default. For a public release, point DNS at the host, set `HUTAO_BIND_ADDRESS=0.0.0.0` and allow TCP 80 and 443. Keep the backend and database private. Reuse the project name and volumes on updates.

Optional speech is off by default. Only the backend mounts its private `voice` cache volume. Treat it as private dialogue. It can be regenerated and is excluded from joint backups. Optional AI chat defaults to off. Only the backend joins the separate `providers` network for outbound requests. Inject secrets into its environment privately. Review [chat settings](../README.md) with players before enabling the service. Never share interpolated Compose output.

Section 2 defines the shell helper and starts the four services. Section 3 issues, rotates or revokes personal codes and lists private reports. Each Compose project owns a separate `photos` volume at `HUTAO_PHOTO_DIR=/data/photos`. Only the backend can write to it. Caddy accepts up to 2 MiB on the two photo PUT routes and the backend enforces 1 MiB per image.

For a read-only JSON report run `hutao_friends exec -T backend python -m app.diagnostics --lang en`. The report groups existing saves by lifetime active days, sums player-days and counts distinct active players today and over the last 7 and 30 game days including today. It totals all feedback by category, checks database access and matches active album cards to each owner’s files. It counts verified WebPs, missing originals, invalid images, orphaned files and read errors, and reports image size and free space in bytes. Append `--format csv > feedback-summary.csv` to export only category codes, labels and counts. Neither format includes player identifiers, names, messages, file paths or codes for signing in.

Exit code `0` means the checks passed or the CSV was exported. Code `1` calls for reviewing album issues or less than 1 MiB of free space. Code `2` indicates invalid arguments or an unavailable database. A new installation with no cards may have no album directory yet. Older cards may await uploads from the original browser. The scan leaves files untouched and allows concurrent changes. Check again after captures and deletions.

Section 4 creates a manual archive and tests an existing archive. Daily backups run at 04:00 Beijing time, with 14 days of retention by default. Use a different `HUTAO_BACKUP_DIR` for each project. The backup process briefly blocks photo mutations while taking a snapshot. Each `.tar` contains `database.dump`, active images in `photos/` and a SHA-256 manifest. The drill checks the manifest and photo ownership using a temporary directory and database. It also accepts older database-only `.dump` files. Keep an encrypted copy off the server and retain any browser originals still awaiting upload. To recover, restore the database and the contents of `photos/` from the same bundle into a separate project with an empty photo volume. Verify both before switching.

In Section 5, back up before replacing the mounted scripts or upgrading the application. The 3.2.2 containers lack the photo mount required by the new scripts. Expect a short interruption and check a returning player's save afterward.
