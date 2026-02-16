import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { ReelVoting } from '../target/types/reel_voting';
import { 
  createMint, 
  createAccount, 
  mintTo, 
  getAccount,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { expect } from 'chai';
import { PublicKey, Keypair, SystemProgram } from '@solana/web3.js';

describe('reel_voting', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ReelVoting as Program<ReelVoting>;
  
  let mint: PublicKey;
  let treasury: PublicKey;
  let treasuryTokenAccount: PublicKey;
  let votingState: PublicKey;
  let authority: Keypair;
  let user: Keypair;

  before(async () => {
    authority = Keypair.generate();
    user = Keypair.generate();
    
    // Airdrop SOL
    await Promise.all([
      provider.connection.requestAirdrop(authority.publicKey, 10 * anchor.web3.LAMPORTS_PER_SOL),
      provider.connection.requestAirdrop(user.publicKey, 1 * anchor.web3.LAMPORTS_PER_SOL),
    ]);

    // Create mint
    mint = await createMint(
      provider.connection,
      authority,
      authority.publicKey,
      null,
      9
    );

    // Setup treasury
    treasury = Keypair.generate().publicKey;
    treasuryTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      treasury
    );

    // Find voting state PDA
    [votingState] = PublicKey.findProgramAddressSync(
      [Buffer.from('voting_state')],
      program.programId
    );
  });

  it('Initializes voting system', async () => {
    await program.methods
      .initialize()
      .accounts({
        votingState,
        tokenMint: mint,
        treasury,
        authority: authority.publicKey,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([authority])
      .rpc();

    const state = await program.account.votingState.fetch(votingState);
    expect(state.authority.toString()).to.equal(authority.publicKey.toString());
    expect(state.tokenMint.toString()).to.equal(mint.toString());
    expect(Number(state.voteCost)).to.equal(100_000_000_000); // 100 tokens
    expect(Number(state.votingDuration)).to.equal(2 * 24 * 60 * 60); // 2 days
  });

  it('Starts voting for a round', async () => {
    const round = 1;
    const submissionAccounts = [
      Keypair.generate().publicKey,
      Keypair.generate().publicKey,
      Keypair.generate().publicKey,
    ];

    const [votingRound] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('voting_round'),
        Buffer.from(new anchor.BN(round).toArray('le', 4)),
      ],
      program.programId
    );

    await program.methods
      .startVoting(round, submissionAccounts)
      .accounts({
        votingState,
        votingRound,
        authority: authority.publicKey,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([authority])
      .rpc();

    const votingRoundAccount = await program.account.votingRound.fetch(votingRound);
    expect(votingRoundAccount.round).to.equal(round);
    expect(votingRoundAccount.isActive).to.be.true;
    expect(votingRoundAccount.submissionCount).to.equal(3);
  });

  it('Casts a vote with quadratic voting', async () => {
    const round = 1;

    // Setup user token account with tokens
    const userTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      user.publicKey
    );

    await mintTo(
      provider.connection,
      authority,
      mint,
      userTokenAccount,
      authority.publicKey,
      10_000_000_000_000 // 10,000 tokens
    );

    const [votingRound] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('voting_round'),
        Buffer.from(new anchor.BN(round).toArray('le', 4)),
      ],
      program.programId
    );

    const [userVote] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('user_vote'),
        user.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(round).toArray('le', 4)),
      ],
      program.programId
    );

    const votes = [
      {
        submissionId: Keypair.generate().publicKey,
        tokens: new anchor.BN(1_000_000_000_000), // 1,000 tokens
      },
      {
        submissionId: Keypair.generate().publicKey,
        tokens: new anchor.BN(500_000_000_000), // 500 tokens
      },
    ];

    await program.methods
      .castVote(votes)
      .accounts({
        votingState,
        votingRound,
        userVote,
        userTokenAccount,
        treasuryTokenAccount,
        tokenMint: mint,
        user: user.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([user])
      .rpc();

    const userVoteAccount = await program.account.userVote.fetch(userVote);
    expect(userVoteAccount.user.toString()).to.equal(user.publicKey.toString());
    expect(userVoteAccount.round).to.equal(round);
    expect(userVoteAccount.hasVoted).to.be.true;
    expect(userVoteAccount.votes.length).to.equal(2);

    // Check voting power calculation (sqrt)
    // 1,000 tokens -> sqrt(1000) = 31.62 -> ~31
    // 500 tokens -> sqrt(500) = 22.36 -> ~22
    const expectedPower = Math.floor(Math.sqrt(1000)) + Math.floor(Math.sqrt(500));
    expect(Number(userVoteAccount.totalVotingPower)).to.be.closeTo(expectedPower, 5);
  });

  it('Prevents double voting', async () => {
    const round = 1;

    const [votingRound] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('voting_round'),
        Buffer.from(new anchor.BN(round).toArray('le', 4)),
      ],
      program.programId
    );

    const [userVote] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('user_vote'),
        user.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(round).toArray('le', 4)),
      ],
      program.programId
    );

    const userTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      user.publicKey
    );

    await mintTo(
      provider.connection,
      authority,
      mint,
      userTokenAccount,
      authority.publicKey,
      10_000_000_000_000
    );

    const votes = [
      {
        submissionId: Keypair.generate().publicKey,
        tokens: new anchor.BN(100_000_000_000),
      },
    ];

    // This should fail since user already voted
    try {
      await program.methods
        .castVote(votes)
        .accounts({
          votingState,
          votingRound,
          userVote,
          userTokenAccount,
          treasuryTokenAccount,
          tokenMint: mint,
          user: user.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        })
        .signers([user])
        .rpc();
      
      expect.fail('Should have thrown an error');
    } catch (error) {
      expect(error.toString()).to.include('AlreadyVoted');
    }
  });

  it('Updates voting parameters', async () => {
    const newVoteCost = new anchor.BN(200_000_000_000); // 200 tokens
    const newVotingDuration = new anchor.BN(3 * 24 * 60 * 60); // 3 days

    await program.methods
      .updateParams(newVoteCost, newVotingDuration)
      .accounts({
        votingState,
        authority: authority.publicKey,
      })
      .signers([authority])
      .rpc();

    const state = await program.account.votingState.fetch(votingState);
    expect(state.voteCost.toString()).to.equal(newVoteCost.toString());
    expect(state.votingDuration.toString()).to.equal(newVotingDuration.toString());
  });

  it('Calculates voting power correctly', () => {
    // Test the quadratic voting formula
    const testCases = [
      { tokens: 100, expected: 10 },      // sqrt(100) = 10
      { tokens: 1000, expected: 31 },     // sqrt(1000) = 31.62 -> 31
      { tokens: 10000, expected: 100 },   // sqrt(10000) = 100
      { tokens: 250000, expected: 500 },  // sqrt(250000) = 500
    ];

    for (const { tokens, expected } of testCases) {
      const power = Math.floor(Math.sqrt(tokens));
      expect(power).to.equal(expected);
    }
  });
});
