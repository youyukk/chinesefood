// 支付配置：Creem 通过审核后填入 checkoutUrl / entitlementEndpoint。
// 不要把 Creem secret 写进前端；密钥只能放在后端或 Webhook 服务里。
export const PAYMENT = {
  productName: 'Chinese Food / 寻味山河',
  priceUsd: 10,
  freeDishLimit: 15,
  totalDishes: 200,
  // Creem Payment Link，例如 https://www.creem.io/payment/prod_xxx
  checkoutUrl: '',
  // 支付成功后的后端校验接口；后端用 Creem API/Webhook 校验，再返回 { unlocked: true }。
  entitlementEndpoint: '',
  // Creem 后台成功跳转地址建议填：https://你的域名/unlock.html?status=success&checkout_id={checkout_id}
  successPath: './unlock.html',
  supportEmail: 'support@your-domain.com',
  termsPath: './terms.html',
  privacyPath: './privacy.html',
  refundPath: './refund.html',
  aupPath: './acceptable-use.html',
  pricingPath: './pricing.html',
  supportPath: './support.html',
};

export const FREE_DISH_LIMIT = PAYMENT.freeDishLimit;
