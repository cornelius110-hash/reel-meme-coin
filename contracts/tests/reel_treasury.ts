import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { ReelTreasury } from '../target/types/reel_treasury';
import { ReelToken } from '../target/types/reel_token';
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

describe('reel_treasury', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ReelTreasury as Program<ReelTreasury>;
  const tokenProgram = anchor.workspace.ReelToken as Program<ReelToken>;
  
  let mint: PublicKey;
  let treasury: PublicKey;
  let treasuryTokenAccount: PublicKey;
  let userTokenAccount: PublicKey;
  let recipientTokenAccount: PublicKey;
  let authority: Keypair;
  let user: Keypair;
  let recipient: Keypair;

  before(async () => {
    authority = Keypair.generate();
    user = Keypair.generate();
    recipient = Keypair.generate();
    
    // Airdrop SOL
    await Promise.all([
      provider.connection.requestAirdrop(authority.publicKey, 10 * anchor.web3.LAMPORTS_PER_SOL),
      provider.connection.requestAirdrop(user.publicKey, 1 * anchor.web3.LAMPORTS_PER_SOL),
      provider.connection.requestAirdrop(recipient.publicKey, 1 * anchor.web3.LAMPORTS_PER_SOL),
    ]);

    // Create mint
    mint = await createMint(
      provider.connection,
      authority,
      authority.publicKey,
      null,
      9
    );

    // Find treasury PDA
    [treasury] = PublicKey.findProgramAddressSync(
      [Buffer.from('treasury'), mint.toBuffer()],
      program.programId
    );

    // Get treasury token account
    treasuryTokenAccount = await getAssociatedTokenAddress(mint, treasury, true);
  });

  it('Initializes treasury', async () => {
    await program.methods
      .initialize()
      .accounts({
        treasury,
        tokenMint: mint,
        treasuryTokenAccount,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([authority])
      .rpc();

    const treasuryAccount = await program.account.treasury.fetch(treasury);
    expect(treasuryAccount.authority.toString()).to.equal(authority.publicKey.toString());
    expect(treasuryAccount.tokenMint.toString()).to.equal(mint.toString());
    expect(treasuryAccount.submissionFeeBps).to.equal(500); // 5%
    expect(treasuryAccount.votingFeeBps).to.equal(100); // 1%
  });

  it('Collects submission fee', async () => {
    // Setup user token account with tokens
    userTokenAccount = await createAccount(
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

    const amount = new anchor.BN(10_000_000_000_000); // 10,000 tokens
    const expectedFee = Number(amount) * 0.05; // 5%

    await program.methods
      .collectSubmissionFee(amount)
      .accounts({
        treasury,
        treasuryTokenAccount,
        fromTokenAccount: userTokenAccount,
        payer: user.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([user])
      .rpc();

    const treasuryAccount = await getAccount(provider.connection, treasuryTokenAccount);
    expect(Number(treasuryAccount.amount)).to.be.closeTo(expectedFee, 1_000_000);
  });

  it('Collects voting fee', async () => {
    const amount = new anchor.BN(1_000_000_000_000); // 1,000 tokens
    const expectedFee = Number(amount) * 0.01; // 1%

    const beforeTreasury = await getAccount(provider.connection, treasuryTokenAccount);

    await program.methods
      .collectVotingFee(amount)
      .accounts({
        treasury,
        treasuryTokenAccount,
        fromTokenAccount: userTokenAccount,
        payer: user.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([user])
      .rpc();

    const afterTreasury = await getAccount(provider.connection, treasuryTokenAccount);
    const feeCollected = Number(afterTreasury.amount) - Number(beforeTreasury.amount);
    
    expect(feeCollected).to.be.closeTo(expectedFee, 1_000_000);
  });

  it('Distributes funds', async () => {
    // Setup recipient token account
    recipientTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      recipient.publicKey
    );

    const beforeTreasury = await getAccount(provider.connection, treasuryTokenAccount);
    const distributeAmount = new anchor.BN(Number(beforeTreasury.amount) / 2);

    await program.methods
      .distribute(distributeAmount)
      .accounts({
        treasury,
        treasuryTokenAccount,
        recipient: recipient.publicKey,
        recipientTokenAccount,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([authority])
      .rpc();

    const recipientAccount = await getAccount(provider.connection, recipientTokenAccount);
    expect(Number(recipientAccount.amount)).to.equal(Number(distributeAmount));
  });

  it('Updates fee rates', async () => {
    const newSubmissionFee = 400; // 4%
    const newVotingFee = 200; // 2%

    await program.methods
      .updateFees(newSubmissionFee, newVotingFee)
      .accounts({
        treasury,
        authority: authority.publicKey,
      })
      .signers([authority])
      .rpc();

    const treasuryAccount = await program.account.treasury.fetch(treasury);
    expect(treasuryAccount.submissionFeeBps).to.equal(newSubmissionFee);
    expect(treasuryAccount.votingFeeBps).to.equal(newVotingFee);
  });
});
