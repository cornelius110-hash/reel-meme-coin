# $REEL Deployment Guide

## Overview
This guide covers deploying the $REEL smart contracts and webapp from local development to production.

---

## Prerequisites

### Required Tools
```bash
# Solana CLI
curl --proto '=https' --tlsv1.2 -sSfL https://solana-install.solana.workers.dev | bash

# Anchor Framework
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install latest
avm use latest

# Node.js (v18+)
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Yarn
npm install -g yarn
```

### Verify Installation
```bash
solana --version      # Should show 1.17.x or higher
anchor --version      # Should show 0.29.x or higher
node --version        # Should show v18.x or higher
```

---

## Phase 1: Deploy Smart Contracts

### 1.1 Setup Solana CLI

```bash
# Set to devnet for testing
solana config set --url devnet

# Or mainnet-beta for production
solana config set --url mainnet-beta

# Create/verify keypair
solana-keygen new --outfile ~/.config/solana/id.json
# OR recover existing
solana-keygen recover --outfile ~/.config/solana/id.json

# Check balance
solana balance
```

### 1.2 Build Contracts

```bash
cd /root/.openclaw/workspace/reel-meme-coin/contracts

# Install dependencies
yarn install

# Build all programs
anchor build

# Verify build
ls -la target/deploy/
```

### 1.3 Deploy to Devnet (Testing)

```bash
# Get devnet SOL
solana airdrop 2

# Deploy programs
anchor deploy --provider.cluster devnet

# Save deployed addresses
echo "Programs deployed to devnet"
grep -r "declare_id!" programs/*/src/lib.rs
```

### 1.4 Deploy to Mainnet (Production)

```bash
# Switch to mainnet
solana config set --url mainnet-beta

# Ensure you have SOL for deployment (~0.5 SOL per program)
solana balance

# Deploy
anchor deploy --provider.cluster mainnet-beta

# Verify deployment
solana program show <PROGRAM_ID>
```

### 1.5 Initialize Contracts

```bash
# Run initialization scripts
anchor run initialize --provider.cluster devnet

# Or mainnet
anchor run initialize --provider.cluster mainnet-beta
```

---

## Phase 2: Deploy Webapp

### 2.1 Environment Setup

```bash
cd /root/.openclaw/workspace/reel-meme-coin/webapp

# Create env file
cat > .env.local << 'EOF'
# Network
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC=https://api.devnet.solana.com

# Program IDs (update after deployment)
NEXT_PUBLIC_REEL_TOKEN_PROGRAM=<TOKEN_PROGRAM_ID>
NEXT_PUBLIC_REEL_SUBMISSION_PROGRAM=<SUBMISSION_PROGRAM_ID>
NEXT_PUBLIC_REEL_VOTING_PROGRAM=<VOTING_PROGRAM_ID>
NEXT_PUBLIC_REEL_TREASURY_PROGRAM=<TREASURY_PROGRAM_ID>

# Token Mint (after creating token)
NEXT_PUBLIC_REEL_TOKEN_MINT=<TOKEN_MINT_ADDRESS>

# IPFS (for video storage)
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud/ipfs/
EOF
```

### 2.2 Build & Test Locally

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build
```

### 2.3 Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod

# Or with environment variables
vercel --prod -e NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
```

### 2.4 Configure Custom Domain (Optional)

```bash
# In Vercel dashboard or CLI
vercel domains add reel.movie

# Update DNS records as instructed
```

---

## Phase 3: Token Launch (Pump.fun)

### 3.1 Create Token Metadata

