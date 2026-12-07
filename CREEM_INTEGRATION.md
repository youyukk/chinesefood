# Creem 支付与合规接入说明

## 当前实现状态

- 前 **15 道完成的菜** 免费；第 16 道开始需要 Full Menu Unlock。
- 价格：**USD $10.00 一次性**，不订阅，解锁全部 200 道菜。
- 达到第 15 道后：
  - 首页「开始」会跳转到 `unlock.html`；
  - 出菜结果页显示解锁入口；
  - 直接进入未解锁的厨房也会被跳转到解锁页。
- 解锁状态按浏览器指纹保存在本机；已解锁后不再拦截。
- 当前 `src/payment/config.js` 中：
  - `checkoutUrl` 为空 → 支付按钮显示 “Payment link pending”；
  - `entitlementEndpoint` 为空 → 支付成功页会等待回调，不会仅凭 `?paid=1` 解锁。

## Creem 审核通过后需要填的两项

编辑 `src/payment/config.js`：

```js
checkoutUrl: 'https://www.creem.io/payment/prod_xxx',
entitlementEndpoint: 'https://api.your-domain.com/creem/entitlement/verify',
supportEmail: 'support@your-domain.com',
```

同时：

1. 在 Creem 后台把支付成功跳转地址设置为：
   ```text
   https://your-domain.com/unlock.html?status=success&checkout_id={checkout_id}
   ```
   具体参数名以 Creem 后台实际提供的模板为准；`unlock-main.js` 也兼容 `checkoutId`、`session_id`。
2. 部署一个后端校验接口（不要放 Creem secret 在前端）。接口接收：
   ```json
   { "checkoutId": "...", "fingerprint": "p-...", "product": "Chinese Food / 寻味山河" }
   ```
   后端使用 Creem API/Webhook 校验该 checkout 已支付，成功后返回：
   ```json
   { "unlocked": true }
   ```
3. 后端把已校验的 checkoutId 与 fingerprint 做幂等记录，避免重复发放或伪造。
4. 在 Creem 配置 Webhook 作为可靠的支付状态来源；前端轮询/回跳只作为体验层。

> 纯静态 Nginx 无法安全完成支付校验；`unlock-main.js` 已按“前端绝不相信支付返回参数”的方式预留接口。没有后端时，支付页会停在待确认状态。

## 已加的合规页面

- `/pricing.html`：价格、免费额度、一次性解锁、税费 / Creem MoR 说明
- `/privacy.html`：浏览器指纹、localStorage、Creem 支付数据、支持邮件、IP 语言服务
- `/terms.html`：服务、免费额度、一次性购买、Creem、退款、许可、责任限制
- `/refund.html`：数字内容退款、重复扣款、未解锁、法定权利
- `/acceptable-use.html`：禁止行为、NSFW 禁止、AI/内容审核说明
- `/support.html`：支持邮箱、付款未解锁、退款、隐私请求
- `/unlock.html`：$10 解锁页与支付状态
- 首页、鱼塘/农场/农田/灶房页脚和场景菜单都有法务链接

## 关于 Creem 的 AI 条款

这封审核邮件把产品当成了 **AI 图片/视频生成平台**。当前产品实际是：

- 第一人称 3D 烹饪游戏；
- 菜品图是程序化 SVG，不是 AI 生成；
- 没有 prompt 输入、没有 text-to-image/video、没有用户上传生成；
- 没有可接入 Creem Content Moderation API 的生成端点。

因此不能在页面上写“已集成 Moderation API”，否则是不真实的。`acceptable-use.html` 已明确：

- 当前没有 AI 生成功能；
- NSFW、色情、暴力、仇恨等内容一律禁止；
- 如果未来加入生成式 AI，会先禁止 NSFW prompt/输出，并接入 Creem Content Moderation API 后再上线。

建议回复 Creem：请求把产品重新归类为 **digital game / non-AI product**，并说明“established AI generation product”及 Moderation API 要求不适用。附上游戏 URL、截图、价格/隐私/条款/支持/AUP 链接，以及“no AI endpoints”的说明。

## 提交前必须替换

- `support@your-domain.com` → 真实支持邮箱
- `[Your legal entity name]`、`[Your business address]`、`[Your jurisdiction]` → 真实主体、地址、适用法律
- `checkoutUrl`、`entitlementEndpoint` → Creem 审核通过后的真实值
- 若支付后要跨设备恢复，需要后端账号/收据查询；当前仅按浏览器本地指纹保存。

## 安全提醒

- 不要仅在 URL 加 `?paid=1` 就解锁；这可以被手动伪造。
- 不要在前端放 Creem API secret。
- 支付回调必须校验金额、币种、产品、支付状态和重复回调。
- 建议给解锁记录保存 Creem checkout ID、邮箱（若已获得）、fingerprint、时间和金额，方便客服核对。
