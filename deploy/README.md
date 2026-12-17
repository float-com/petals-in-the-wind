# 好友内测服务器手册 · 3.2.2

[回到项目说明](../README.md) · [服务配置](../compose.production.yaml) · [环境变量模板](../.env.production.example) · [反向代理](Caddyfile)

以下是将来决定上线时的操作步骤。命令在 Linux 服务器的项目根目录执行，使用带 Compose v2 的 Docker。开发机继续用原有的 `compose.yaml`。线上项目名默认为 `hutao-friends`，首次启动会新建独立数据库和证书卷。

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
| `HUTAO_BACKUP_DIR` | 默认 `./var/backups`。使用专用目录，备份脚本会将目录权限设为 `0700`。 |
| `BACKUP_RETENTION_DAYS` | 默认 14 天，可填 1 至 3650 的整数。 |

Caddy 提供静态页面并将同域 `/api/*` 转给后端。公网证书申请和续期由 [Caddy 自动 HTTPS](https://caddyserver.com/docs/automatic-https) 处理。本机 `localhost` 使用本地证书。生产配置固定启用个人访问码及 Secure 会话 Cookie。只有 Web 服务发布端口。后端信任私有网络内的代理头，请保持数据库和后端端口仅在容器网络中可用，不要把不受信任的容器接入。参见 [Caddy 反向代理](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) 和 [Uvicorn 代理设置](https://www.uvicorn.org/settings/)。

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

## 4. 自动备份和恢复演练

[备份服务](backup/backup.sh)按北京时间每天 04:00 生成 PostgreSQL 归档。启动后若最近一次的归档缺失，会用当前数据补做一次。失败后每分钟重试。归档先写入临时文件，校验可读后再更名。只有成功后才会清理超过保留期的自动和手动归档。请定期检查磁盘空间、备份日志和容器健康状态。

```sh
hutao_friends exec -T backup sh /scripts/backup.sh now
hutao_friends exec -T backup sh /scripts/backup.sh health
hutao_friends exec -T backup ls -lh /backups
```

用上一步列出的实际文件名替换下方示例。[恢复演练](backup/restore-check.sh)会新建随机命名的临时库，导入归档、统计表数，最后清理临时库。演练只验证可恢复性，现有游戏存档保持原样。仅对自己可信的备份执行。需要真正回档时，先保留当前库，在独立环境中核对目标日期、玩家数据和版本，再决定切换。

```sh
hutao_friends exec -T backup sh /scripts/restore-check.sh /backups/hutao-daily-2026-12-17.dump
```

归档采用 [PostgreSQL 16 自定义格式](https://www.postgresql.org/docs/16/app-pgdump.html)，包含游戏库中的存档、聊天、反馈及会话等数据。默认只保存在同一台主机，建议另存加密的异地副本。证书、配置文件和浏览器中的照片原图需分别保留。

## 5. 朋友试玩期间更新

沿用相同的项目名、环境文件和卷。先准备已测试的版本，检查迁移说明。通知朋友先结算限时游戏，避开短暂重启。构建成功后做手动备份，确认备份成功才执行升级。

```sh
hutao_friends config --quiet &&
  hutao_friends build &&
  hutao_friends exec -T backup sh /scripts/backup.sh now &&
  hutao_friends up -d --wait
hutao_friends ps
```

升级后复查第 2 节的健康接口和一份旧存档。旧标签页若提示页面加载失败，刷新即可获取新版页面。启动失败时先检查 `hutao_friends logs --tail 80 backend web backup`，保留数据卷和升级前归档。避免执行 `down -v`。涉及数据库迁移时，回退代码前需确认旧版本与现有数据库结构兼容。

## English quick reference

Run the commands above from the repository root on a Linux host with Docker Compose v2. Copy the template once. Set a bare DNS hostname and distinct database passwords. The template listens on loopback by default. For a public release, point DNS at the host, set `HUTAO_BIND_ADDRESS=0.0.0.0` and allow TCP 80 and 443. Keep the backend and database private. Reuse the project name and volumes on updates.

Section 2 defines the shell helper and starts the four services. Section 3 issues, rotates or revokes personal codes and lists private reports. Section 4 creates a manual archive and tests an existing archive in a temporary database. Daily backups run at 04:00 Beijing time, with 14 days of retention by default. Store an encrypted copy off the server. Keep browser photo originals separately. Section 5 builds the new version and backs up the database before starting the upgrade. Expect a short interruption and check a returning player's save afterward.
