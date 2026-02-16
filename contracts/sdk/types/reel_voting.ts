export type ReelVoting = {
  version: "1.0.0";
  name: "reel_voting";
  instructions: [
    {
      name: "initialize";
      accounts: [
        { name: "votingState"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: false; isSigner: false };
        { name: "treasury"; isMut: false; isSigner: false };
        { name: "authority"; isMut: true; isSigner: true };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [];
    },
    {
      name: "startVoting";
      accounts: [
        { name: "votingState"; isMut: false; isSigner: false };
        { name: "votingRound"; isMut: true; isSigner: false };
        { name: "authority"; isMut: true; isSigner: true };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [
        { name: "round"; type: "u32" };
        { name: "submissionAccounts"; type: { vec: "publicKey" } };
      ];
    },
    {
      name: "castVote";
      accounts: [
        { name: "votingState"; isMut: false; isSigner: false };
        { name: "votingRound"; isMut: true; isSigner: false };
        { name: "userVote"; isMut: true; isSigner: false };
        { name: "userTokenAccount"; isMut: true; isSigner: false };
        { name: "treasuryTokenAccount"; isMut: true; isSigner: false };
        { name: "tokenMint"; isMut: false; isSigner: false };
        { name: "user"; isMut: true; isSigner: true };
        { name: "tokenProgram"; isMut: false; isSigner: false };
        { name: "systemProgram"; isMut: false; isSigner: false };
        { name: "rent"; isMut: false; isSigner: false };
      ];
      args: [
        {
          name: "votes";
          type: {
            vec: {
              defined: {
                name: "VoteAllocation";
              };
            };
          };
        };
      ];
    },
    {
      name: "endVoting";
      accounts: [
        { name: "votingState"; isMut: false; isSigner: false };
        { name: "votingRound"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [];
    },
    {
      name: "recordResults";
      accounts: [
        { name: "votingState"; isMut: false; isSigner: false };
        { name: "votingRound"; isMut: false; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [
        {
          name: "results";
          type: {
            vec: {
              defined: {
                name: "SubmissionResult";
              };
            };
          };
        };
      ];
    },
    {
      name: "updateParams";
      accounts: [
        { name: "votingState"; isMut: true; isSigner: false };
        { name: "authority"; isMut: false; isSigner: true };
      ];
      args: [
        { name: "voteCost"; type: "u64" };
        { name: "votingDuration"; type: "i64" };
      ];
    },
    {
      name: "getResults";
      accounts: [
        { name: "votingState"; isMut: false; isSigner: false };
        { name: "votingRound"; isMut: false; isSigner: false };
      ];
      args: [];
      returns: {
        defined: {
          name: "VotingRound";
        };
      };
    }
  ];
  accounts: [
    {
      name: "votingState";
      type: {
        kind: "struct";
        fields: [
          { name: "authority"; type: "publicKey" };
          { name: "tokenMint"; type: "publicKey" };
          { name: "treasury"; type: "publicKey" };
          { name: "voteCost"; type: "u64" };
          { name: "votingDuration"; type: "i64" };
          { name: "bump"; type: "u8" };
        ];
      };
    },
    {
      name: "votingRound";
      type: {
        kind: "struct";
        fields: [
          { name: "round"; type: "u32" };
          { name: "startTime"; type: "i64" };
          { name: "endTime"; type: "i64" };
          { name: "totalVotes"; type: "u32" };
          { name: "totalVotingPower"; type: "u64" };
          { name: "isActive"; type: "bool" };
          { name: "submissionCount"; type: "u8" };
        ];
      };
    },
    {
      name: "userVote";
      type: {
        kind: "struct";
        fields: [
          { name: "user"; type: "publicKey" };
          { name: "round"; type: "u32" };
          {
            name: "votes";
            type: {
              vec: {
                defined: {
                  name: "VoteAllocation";
                };
              };
            };
          };
          { name: "totalCost"; type: "u64" };
          { name: "totalVotingPower"; type: "u64" };
          { name: "hasVoted"; type: "bool" };
          { name: "timestamp"; type: "i64" };
        ];
      };
    }
  ];
  types: [
    {
      name: "VoteAllocation";
      type: {
        kind: "struct";
        fields: [
          { name: "submissionId"; type: "publicKey" };
          { name: "tokens"; type: "u64" };
        ];
      };
    },
    {
      name: "SubmissionResult";
      type: {
        kind: "struct";
        fields: [
          { name: "submissionId"; type: "publicKey" };
          { name: "voteCount"; type: "u32" };
          { name: "totalVotingPower"; type: "u64" };
        ];
      };
    }
  ];
  errors: [
    { code: 6000; name: "Unauthorized"; msg: "Unauthorized access" };
    { code: 6001; name: "VotingNotActive"; msg: "Voting is not active" };
    { code: 6002; name: "VotingEnded"; msg: "Voting has ended" };
    { code: 6003; name: "VotingNotEnded"; msg: "Voting has not ended yet" };
    { code: 6004; name: "VotingStillActive"; msg: "Voting is still active" };
    { code: 6005; name: "AlreadyVoted"; msg: "Already voted in this round" };
    { code: 6006; name: "InsufficientBalance"; msg: "Insufficient token balance" };
    { code: 6007; name: "InvalidSubmission"; msg: "Invalid submission" };
    { code: 6008; name: "TooManyAllocations"; msg: "Too many allocations" };
  ];
};
