# 本地服装包开发指南 / Local outfit packs

[返回项目说明 / README](../README.md)

## 中文

5.9.0 在衣柜的「配饰与穿搭方案」下预留了本地试搭区。构建时发现有效包才会显示。服装包沿用当前预览的配饰、光效和减弱动态设置。它不会写入玩家物品、消费回执、相册或单机 ZIP，也不会改变原有 12 套立绘。

1. 在 `frontend/src/outfit-packs/jasmine/` 创建目录。目录名就是 ID。首字符用小写英文字母，后续可用小写字母、数字、下划线和短横线，最多 40 个字符。避开 [原版衣装 ID](../frontend/src/expansion.ts)。
2. 放入下方的 `pack.json` 与同级透明静态 WebP，每个动作对应一张同名文件，例如 `idle.webp`、`sit.webp`。请仅放入自己制作或获准分发的素材。图片会随前端构建发布。
3. 在 `frontend` 目录运行 `npm run dev`，打开 `/wardrobe#looks`，展开「本地服装包」。在上方选配饰或光效，在下方核对贴合。用眼镜检查双眼，用围巾检查茶杯和下巴。修改清单后刷新。部署前运行 `npm test`、`npm run build`，检查静态成品。
4. 删除该包并重新构建即可移除。若清单被跳过，请查看控制台的目录提示，并逐项核对下文约定。图片解码失败时页面会提示检查 WebP。

## pack.json

```json
{
  "version": 1,
  "anchor": "jade",
  "name": { "zh": "茉莉", "en": "Jasmine" },
  "poses": ["idle", "sit", "sip", "lie"]
}
```

- `version` 固定为数字 1。`name` 仅含 `zh`、`en` 两个非空名称，各最多 48 个 UTF-16 单元。`anchor` 选择一套现有衣装的[眼位标定](../frontend/src/art/landmarks.ts)。请将新画稿的眼位、头部倾角与参考动作对齐，保留透明留边。
- `poses` 必须包含 `idle`。可选 `sit`、`sip`、`lie`，步行需一次提供 `stride1` 到 `stride6`。清单不得重复。画布坐标为 320 × 350，站姿居中等比放入整幅画布，动作和步行居中等比放入左上角 (0, 8)、边长 320 的正方形。推荐以整数倍分辨率绘制。六帧各 110 毫秒，减弱动态保留第一帧。
- [解析器](../frontend/src/outfitPacks.ts)只接受上述字段。Vite 在[本地试搭组件](../frontend/src/LocalOutfits.tsx)中枚举同级文件。清单不能指定 URL、脚本、路径、价格或解锁条件。名称、目录或图片不符合约定时，该包单独跳过或显示加载提示。请勿把私有文件或凭据放进素材目录。

### 日后接入正式衣柜

给正式衣装分配稳定 ID，补齐[后端目录](../backend/app/catalog.py)与解锁、收集、[存档验证](../backend/app/save_schema.py)，同步前端 `OutfitId`、[动作及反应](../frontend/src/roomActions.ts)、眼位和拍照。加入归属校验、旧 ZIP 恢复、中英双语和逐姿势截图测试后再发布。不要把本地预览 ID 直接写入数据库。

## English

Version 5.9.0 discovers optional static packs at build time. They appear in **Wardrobe → Accessories & saved looks → Local outfits** only when a valid pack exists. The preview follows the selected accessory, aura and reduced motion preference. It leaves ownership, receipts, photos and portable saves untouched.

1. Create `frontend/src/outfit-packs/jasmine/`. The folder ID must match `^[a-z][a-z0-9_-]{0,39}$` and must be distinct from all [built-in IDs](../frontend/src/expansion.ts).
2. Copy the manifest above as `pack.json` and add one transparent static WebP per listed pose, e.g. `idle.webp`. Use original or licensed art fit for public distribution. Files in the bundle are public.
3. In `frontend`, run `npm run dev` and open `/wardrobe#looks`. Expand **Local outfits**. Check the glasses against the eyes and the scarf against the chin and teacup. Refresh after editing a manifest. Run `npm test` and `npm run build` before publishing. To remove a pack, remove its folder and rebuild.
4. Use numeric version 1, two nonempty names (`zh`, `en`, up to 48 UTF-16 units each) and the ID of an existing outfit as the `anchor`. Match its [eye positions and head tilt](../frontend/src/art/landmarks.ts). Include `idle`, optionally `sit`, `sip`, `lie` and a complete set of `stride1` through `stride6`. Each pose occurs at most once. Idle fits the full 320 × 350 canvas. Other drawings fit a 320 × 320 square at (0, 8). Keep transparent padding and use integer multiples for sharper art. Each step lasts 110 ms. Reduced motion holds the first frame.
5. The [reader](../frontend/src/outfitPacks.ts) checks a fixed schema against [Vite's local image map](../frontend/src/LocalOutfits.tsx). URLs, executable code, file paths, prices and ownership rules are outside the schema. Invalid manifests are skipped with a console warning. A broken WebP displays a message in the preview.

For a playable release, register a permanent ID in the [server catalogue](../backend/app/catalog.py) and add ownership, collection and [archive validation](../backend/app/save_schema.py). Update `OutfitId`, [actions and reactions](../frontend/src/roomActions.ts), anchors and camera support. Test ownership, old saves, both languages and every pose before releasing. Never persist a local preview ID.
