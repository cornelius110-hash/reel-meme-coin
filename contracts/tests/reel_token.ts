import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { ReelToken } from '../target/types/reel_token';
import { 
  createMint, 
  createAccount, 
  mintTo, 
  getAccount,
  TOKEN_PROGRAM_ID 
} from '@solana/spl-token';
import { expect } from 'chai';
import { PublicKey, Keypair, SystemProgram } from '@solana/web3.js';

describe('reel_token', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ReelToken as Program<ReelToken>;
  
  let mint: PublicKey;
  let tokenConfig: PublicKey;
  let mintAuthority: PublicKey;
  let treasuryTokenAccount: PublicKey;
  let userTokenAccount: PublicKey;
  let authority: Keypair;

  before(async () => {
    authority = Keypair.generate();
    
    // Airdrop SOL to authority
    await provider.connection.requestAirdrop(
      authority.publicKey,
      10 * anchor.web3.LAMPORTS_PER_SOL
    );

    // Find PDAs
    [tokenConfig] = PublicKey.findProgramAddressSync(
      [Buffer.from('token_config')],
      program.programId
    );

    [mintAuthority] = PublicKey.findProgramAddressSync(
      [Buffer.from('mint_authority')],
      program.programId
    );
  });

  it('Initializes the token', async () => {
    // Create mint
    mint = await createMint(
      provider.connection,
      authority,
      mintAuthority,
      null,
      9
    );

    await program.methods
      .initialize()
      .accounts({
        tokenConfig,
        mint,
        mintAuthority,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([authority])
      .rpc();

    const config = await program.account.tokenConfig.fetch(tokenConfig);
    expect(config.authority.toString()).to.equal(authority.publicKey.toString());
    expect(config.mint.toString()).to.equal(mint.toString());
    expect(config.burnBps).to.equal(200); // 2%
    expect(config.transferTaxEnabled).to.be.true;
  });

  it('Mints initial supply', async () => {
    // Create treasury token account
    treasuryTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      authority.publicKey
    );

    const initialSupply = new anchor.BN(1_000_000_000_000_000_000); // 1B tokens

    await program.methods
      .mintInitialSupply(initialSupply)
      .accounts({
        tokenConfig,
        mint,
        mintAuthority,
        treasuryTokenAccount,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([authority])
      .rpc();

    const account = await getAccount(provider.connection, treasuryTokenAccount);
    expect(account.amount.toString()).to.equal(initialSupply.toString());
  });

  it('Transfers with burn', async () => {
    // Create user token account
    const user = Keypair.generate();
    await provider.connection.requestAirdrop(
      user.publicKey,
      1 * anchor.web3.LAMPORTS_PER_SOL
    );

    userTokenAccount = await createAccount(
      provider.connection,
      authority,
      mint,
      user.publicKey
    );

    // First mint some tokens to authority
    await mintTo(
      provider.connection,
      authority,
      mint,
      treasuryTokenAccount,
      mintAuthority,
      10_000_000_000_000 // 10,000 tokens
    );

    const transferAmount = new anchor.BN(1_000_000_000_000); // 1,000 tokens
    
    await program.methods
      .transferWithBurn(transferAmount)
      .accounts({
        tokenConfig,
        mint,
        from: treasuryTokenAccount,
        to: userTokenAccount,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([authority])
      .rpc();

    const userAccount = await getAccount(provider.connection, userTokenAccount);
    const expectedReceived = 1_000_000_000_000 * 0.98; // 2% burn
    expect(Number(userAccount.amount)).to.be.closeTo(expectedReceived, 1_000_000);

    const config = await program.account.tokenConfig.fetch(tokenConfig);
    expect(Number(config.totalBurned)).to.be.greaterThan(0);
  });

  it('Burns tokens', async () => {
    const burnAmount = new anchor.BN(100_000_000_000); // 100 tokens
    
    const beforeConfig = await program.account.tokenConfig.fetch(tokenConfig);
    const beforeBurned = Number(beforeConfig.totalBurned);

    await program.methods
      .burn(burnAmount)
      .accounts({
        tokenConfig,
        mint,
        tokenAccount: treasuryTokenAccount,
        authority: authority.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([authority])
      .rpc();

    const afterConfig = await program.account.tokenConfig.fetch(tokenConfig);
    const afterBurned = Number(afterConfig.totalBurned);
    
    expect(afterBurned - beforeBurned).to.equal(Number(burnAmount));
  });

  it('Updates burn rate', async () => {
    const newBurnBps = 300; // 3%

    await program.methods
      .updateBurnRate(newBurnBps)
      .accounts({
        tokenConfig,
        authority: authority.publicKey,
      })
      .signers([authority])
      .rpc();

    const config = await program.account.tokenConfig.fetch(tokenConfig);
    expect(config.burnBps).to.equal(newBurnBps);
  });

  it('Toggles transfer tax', async () => {
    await program.methods
      .toggleTransferTax()
      .accounts({
        tokenConfig,
        authority: authority.publicKey,
      })
      .signers([authority])
      .rpc();

    const config = await program.account.tokenConfig.fetch(tokenConfig);
    expect(config.transferTaxEnabled).to.be.false;
  });
});