```bash
# Create metadata JSON
cat > token-metadata.json << 'EOF'
{
  "name": "$REEL",
  "symbol": "REEL",
  "description": "Burn tokens. Make reels. This is REEL. A collaborative AI-generated movie powered by community.",
  "image": "https://your-cdn.com/reel-logo.png",
  "attributes": [
    {
      "trait_type": "Category",
      "value": "Meme"
    },
    {
      "trait_type": "Utility",
      "value": "Content Creation"
    }
  ],
  "properties": {
    "files": [
      {
        "uri": "https://your-cdn.com/reel-logo.png",
        "type": "image/png"
      }
    ]
  }
}
EOF

# Upload to IPFS (using Pinata or similar)
curl -X POST \
  -F "file=@token-metadata.json" \
  -F "pinataMetadata={\"name\":\"REEL-metadata\"}" \
  https://api.pinata.cloud/pinning/pinFileToIPFS
```

### 3.2 Launch on Pump.fun

1. Go to https://pump.fun
2. Connect wallet (Phantom/Solflare)
3. Click "Create Token"
4. Fill in:
   - Name: $REEL
   - Symbol: REEL
   - Description: Burn tokens. Make reels. This is REEL.
   - Image: Upload logo
   - Initial liquidity: 10 SOL (or your amount)
5. Click "Create"
6. Save the token mint address

### 3.3 Post-Launch Actions

```bash
# Update webapp with real token mint
echo "NEXT_PUBLIC_REEL_TOKEN_MINT=<PUMP_FUN_MINT>" >> .env.local

# Redeploy webapp
vercel --prod

# Verify token on Solscan
open https://solscan.io/token/<MINT_ADDRESS>
```

---

## Phase 4: Post-Deployment Verification

### 4.1 Contract Verification

```bash
# Verify each program
solana program show <PROGRAM_ID> --url mainnet-beta

# Check program logs
solana logs <PROGRAM_ID>
```

### 4.2 Webapp Testing

```bash
# Run E2E tests
npm run test:e2e

# Check all pages load
curl -s https://reel.movie | head -20
```

### 4.3 Token Verification

- [ ] Token visible on Solscan
- [ ] Metadata displays correctly
- [ ] Holders can see token in wallet
- [ ] Transfer works
- [ ] Burn mechanism works

---

## Phase 5: Monitoring & Maintenance

### 5.1 Setup Monitoring

```bash
# Install Solana watch tool
cargo install solana-watchtower

# Monitor program health
solana-watchtower \
  --url https://api.mainnet-beta.solana.com \
  --validator-identity <PROGRAM_ID>
```

### 5.2 Backup Critical Data

```bash
# Backup program IDs
cat > deployed-addresses.txt << 'EOF'
Network: mainnet-beta
Date: $(date)

REEL Token: <MINT>
Submission Program: <ID>
Voting Program: <ID>
Treasury Program: <ID>
EOF

# Store securely
gpg -c deployed-addresses.txt
```

---

## Troubleshooting

### Common Issues

**Issue:** `insufficient funds for rent`
```bash
# Solution: Airdrop more SOL
solana airdrop 2
```

**Issue:** `Program failed to deploy`
```bash
# Solution: Check program size
solana program show --buffers
# Close old buffers
solana program close --buffers
```

**Issue:** `Transaction simulation failed`
```bash
# Solution: Check program logs
solana logs --url devnet
```

---

## Checklist

### Pre-Deployment
- [ ] Contracts tested on devnet
- [ ] Webapp tested locally
- [ ] Token metadata ready
- [ ] Domain configured
- [ ] Social media ready

### Deployment Day
- [ ] Deploy contracts to mainnet
- [ ] Verify on Solscan
- [ ] Deploy webapp to Vercel
- [ ] Launch on Pump.fun
- [ ] Update all env vars
- [ ] Test buy/sell flow
- [ ] Announce on Twitter

### Post-Deployment
- [ ] Monitor for 24 hours
- [ ] First round begins
- [ ] Community engagement
- [ ] Track metrics

---

## Support

- **Solana Docs:** https://docs.solana.com
- **Anchor Docs:** https://book.anchor-lang.com
- **Pump.fun:** https://pump.fun
- **Vercel Docs:** https://vercel.com/docs
