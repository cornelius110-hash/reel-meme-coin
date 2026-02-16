# $REEL Smart Contract Architecture

## Overview
4 interconnected programs on Solana, built with Anchor framework.

---

## Program Structure

```
contracts/
├── programs/
│   ├── reel_token/       # SPL token with deflationary mechanics
│   ├── reel_submission/  # Prompt submission & lottery
│   ├── reel_voting/      # Quadratic voting system
│   └── reel_treasury/    # Fee collection & management
```

---

## 1. reel_token

**Purpose:** Custom SPL token with automatic burn on transfers

**Key Features:**
- 2% burn on every transfer (configurable)
- Initial supply: 1B $REEL (9 decimals)
- Authority can update burn rate (max 10%)
- Toggle transfer tax on/off
- Tracks total burned

**Instructions:**
| Instruction | Purpose |
|-------------|---------|
| `initialize` | Create token mint & config |
| `mint_initial_supply` | Distribute to treasury |
| `transfer_with_burn` | Transfer with 2% burn |
| `burn` | Manual token burn |
| `update_burn_rate` | Change burn % |
| `toggle_transfer_tax` | Enable/disable burn |

**Accounts:**
- `TokenConfig` — Stores burn rate, total burned, authority

---

## 2. reel_submission

**Purpose:** Handle prompt submissions, lottery selection, fees

**Key Features:**
- 10K $REEL to submit prompt
- 25K $REEL for priority queue skip
- 40 lottery slots + 10 priority slots per round
- Weighted lottery: √(holdings) × time-held
- Anti-whale: Recent winners have weight halved

**Instructions:**
| Instruction | Purpose |
|-------------|---------|
| `initialize_round` | Start new 7-day round |
| `enter_lottery` | Stake tokens to enter |
| `select_winners` | Run weighted lottery |
| `submit_prompt` | Submit with 10K burn |
| `priority_submit` | Skip queue with 25K burn |
| `close_round` | End round, distribute |

**Accounts:**
- `Round` — Round state, theme, timing
- `LotteryEntry` — User's lottery entry
- `Submission` — Prompt + metadata

---

## 3. reel_voting

**Purpose:** Quadratic voting on submitted clips

**Key Features:**
- 100 $REEL per vote
- Voting power = √(tokens spent)
- Prevents whale dominance
- Real-time tally
- Vote reveals after round ends

**Instructions:**
| Instruction | Purpose |
|-------------|---------|
| `initialize_voting` | Setup voting for round |
| `cast_vote` | Vote on a clip |
| `finalize_voting` | Calculate winners |
| `claim_rewards` | Distribute to winners |

**Accounts:**
- `VotingRound` — Voting state
- `Vote` — Individual vote record
- `VoteTally` — Running totals

**Math:**
```
voting_power = sqrt(tokens_spent)
// Example:
// 100 tokens = 10 power
// 10,000 tokens = 100 power (not 10,000)
```

---

## 4. reel_treasury

**Purpose:** Collect and manage fees

**Key Features:**
- 5% fee on prompt submissions
- 1% fee on votes
- Treasury can fund AI generation
- Transparent accounting
- Authority can withdraw for operations

**Instructions:**
| Instruction | Purpose |
|-------------|---------|
| `initialize` | Create treasury |
| `deposit` | Receive fees |
| `withdraw_ai_budget` | Fund AI generation |
| `withdraw_operations` | Team/ops expenses |
| `update_authority` | Change admin |

**Accounts:**
- `Treasury` — Balance, authority, history

---

## Interaction Flow

```
User burns 10K $REEL
       ↓
reel_token::burn (2% tax)
       ↓
reel_submission::submit_prompt
       ↓
5% fee → reel_treasury::deposit
       ↓
AI generates clip
       ↓
User votes with 100 $REEL
       ↓
reel_voting::cast_vote
       ↓
1% fee → reel_treasury::deposit
       ↓
Winners selected
       ↓
Scene NFT minted
```

---

## Security Features

| Feature | Implementation |
|---------|----------------|
| Reentrancy protection | Anchor's default checks |
| Authority verification | `has_one` constraints |
| Integer overflow | Checked arithmetic |
| PDA seeds | Unique per account type |
| Access control | Role-based (authority vs user) |

---

## Deployment Addresses

### Devnet
| Program | Address |
|---------|---------|
| reel_token | TBD |
| reel_submission | TBD |
| reel_voting | TBD |
| reel_treasury | TBD |

### Mainnet
| Program | Address |
|---------|---------|
| reel_token | TBD |
| reel_submission | TBD |
| reel_voting | TBD |
| reel_treasury | TBD |

---

## Upgrade Path

All programs use `upgradeable-loader`:
```bash
# Deploy upgrade
solana program deploy --program-id <PROGRAM_ID> target/deploy/<program>.so

# Verify
solana program show <PROGRAM_ID>
```

**Authority:** Multi-sig recommended for production

---

## Testing

```bash
cd contracts

# Run all tests
anchor test

# Test specific program
anchor test --filter reel_token

# With logs
anchor test -- --nocapture
```

---

## Gas Costs (Estimated)

| Operation | SOL Cost |
|-----------|----------|
| Initialize token | ~0.005 |
| Transfer with burn | ~0.0005 |
| Submit prompt | ~0.001 |
| Cast vote | ~0.0008 |
| Lottery selection | ~0.003 |

---

## Audit Checklist

- [ ] Reentrancy vulnerabilities
- [ ] Integer overflow/underflow
- [ ] Access control bypass
- [ ] PDA collision attacks
- [ ] Account validation
- [ ] CPI safety
- [ ] Authority key management
