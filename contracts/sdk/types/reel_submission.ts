export type ReelSubmission = {
  version: "1.0.0";
  name: "reel_submission";
  instructions: [
    {
      name: "initialize";
      accounts: [
        { name: "submissionState"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: false; isSigner: false };
        { name: "treasury"; isMut: false; isSigner: false };
        { name: "authority"; isMut: true; isSigner: true };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "enterLottery";
      accounts: [
        { name: "submissionState"; isMut: false; isSigner: false };
        { name: "lotteryEntry"; isMut: true; isSigner: false };
        { name: "roundStats"; isMut: true; isSigner: false };
        { name: "userTokenAccount"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: true; isSigner: false };
        { name: "user"; isMut: true; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "enterPriority";
      accounts: [
        { name: "submissionState"; isMut: false; isSigner: false };
        { name: "lotteryEntry"; isMut: true; isSigner: false };
        { name: "roundStats"; isMut: true; isSigner: false };
        { name: "userTokenAccount"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: true; isSigner: false };
        { name: "user"; isMut: true; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "submitPrompt";
      accounts: [
        { name: "submissionState"; isMut: false; isSigner: false };
        { name: "lotteryEntry"; isMut: true; isSigner: false };
        { name: "submission"; isMut: true; isSigner: false };
        { name: "user"; isMut: true; isSigner: true };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [
        { name: "promptHash"; type: { array: ["u8", 32] } };
        { name: "metadataUri"; type: "string" };
      ];
    },
    {
      name: "selectWinners";
      accounts: [
        { name: "submissionState"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [{ name: "winners"; type: { vec: "publicKey" } }];
    },
    {
      name: "startNewRound";
      accounts: [
        { name: "submissionState"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [];
    },
    {
      name: "updateCosts";
      accounts: [
        { name: "submissionState"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [
        { name: "submissionCost"; type: "u64" };
        { name: "priorityCost"; type: "u64" };
      ];
    }
  ];
  accounts: [
    {
      name: "submissionState";
      type: {
        kind: "struct";
        fields: [
          { name: "authority"; type: "publicKey" };
          { name: "tokenMint"; type: "publicKey" };
          { name: "treasury"; type: "publicKey" };
          { name: "currentRound"; type: "u32" };
          { name: "submissionCost"; type: "u64" };
          { name: "priorityCost"; type: "u64" };
          { name: "lotterySlots"; type: "u8" };
          { name: "prioritySlots"; type: "u8" };
          { name: "roundStartTime"; type: "i64" };
          { name: "bump"; type: "u8" };
        ];
      };
    },
    {
      name: "lotteryEntry";
      type: {
        kind: "struct";
        fields: [
          { name: "user"; type: "publicKey" };
          { name: "round"; type: "u32" };
          { name: "votingWeight"; type: "u64" };
          { name: "entered"; type: "bool" };
          { name: "isPriority"; type: "bool" };
          { name: "selected"; type: "bool" };
          { name: "submitted"; type: "bool" };
          { name: "entryTime"; type: "i64" };
          { name: "firstHoldingTime"; type: "i64" };
        ];
      };
    },
    {
      name: "roundStats";
      type: {
        kind: "struct";
        fields: [
          { name: "round"; type: "u32" };
          { name: "totalEntries"; type: "u32" };
          { name: "priorityEntries"; type: "u32" };
          { name: "totalBurned"; type: "u64" };
        ];
      };
    },
    {
      name: "submission";
      type: {
        kind: "struct";
        fields: [
          { name: "user"; type: "publicKey" };
          { name: "round"; type: "u32" };
          { name: "promptHash"; type: { array: ["u8", 32] } };
          { name: "metadataUri"; type: "string" };
          { name: "timestamp"; type: "i64" };
          { name: "votes"; type: "u32" };
          { name: "votingPower"; type: "u64" };
        ];
      };
    }
  ];
  errors: [
    { code: 6000; name: "Unauthorized"; msg: "Unauthorized access" };
    { code: 6001; name: "RoundEnded"; msg: "Round has ended" };
    { code: 6002; name: "RoundNotEnded"; msg: "Round has not ended yet" };
    { code: 6003; name: "AlreadyEntered"; msg: "Already entered this round" };
    { code: 6004; name: "InsufficientTokens"; msg: "Insufficient token balance" };
    { code: 6005; name: "PrioritySlotsFull"; msg: "Priority slots are full" };
    { code: 6006; name: "NotSelected"; msg: "Not selected for submission" };
    { code: 6007; name: "AlreadySubmitted"; msg: "Already submitted" };
    { code: 6008; name: "MetadataTooLong"; msg: "Metadata URI too long" };
    { code: 6009; name: "TooManyWinners"; msg: "Too many winners selected" };
  ];
};
