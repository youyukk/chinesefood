# Ubuntu 26 + Nginx 静态部署


## Git 拉取式部署（Public Repository）

> 重要：`dist/` 已加入 `.gitignore`，所以 **git clone 后不能直接把 Nginx root 指向仓库根目录**。必须在服务器上构建，然后把 `dist/` 发布到 `/var/www/chinesefood`。

### 安装 Git、Node 和 Nginx

```bash
sudo apt update
sudo apt install -y git nginx
sudo systemctl enable --now nginx

# 推荐 Node 22 LTS；Vite 5 需要 Node 18+
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

### Clone / Pull

```bash
sudo mkdir -p /opt/chinesefood
sudo chown -R "$USER":"$USER" /opt/chinesefood
git clone https://github.com/youyukk/chinesefood.git /opt/chinesefood
cd /opt/chinesefood

npm ci
npm run build
```

后续更新：

```bash
cd /opt/chinesefood
git pull --ff-only
npm ci
npm run build
sudo rsync -a --delete dist/ /var/www/chinesefood/
sudo chown -R www-data:www-data /var/www/chinesefood
sudo find /var/www/chinesefood -type d -exec chmod 755 {} \;
sudo find /var/www/chinesefood -type f -exec chmod 644 {} \;
sudo nginx -t
sudo systemctl reload nginx
```

首次发布：

```bash
sudo mkdir -p /var/www/chinesefood
sudo rsync -a --delete /opt/chinesefood/dist/ /var/www/chinesefood/
sudo chown -R www-data:www-data /var/www/chinesefood
```

### Nginx root

`deploy/nginx.conf` 默认：

```nginx
root /var/www/chinesefood;
```

不要写成：

```nginx
root /opt/chinesefood;   # 会暴露源码；dist 也不在这里
```

### Public 仓库安全

- 不要把 Creem secret、支付 API key、服务器密码或 `.env` 提交到仓库。
- `src/payment/config.js` 里只能放公开的 checkout URL / entitlement endpoint，不能放 secret。
- 如果仓库是 public，Nginx 也绝不要把 `.git` 目录暴露为静态目录。
- 支持邮箱和法务主体替换后，提交到仓库再 `git pull`，避免服务器上产生无法追踪的本地修改。

## 0. 先确认三件事

1. **支持邮箱**：把 `support@your-domain.com` 换成真实邮箱。
2. **法务主体**：把 `[Your legal entity name]`、`[Your business address]`、`[Your jurisdiction]` 换成真实信息。
3. **Creem 支付**：`src/payment/config.js` 里的 `checkoutUrl`、`entitlementEndpoint` 仍是空的，部署后页面会显示支付待接入，不会真实扣款。等 Creem 通过后填写并重新构建。

## 1. 本地构建

```bash
cd chinesefood
npm ci
npm run build
```

产物在 `dist/`，包含：

- `index.html` / `farm.html` / `field.html` / `kitchen.html`
- `unlock.html`
- `pricing.html` / `terms.html` / `privacy.html` / `refund.html`
- `acceptable-use.html` / `support.html`
- `assets/`（JS、CSS、GLB）

服务器上**不需要 Node**，只上传 `dist/`。

## 2. 上传到服务器

```bash
rsync -avz --delete dist/ ubuntu@你的服务器:/tmp/chinesefood/
```

登录服务器：

```bash
sudo mkdir -p /var/www/chinesefood
sudo rsync -a --delete /tmp/chinesefood/ /var/www/chinesefood/
sudo chown -R www-data:www-data /var/www/chinesefood
sudo find /var/www/chinesefood -type d -exec chmod 755 {} \;
sudo find /var/www/chinesefood -type f -exec chmod 644 {} \;
```

## 3. Nginx

```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable --now nginx
sudo cp deploy/nginx.conf /etc/nginx/sites-available/chinesefood
sudo sed -i 's/game.example.com/你的域名/g' /etc/nginx/sites-available/chinesefood
sudo ln -sf /etc/nginx/sites-available/chinesefood /etc/nginx/sites-enabled/chinesefood
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

开放端口：

```bash
sudo ufw allow 'Nginx Full'
```

## 4. DNS 与 HTTPS

DNS 添加 `A` 记录指向服务器 IP，然后：

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
```

Certbot 会修改 Nginx 配置并启用 HTTPS。若服务器在中国大陆，域名需要先完成 ICP 备案。

## 5. 部署后验证

```bash
curl -I https://你的域名/
curl -I https://你的域名/unlock.html
curl -I https://你的域名/pricing.html
curl -I https://你的域名/privacy.html
curl -I https://你的域名/terms.html
curl -I https://你的域名/acceptable-use.html
curl -I https://你的域名/support.html
curl -I https://你的域名/assets/paprika/bass-fish-9bca3b.glb
```

浏览器检查：

- 首页、鱼塘、农场、农田、灶房都能打开；
- 完成 2 道菜后，首页开始会跳转解锁页；
- 解锁页显示 `2 / 2`，Creem 未配置时按钮禁用；
- 首页页脚/场景菜单里的价格、条款、隐私、退款、AUP、支持链接可用；
- 手机端和五种语言正常；
- 控制台无 404。

## 6. 支付回调（Creem 通过后）

上线前不要用 `?paid=1` 解锁。流程应是：

1. Creem 后台成功跳转：
   ```text
   https://你的域名/unlock.html?status=success&checkout_id={checkout_id}
   ```
2. 部署一个后端接口，使用 Creem API/Webhook 校验：
   - checkout 已支付；
   - 金额 $10、币种 USD、产品正确；
   - checkout ID 未被重复使用。
3. 后端把解锁记录与浏览器 fingerprint 绑定，返回：
   ```json
   { "unlocked": true }
   ```
4. 前端收到后才写入本地解锁状态。

详见仓库根目录 `CREEM_INTEGRATION.md`。

## 7. 回滚

保留上一版 `dist/`：

```bash
sudo mv /var/www/chinesefood /var/www/chinesefood.previous
sudo rsync -a /path/to/previous-dist/ /var/www/chinesefood/
sudo nginx -t && sudo systemctl reload nginx
```

## 8. 注意

- 不要把 `node_modules`、`.git`、源码目录放进 Web root。
- 不要用 `vite preview` 或 `npm run dev` 对外提供服务。
- 当前 Nginx 是纯静态托管；支付校验后端需要另外部署。
- 游戏渲染依赖玩家浏览器 WebGL；服务器不需要 GPU。
