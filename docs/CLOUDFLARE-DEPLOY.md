# Cloudflare Pages Deployment Guide for $REEL

## Quick Deploy

### Option 1: Wrangler CLI (Recommended)

```bash
# Install Wrangler
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Deploy the dist folder
cd /root/.openclaw/workspace/reel-meme-coin/webapp
wrangler pages deploy dist --project-name=reel-meme-coin
```

### Option 2: Drag & Drop (Easiest)

1. Go to https://dash.cloudflare.com
2. Navigate to **Pages** → **Create a project**
3. Choose **Upload assets**
4. Drag the `dist/` folder from:
   `/root/.openclaw/workspace/reel-meme-coin/webapp/dist`
5. Project name: `reel-movie` or `reel-meme-coin`
6. Deploy!

### Option 3: Git Integration (Auto-deploy)

1. Push code to GitHub:
```bash
cd /root/.openclaw/workspace/reel-meme-coin
git init
git add .
git commit -m "Initial $REEL commit"
git remote add origin https://github.com/YOUR_USERNAME/reel-meme-coin.git
git push -u origin main
```

2. In Cloudflare Dashboard:
   - Pages → Create a project → Connect to Git
   - Select your GitHub repo
   - Build settings:
     - Build command: `cd webapp && npm run build`
     - Build output: `webapp/dist`
   - Deploy

---

## Build Configuration

### wrangler.toml (create in webapp/)

```toml
name = "reel-meme-coin"
compatibility_date = "2024-01-01"

[build]
command = "npm run build"
output_dir = "dist"
```

### Environment Variables (in Cloudflare Dashboard)

Set these in Pages → Settings → Environment variables:

```
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_SOLANA_RPC=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_REEL_TOKEN_MINT=<YOUR_TOKEN_MINT>
```

---

## Custom Domain

1. In Cloudflare Pages dashboard, go to **Custom domains**
2. Click **Set up a custom domain**
3. Enter: `reel.movie` (or your domain)
4. Follow DNS instructions
5. Enable HTTPS (automatic)

---

## Post-Deployment Checklist

- [ ] Site loads at https://reel-meme-coin.pages.dev
- [ ] All pages accessible (/round, /vote, /submit, etc.)
- [ ] Mobile responsive
- [ ] Custom domain configured (optional)
- [ ] Analytics enabled (Cloudflare Web Analytics)

---

## Updating the Site

### Manual Update:
```bash
cd webapp
npm run build
wrangler pages deploy dist --project-name=reel-meme-coin
```

### Git Auto-deploy:
Just push to GitHub:
```bash
git add .
git commit -m "Update: new feature"
git push
```
Cloudflare will auto-build and deploy.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Build fails | Check `dist/` folder exists after `npm run build` |
| 404 errors | Ensure `trailingSlash: true` in next.config.mjs |
| Assets not loading | Check `_next/static/` paths are correct |
| Custom domain not working | Verify DNS records in Cloudflare |

---

## Cost

Cloudflare Pages: **FREE**
- Unlimited requests
- Unlimited bandwidth
- 500 builds per month
- Perfect for $REEL!
