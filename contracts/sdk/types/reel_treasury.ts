export type ReelTreasury = {
  version: "1.0.0";
  name: "reel_treasury";
  instructions: [
    {
      name: "initialize";
      accounts: [
        { name: "treasury"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: false; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "authority"; isMut: true; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "collectSubmissionFee";
      accounts: [
        { name: "treasury"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "fromTokenAccount"; isMut: true; isSigner: false };
        { name: "payer"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "collectVotingFee";
      accounts: [
        { name: "treasury"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "fromTokenAccount"; isMut: true; isSigner: false };
        { name: "payer"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "distribute";
      accounts: [
        { name: "treasury"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "recipient"; isMut: false; isSigner: false };
        { name: "recipientTokenAccount"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "updateFees";
      accounts: [
        { name: "treasury"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [
        { name: "submissionFeeBps"; type: "u16" };
        { name: "votingFeeBps"; type: "u16" };
      ];
    },
    {
      name: "getBalance";
      accounts: [
        { name: "treasury"; isMut: false; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: false; isSigner: false };
      ];
      args: [];
      returns: "u64";
    }
  ];
  accounts: [
    {
      name: "treasury";
      type: {
        kind: "struct";
        fields: [
          { name: "authority"; type: "publicKey" };
          { name: "tokenMint"; type: "publicKey" };
          { name: "totalFeesCollected"; type: "u64" };
          { name: "totalDistributed"; type: "u64" };
          { name: "submissionFeeBps"; type: "u16" };
          { name: "votingFeeBps"; type: "u16" };
          { name: "bump"; type: "u8" };
        ];
      };
    }
  ];
  errors: [
    { code: 6000; name: "Unauthorized"; msg: "Unauthorized access" };
    { code: 6001; name: "InvalidFeeRate"; msg: "Invalid fee rate" };
    { code: 6002; name: "InvalidRecipient"; msg: "Invalid recipient" };
    { code: 6003; name: "InsufficientBalance"; msg: "Insufficient treasury balance" };
  ];
};
