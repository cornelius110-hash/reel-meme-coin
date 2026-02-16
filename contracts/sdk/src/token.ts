import { Connection, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, web3, BN } from '@coral-xyz/anchor';
import { ReelToken } from '../types/reel_token';

export const REEL_TOKEN_PROGRAM_ID = new PublicKey('ReEL111111111111111111111111111111111111111');
export const TOKEN_DECIMALS = 9;

export class ReelTokenSDK {
  program: Program<ReelToken>;
  provider: AnchorProvider;

  constructor(program: Program<ReelToken>, provider: AnchorProvider) {
    this.program = program;
    this.provider = provider;
  }

  /**
   * Get token config PDA
   */
  getTokenConfigPDA(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('token_config')],
      this.program.programId
    );
  }

  /**
   * Get mint authority PDA
   */
  getMintAuthorityPDA(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('mint_authority')],
      this.program.programId
    );
  }

  /**
   * Initialize the $REEL token
   */
  async initialize(): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();
    const [mintAuthority] = this.getMintAuthorityPDA();

    const tx = await this.program.methods
      .initialize()
      .accounts({
        tokenConfig,
        mint: await this.getMintPDA(),
        mintAuthority,
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Mint initial supply to treasury
   */
  async mintInitialSupply(amount: BN): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();
    const [mintAuthority] = this.getMintAuthorityPDA();

    const tx = await this.program.methods
      .mintInitialSupply(amount)
      .accounts({
        tokenConfig,
        mint: await this.getMintPDA(),
        mintAuthority,
        treasuryTokenAccount: await this.getTreasuryTokenAccount(),
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Transfer tokens with automatic burn (2%)
   */
  async transferWithBurn(
    fromTokenAccount: PublicKey,
    toTokenAccount: PublicKey,
    amount: BN
  ): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();

    const tx = await this.program.methods
      .transferWithBurn(amount)
      .accounts({
        tokenConfig,
        mint: await this.getMintPDA(),
        from: fromTokenAccount,
        to: toTokenAccount,
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Burn tokens
   */
  async burn(
    tokenAccount: PublicKey,
    amount: BN
  ): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();

    const tx = await this.program.methods
      .burn(amount)
      .accounts({
        tokenConfig,
        mint: await this.getMintPDA(),
        tokenAccount,
        authority: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      })
      .rpc();

    return tx;
  }

  /**
   * Update burn rate (only authority)
   */
  async updateBurnRate(newBurnBps: number): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();

    const tx = await this.program.methods
      .updateBurnRate(newBurnBps)
      .accounts({
        tokenConfig,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Toggle transfer tax (only authority)
   */
  async toggleTransferTax(): Promise<string> {
    const [tokenConfig] = this.getTokenConfigPDA();

    const tx = await this.program.methods
      .toggleTransferTax()
      .accounts({
        tokenConfig,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Get token config
   */
  async getTokenConfig() {
    const [tokenConfig] = this.getTokenConfigPDA();
    return this.program.account.tokenConfig.fetch(tokenConfig);
  }

  // Helper methods
  private async getMintPDA(): Promise<PublicKey> {
    // This would be derived based on your specific setup
    throw new Error('Implement based on your deployment');
  }

  private async getTreasuryTokenAccount(): Promise<PublicKey> {
    // This would be derived based on your specific setup
    throw new Error('Implement based on your deployment');
  }
}

export { ReelToken };
