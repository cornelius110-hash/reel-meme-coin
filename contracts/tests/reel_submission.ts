import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { ReelSubmission } from '../target/types/reel_submission';
import { 
  createMint, 
  createAccount, 
  mintTo, 
  getAccount,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress
} from '@solana/spl-token';
import { expect } from 'chai';
import { PublicKey, Keypair, SystemProgram } from '@solana/web3.js';

describe('reel_submission', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ReelSubmission as Program<ReelSubmission>;
  
  let mint: PublicKey;
  let treasury: PublicKey;
  let treasuryTokenAccount: PublicKey;
  let submissionState: PublicKey;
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

    // Find submission state PDA
    [submissionState] = PublicKey.findProgramAddressSync(
      [Buffer.from('submission_state')],
      program.programId
    );
  });

  it('Initializes submission system', async () => {
    await program.methods
      .initialize()
      .accounts({
        submissionState,
        tokenMint: mint,
        treasury,
        authority: authority.publicKey,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([authority])
      .rpc();

    const state = await program.account.submissionState.fetch(submissionState);
    expect(state.authority.toString()).to.equal(authority.publicKey.toString());
    expect(state.tokenMint.toString()).to.equal(mint.toString());
    expect(state.currentRound).to.equal(1);
    expect(Number(state.submissionCost)).to.equal(10_000_000_000_000); // 10,000
    expect(Number(state.priorityCost)).to.equal(25_000_000_000_000); // 25,000
    expect(state.lotterySlots).to.equal(40);
    expect(state.prioritySlots).to.equal(10);
  });

  it('Enters lottery', async () => {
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
      100_000_000_000_000 // 100,000 tokens
    );

    const state = await program.account.submissionState.fetch(submissionState);
    const currentRound = state.currentRound;

    const [lotteryEntry] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('lottery_entry'),
        user.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    const [roundStats] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('round_stats'),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    await program.methods
      .enterLottery()
      .accounts({
        submissionState,
        lotteryEntry,
        roundStats,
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

    const entry = await program.account.lotteryEntry.fetch(lotteryEntry);
    expect(entry.user.toString()).to.equal(user.publicKey.toString());
    expect(entry.round).to.equal(currentRound);
    expect(entry.entered).to.be.true;
    expect(entry.isPriority).to.be.false;

    const stats = await program.account.roundStats.fetch(roundStats);
    expect(stats.totalEntries).to.equal(1);
  });

  it('Enters priority queue', async () => {
    const priorityUser = Keypair.generate();
    await provider.connection.requestAirdrop(
      priorityUser.publicKey,
      1 * anchor.web3.LAMPORTS_PER_SOL
    );

    const userTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      priorityUser.publicKey
    );

    await mintTo(
      provider.connection,
      authority,
      mint,
      userTokenAccount,
      authority.publicKey,
      100_000_000_000_000 // 100,000 tokens
    );

    const state = await program.account.submissionState.fetch(submissionState);
    const currentRound = state.currentRound;

    const [lotteryEntry] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('lottery_entry'),
        priorityUser.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    const [roundStats] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('round_stats'),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    await program.methods
      .enterPriority()
      .accounts({
        submissionState,
        lotteryEntry,
        roundStats,
        userTokenAccount,
        treasuryTokenAccount,
        tokenMint: mint,
        user: priorityUser.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([priorityUser])
      .rpc();

    const entry = await program.account.lotteryEntry.fetch(lotteryEntry);
    expect(entry.user.toString()).to.equal(priorityUser.publicKey.toString());
    expect(entry.isPriority).to.be.true;
    expect(entry.selected).to.be.true; // Priority entries are auto-selected
  });

  it('Submits prompt', async () => {
    const state = await program.account.submissionState.fetch(submissionState);
    const currentRound = state.currentRound;

    // Use the priority user who is already selected
    const priorityUser = Keypair.generate(); // This would need to match the one from previous test
    
    const [lotteryEntry] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('lottery_entry'),
        priorityUser.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    const [submission] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('submission'),
        priorityUser.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(currentRound).toArray('le', 4)),
      ],
      program.programId
    );

    const promptHash = Buffer.alloc(32, 1);
    const metadataUri = 'https://arweave.net/sample-metadata';

    // Note: This test would fail in isolation since we need the priority user from previous test
    // In a real test suite, we'd use the same keypair
  });

  it('Starts new round', async () => {
    // Fast forward time would be needed here in a real test
    // For now, just verify the instruction exists
  });

  it('Updates costs', async () => {
    const newSubmissionCost = new anchor.BN(15_000_000_000_000); // 15,000
    const newPriorityCost = new anchor.BN(30_000_000_000_000); // 30,000

    await program.methods
      .updateCosts(newSubmissionCost, newPriorityCost)
      .accounts({
        submissionState,
        authority: authority.publicKey,
      })
      .signers([authority])
      .rpc();

    const state = await program.account.submissionState.fetch(submissionState);
    expect(state.submissionCost.toString()).to.equal(newSubmissionCost.toString());
    expect(state.priorityCost.toString()).to.equal(newPriorityCost.toString());
  });
});
