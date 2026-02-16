import { Connection, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, web3, BN } from '@coral-xyz/anchor';
import { ReelTreasury } from '../types/reel_treasury';

export const REEL_TREASURY_PROGRAM_ID = new PublicKey('ReEL444444444444444444444444444444444444444');

export class ReelTreasurySDK {
  program: Program<ReelTreasury>;
  provider: AnchorProvider;

  constructor(program: Program<ReelTreasury>, provider: AnchorProvider) {
    this.program = program;
    this.provider = provider;
  }

  /**
   * Get treasury PDA
   */
  getTreasuryPDA(tokenMint: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('treasury'), tokenMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Initialize treasury
   */
  async initialize(tokenMint: PublicKey): Promise<string> {
    const [treasury] = this.getTreasuryPDA(tokenMint);

    const tx = await this.program.methods
      .initialize()
      .accounts({
        treasury,
        tokenMint,
        treasuryTokenAccount: await this.getTreasuryTokenAccountPDA(tokenMint),
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Collect submission fee (5%)
   */
  async collectSubmissionFee(
    fromTokenAccount: PublicKey,
    amount: BN
  ): Promise<string> {
    const treasuryData = await this.getTreasury();
    const [treasury] = this.getTreasuryPDA(treasuryData.tokenMint);

    const tx = await this.program.methods
      .collectSubmissionFee(amount)
      .accounts({
        treasury,
        treasuryTokenAccount: await this.getTreasuryTokenAccountPDA(treasuryData.tokenMint),
        fromTokenAccount,
        payer: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Collect voting fee (1%)
   */
  async collectVotingFee(
    fromTokenAccount: PublicKey,
    amount: BN
  ): Promise<string> {
    const treasuryData = await this.getTreasury();
    const [treasury] = this.getTreasuryPDA(treasuryData.tokenMint);

    const tx = await this.program.methods
      .collectVotingFee(amount)
      .accounts({
        treasury,
        treasuryTokenAccount: await this.getTreasuryTokenAccountPDA(treasuryData.tokenMint),
        fromTokenAccount,
        payer: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Distribute treasury funds (only authority)
   */
  async distribute(
    recipient: PublicKey,
    recipientTokenAccount: PublicKey,
    amount: BN
  ): Promise<string> {
    const treasuryData = await this.getTreasury();
    const [treasury] = this.getTreasuryPDA(treasuryData.tokenMint);

    const tx = await this.program.methods
      .distribute(amount)
      .accounts({
        treasury,
        treasuryTokenAccount: await this.getTreasuryTokenAccountPDA(treasuryData.tokenMint),
        recipient,
        recipientTokenAccount,
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Update fee rates (only authority)
   */
  async updateFees(
    submissionFeeBps: number,
    votingFeeBps: number
  ): Promise<string> {
    const treasuryData = await this.getTreasury();
    const [treasury] = this.getTreasuryPDA(treasuryData.tokenMint);

    const tx = await this.program.methods
      .updateFees(submissionFeeBps, votingFeeBps)
      .accounts({
        treasury,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Get treasury balance
   */
  async getBalance(): Promise<BN> {
    const treasuryData = await this.getTreasury();
    const [treasury] = this.getTreasuryPDA(treasuryData.tokenMint);

    const balance = await this.program.methods
      .getBalance()
      .accounts({
        treasury,
        treasuryTokenAccount: await this.getTreasuryTokenAccountPDA(treasuryData.tokenMint),
      })
      .view();

    return new BN(balance.toString());
  }

  /**
   * Get treasury account data
   */
  async getTreasury() {
    // This would need to be called with a known token mint
    // For now, return a placeholder
    throw new Error('Use getTreasuryByMint with a specific token mint');
  }

  /**
   * Get treasury by mint
   */
  async getTreasuryByMint(tokenMint: PublicKey) {
    const [treasury] = this.getTreasuryPDA(tokenMint);
    return this.program.account.treasury.fetch(treasury);
  }

  /**
   * Get treasury token account
   */
  async getTreasuryTokenAccountPDA(tokenMint: PublicKey): Promise<PublicKey> {
    const [treasury] = this.getTreasuryPDA(tokenMint);
    
    // Derive associated token account for treasury
    const { getAssociatedTokenAddress } = await import('@solana/spl-token');
    return getAssociatedTokenAddress(tokenMint, treasury, true);
  }

  /**
   * Get total fees collected
   */
  async getTotalFeesCollected(tokenMint: PublicKey): Promise<BN> {
    const treasury = await this.getTreasuryByMint(tokenMint);
    return new BN(treasury.totalFeesCollected.toString());
  }

  /**
   * Get total distributed
   */
  async getTotalDistributed(tokenMint: PublicKey): Promise<BN> {
    const treasury = await this.getTreasuryByMint(tokenMint);
    return new BN(treasury.totalDistributed.toString());
  }
}

export { ReelTreasury };
