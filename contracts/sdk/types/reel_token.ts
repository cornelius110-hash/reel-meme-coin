export type ReelToken = {
  version: "1.0.0";
  name: "reel_token";
  instructions: [
    {
      name: "initialize";
      accounts: [
        { name: "tokenConfig"; isMut: true; isSigner: false };
        { name: "mint"; isMut: true; isSigner: false };
        { name: "mintAuthority"; isMut: false; isSigner: false };
        { name: "authority"; isMut: true; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "mintInitialSupply";
      accounts: [
        { name: "tokenConfig"; isMut: false; isSigner: false };
        { name: "mint"; isMut: true; isSigner: false };
        { name: "mintAuthority"; isMut: false; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "transferWithBurn";
      accounts: [
        { name: "tokenConfig"; isMut: true; isSigner: false };
        { name: "mint"; isMut: true; isSigner: false };
        { name: "from"; isMut: true; isSigner: false };
        { name: "to"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "burn";
      accounts: [
        { name: "tokenConfig"; isMut: true; isSigner: false };
        { name: "mint"; isMut: true; isSigner: false };
        { name: "tokenAccount"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
      ];
      args: [{ name: "amount"; type: "u64" }];
    },
    {
      name: "updateBurnRate";
      accounts: [
        { name: "tokenConfig"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [{ name: "newBurnBps"; type: "u16" }];
    },
    {
      name: "toggleTransferTax";
      accounts: [
        { name: "tokenConfig"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [];
    }
  ];
  accounts: [
    {
      name: "tokenConfig";
      type: {
        kind: "struct";
        fields: [
          { name: "authority"; type: "publicKey" };
          { name: "mint"; type: "publicKey" };
          { name: "burnBps"; type: "u16" };
          { name: "totalBurned"; type: "u64" };
          { name: "transferTaxEnabled"; type: "bool" };
        ];
      };
    }
  ];
  errors: [
    { code: 6000; name: "Unauthorized"; msg: "Unauthorized access" };
    { code: 6001; name: "InvalidBurnRate"; msg: "Invalid burn rate" };
    { code: 6002; name: "InsufficientBalance"; msg: "Insufficient balance" };
  ];
};
