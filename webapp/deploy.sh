#!/bin/bash
# $REEL Cloudflare Pages Deployment Script

echo "🎬 Deploying $REEL to Cloudflare Pages..."

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "Installing Wrangler..."
    npm install -g wrangler
fi

# Check if logged in
if ! wrangler whoami &> /dev/null; then
    echo "Please login to Cloudflare:"
    wrangler login
fi

# Deploy
echo "Deploying dist folder..."
cd "$(dirname "$0")"
wrangler pages deploy dist --project-name=reel-meme-coin

echo "✅ Deployment complete!"
echo "Your site should be live at: https://reel-meme-coin.pages.dev"
