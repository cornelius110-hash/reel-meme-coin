// $REEL Token Configuration
// For use in webapp and contracts

export const REEL_TOKEN = {
  name: "$REEL",
  symbol: "REEL",
  decimals: 9,
  
  // Tokenomics
  initialSupply: 1_000_000_000, // 1 billion
  
  // Fees
  burnRate: 0.02, // 2% burn on transfer
  treasuryFee: 0.05, // 5% on submissions
  voteFee: 0.01, // 1% on votes
  
  // Submission costs
  promptSubmission: 10_000, // 10K REEL
  voteCost: 100, // 100 REEL
  priorityQueue: 25_000, // 25K REEL
  
  // Round settings
  lotterySlots: 40,
  prioritySlots: 10,
  roundDurationDays: 7,
};

export const REEL_ADDRESSES = {
  // Mainnet (to be deployed)
  mainnet: {
    token: null,
    submission: null,
    voting: null,
    treasury: null,
  },
  // Devnet (testing)
  devnet: {
    token: null,
    submission: null,
    voting: null,
    treasury: null,
  },
};

// Pump.fun launch config
export const PUMP_FUN_CONFIG = {
  initialLiquidity: 10, // SOL
  targetMarketCap: 100_000, // $100K for Raydium migration
};
