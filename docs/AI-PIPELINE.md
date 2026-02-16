# AI Video Generation Pipeline

## Overview
Automated system for converting text prompts into video clips using multiple AI providers.

## Providers

### Primary: Runway Gen-4
- **Best for:** High quality, consistent motion
- **Cost:** ~$0.50-2.00 per generation
- **Speed:** 2-5 minutes
- **API:** https://runwayml.com/api/

### Backup: Kling AI
- **Best for:** Fast generation, good motion
- **Cost:** ~$0.30-1.00 per generation
- **Speed:** 1-3 minutes
- **API:** https://klingai.com/

### Budget: Luma Dream Machine
- **Best for:** Cost-effective, decent quality
- **Cost:** ~$0.10-0.30 per generation
- **Speed:** 30 seconds - 2 minutes
- **API:** https://lumalabs.ai/dream-machine

## Pipeline Flow

```
Prompt Submission
       ↓
[Queue System]
       ↓
Provider Selection (based on budget/quality)
       ↓
AI Generation
       ↓
Quality Check (automated + human)
       ↓
IPFS Upload
       ↓
Database Update
       ↓
Voting Gallery
```

## Implementation

### Phase 1: Manual (MVP)
- Submitted prompts go to admin queue
- Admin manually runs AI generation
- Uploads to IPFS
- Updates database

### Phase 2: Semi-Automated
- API integration with Runway
- Automated generation on schedule
- Human approval before publishing

### Phase 3: Fully Automated
- Real-time generation
- Automated quality scoring
- Auto-reject low quality

## Storage

### IPFS
- Clips stored on IPFS for permanence
- Gateway: Pinata or NFT.Storage
- CIDs stored on-chain

### CDN
- Fast playback via Cloudflare or similar
- Cache popular clips

## Cost Estimation

Per Round (50 clips):
- Runway (primary): 40 clips × $1 = $40
- Kling (backup): 10 clips × $0.50 = $5
- IPFS: $5
- **Total: ~$50 per round**

Per Season (8 rounds):
- **Total: ~$400**

## Revenue to Cover Costs

- Treasury fees from burns
- Scene NFT sales
- Sponsorships

## Technical Requirements

```python
# Pseudo-code for generation
async def generate_clip(prompt: str, provider: str) -> str:
    if provider == "runway":
        result = await runway.generate(prompt, duration=4)
    elif provider == "kling":
        result = await kling.generate(prompt, duration=4)
    elif provider == "luma":
        result = await luma.generate(prompt, duration=4)
    
    # Upload to IPFS
    cid = await ipfs.upload(result.video)
    return cid
```

## Quality Guidelines

### Automated Checks
- Resolution (min 720p)
- Duration (3-5 seconds)
- No explicit content (AI safety filter)

### Human Curation
- Relevance to theme
- Visual coherence
- Entertainment value

## Future Enhancements

- AI transitions between clips
- Style consistency across scenes
- Character consistency (face preservation)
- Voice/audio generation
