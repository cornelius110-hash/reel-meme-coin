# $REEL Meme Coin Smart Contracts

**Burn tokens. Make reels. This is REEL.**

A collaborative AI-generated movie platform where token holders burn $REEL to submit video prompts and vote on which clips make the final cut.

## Overview

This repository contains the Solana smart contracts for the $REEL meme coin ecosystem, built with the Anchor framework.

### Contracts

1. **Token Contract (`reel_token`)** - SPL Token with burn functionality
   - 2% burn on every transfer
   - Configurable burn rate
   - Total burned tracking

2. **Submission Contract (`reel_submission`)** - Handles prompt entries, lottery selection, and burn mechanics
   - 10,000 $REEL to enter lottery
   - 25,000 $REEL for priority queue skip
   - 40 lottery slots + 10 priority slots per round
   - Weighted lottery based on holdings and time held

3. **Voting Contract (`reel_voting`)** - Quadratic voting implementation
   - 100 $REEL per vote
   - Quadratic voting: voting power = √($REEL held)
   - Prevents whale dominance while rewarding holders

4. **Treasury Contract (`reel_treasury`)** - Fee collection and management
   - 5% treasury fee on submissions
   - 1% treasury fee on votes
   - Distribute funds to development, marketing, operations

## Quick Start

### Prerequisites

- [Rust](https://rustup.rs/)
- [Solana CLI](https://docs.solana.com/cli/install-solana-cli-tools)
- [Anchor](https://www.anchor-lang.com/docs/installation)
- Node.js 16+

### Installation

```bash
# Install dependencies
yarn install

# Build the programs
anchor build

# Run tests
anchor test
```

### Project Structure

```
.
├── Anchor.toml          # Anchor configuration
├── Cargo.toml           # Workspace configuration
├── package.json         # Node dependencies
├── tsconfig.json        # TypeScript configuration
├── programs/            # Smart contracts
│   ├── reel_token/      # Token contract
│   ├── reel_submission/ # Submission contract
│   ├── reel_voting/     # Voting contract
│   └── reel_treasury/   # Treasury contract
├── sdk/                 # TypeScript SDK
│   ├── src/
│   │   ├── token.ts
│   │   ├── submission.ts
│   │   ├── voting.ts
│   │   ├── treasury.ts
│   │   └── index.ts
│   └── types/           # Type definitions
│       ├── reel_token.ts
│       ├── reel_submission.ts
│       ├── reel_voting.ts
│       └── reel_treasury.ts
└── tests/               # Test files
    ├── reel_token.ts
    ├── reel_submission.ts
    ├── reel_voting.ts
    └── reel_treasury.ts
```

## Usage

### Token Contract

```typescript
import { ReelTokenSDK } from './sdk/src';

// Initialize token
await reelTokenSDK.initialize();

// Transfer with burn (2% automatic burn)
await reelTokenSDK.transferWithBurn(fromAccount, toAccount, amount);

// Burn tokens
await reelTokenSDK.burn(tokenAccount, amount);

// Update burn rate (authority only)
await reelTokenSDK.updateBurnRate(300); // 3%
```

### Submission Contract

```typescript
import { ReelSubmissionSDK } from './sdk/src';

// Initialize submission system
await submissionSDK.initialize(tokenMint, treasury);

// Enter lottery (burns 10,000 $REEL)
await submissionSDK.enterLottery(userTokenAccount, treasuryTokenAccount, tokenMint);

// Enter priority queue (burns 25,000 $REEL)
await submissionSDK.enterPriority(userTokenAccount, treasuryTokenAccount, tokenMint);

// Submit prompt (if selected)
const promptHash = Buffer.from(/* 32 bytes */);
await submissionSDK.submitPrompt(promptHash, 'https://arweave.net/metadata');

// Start new round (authority only)
await submissionSDK.startNewRound();
```

### Voting Contract

```typescript
import { ReelVotingSDK } from './sdk/src';

// Initialize voting system
await votingSDK.initialize(tokenMint, treasury);

// Start voting for a round
await votingSDK.startVoting(roundNumber, submissionAccounts);

// Cast votes with quadratic voting
const votes = [
  { submissionId: submission1, tokens: new BN(1000_000_000_000) },
  { submissionId: submission2, tokens: new BN(500_000_000_000) },
];
await votingSDK.castVote(votes, userTokenAccount, treasuryTokenAccount, tokenMint);

// End voting (authority only)
await votingSDK.endVoting(roundNumber);
```

### Treasury Contract

```typescript
import { ReelTreasurySDK } from './sdk/src';

// Initialize treasury
await treasurySDK.initialize(tokenMint);

// Collect fees (called internally by other contracts)
await treasurySDK.collectSubmissionFee(fromAccount, amount);
await treasurySDK.collectVotingFee(fromAccount, amount);

// Distribute funds (authority only)
await treasurySDK.distribute(recipient, recipientTokenAccount, amount);

// Update fee rates (authority only)
await treasurySDK.updateFees(500, 100); // 5%, 1%
```

## Tokenomics

### Initial Distribution

| Allocation | Percentage | Amount |
|------------|------------|--------|
| Public Sale | 60% | 600M $REEL |
| Treasury | 20% | 200M $REEL |
| Team | 15% | 150M $REEL |
| Advisors | 5% | 50M $REEL |

### Fees & Burns

- **Transfer Tax**: 2% burn on every transfer
- **Submission Fee**: 10,000 $REEL (5% to treasury, 95% burned)
- **Priority Fee**: 25,000 $REEL (5% to treasury, 95% burned)
- **Voting Fee**: 100 $REEL per vote (1% to treasury, 99% burned)

### Supply Dynamics

- **Initial Supply**: 1,000,000,000 $REEL
- **Deflationary**: Burns from usage + transfer tax
- **Target**: 30-50% burned after Season 1

## Testing

```bash
# Run all tests
anchor test

# Run specific test file
anchor test --grep "reel_token"

# Run with verbose output
anchor test -- --reporter spec
```

## Deployment

### Localnet

```bash
anchor localnet
```

### Devnet

```bash
anchor deploy --provider.cluster devnet
```

### Mainnet

```bash
anchor deploy --provider.cluster mainnet
```

## Security

- All contracts use PDA (Program Derived Addresses) for deterministic account addresses
- Authority checks on admin functions
- Overflow protection with checked arithmetic
- Reentrancy protection through proper account validation

## License

MIT

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Contact

- Website: https://reelcoin.io
- Twitter: https://twitter.com/reelcoin
- Discord: https://discord.gg/reelcoin
