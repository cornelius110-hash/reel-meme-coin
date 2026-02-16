import { Connection, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, web3, BN } from '@coral-xyz/anchor';
import { ReelSubmission } from '../types/reel_submission';

export const REEL_SUBMISSION_PROGRAM_ID = new PublicKey('ReEL222222222222222222222222222222222222222');

export class ReelSubmissionSDK {
  program: Program<ReelSubmission>;
  provider: AnchorProvider;

  constructor(program: Program<ReelSubmission>, provider: AnchorProvider) {
    this.program = program;
    this.provider = provider;
  }

  /**
   * Get submission state PDA
   */
  getSubmissionStatePDA(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('submission_state')],
      this.program.programId
    );
  }

  /**
   * Get lottery entry PDA
   */
  getLotteryEntryPDA(user: PublicKey, round: number): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('lottery_entry'),
        user.toBuffer(),
        Buffer.from(new BN(round).toArray('le', 4)),
      ],
      this.program.programId
    );
  }

  /**
   * Get round stats PDA
   */
  getRoundStatsPDA(round: number): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('round_stats'),
        Buffer.from(new BN(round).toArray('le', 4)),
      ],
      this.program.programId
    );
  }

  /**
   * Get submission PDA
   */
  getSubmissionPDA(user: PublicKey, round: number): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('submission'),
        user.toBuffer(),
        Buffer.from(new BN(round).toArray('le', 4)),
      ],
      this.program.programId
    );
  }

  /**
   * Initialize submission system
   */
  async initialize(
    tokenMint: PublicKey,
    treasury: PublicKey
  ): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();

    const tx = await this.program.methods
      .initialize()
      .accounts({
        submissionState,
        tokenMint,
        treasury,
        authority: this.provider.publicKey,
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Enter the lottery for a submission slot
   * Burns 10,000 $REEL
   */
  async enterLottery(
    userTokenAccount: PublicKey,
    treasuryTokenAccount: PublicKey,
    tokenMint: PublicKey
  ): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();
    const submissionStateData = await this.program.account.submissionState.fetch(submissionState);
    const currentRound = submissionStateData.currentRound;

    const [lotteryEntry] = this.getLotteryEntryPDA(this.provider.publicKey, currentRound);
    const [roundStats] = this.getRoundStatsPDA(currentRound);

    const tx = await this.program.methods
      .enterLottery()
      .accounts({
        submissionState,
        lotteryEntry,
        roundStats,
        userTokenAccount,
        treasuryTokenAccount,
        tokenMint,
        user: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Enter with priority (skip lottery)
   * Burns 25,000 $REEL
   */
  async enterPriority(
    userTokenAccount: PublicKey,
    treasuryTokenAccount: PublicKey,
    tokenMint: PublicKey
  ): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();
    const submissionStateData = await this.program.account.submissionState.fetch(submissionState);
    const currentRound = submissionStateData.currentRound;

    const [lotteryEntry] = this.getLotteryEntryPDA(this.provider.publicKey, currentRound);
    const [roundStats] = this.getRoundStatsPDA(currentRound);

    const tx = await this.program.methods
      .enterPriority()
      .accounts({
        submissionState,
        lotteryEntry,
        roundStats,
        userTokenAccount,
        treasuryTokenAccount,
        tokenMint,
        user: this.provider.publicKey,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Submit a prompt (only for selected users)
   */
  async submitPrompt(
    promptHash: Buffer,
    metadataUri: string
  ): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();
    const submissionStateData = await this.program.account.submissionState.fetch(submissionState);
    const currentRound = submissionStateData.currentRound;

    const [lotteryEntry] = this.getLotteryEntryPDA(this.provider.publicKey, currentRound);
    const [submission] = this.getSubmissionPDA(this.provider.publicKey, currentRound);

    const tx = await this.program.methods
      .submitPrompt(Array.from(promptHash), metadataUri)
      .accounts({
        submissionState,
        lotteryEntry,
        submission,
        user: this.provider.publicKey,
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Select lottery winners (only authority)
   */
  async selectWinners(winners: PublicKey[]): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();

    const tx = await this.program.methods
      .selectWinners(winners)
      .accounts({
        submissionState,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Start a new round (only authority)
   */
  async startNewRound(): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();

    const tx = await this.program.methods
      .startNewRound()
      .accounts({
        submissionState,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Update costs (only authority)
   */
  async updateCosts(
    submissionCost: BN,
    priorityCost: BN
  ): Promise<string> {
    const [submissionState] = this.getSubmissionStatePDA();

    const tx = await this.program.methods
      .updateCosts(submissionCost, priorityCost)
      .accounts({
        submissionState,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Get submission state
   */
  async getSubmissionState() {
    const [submissionState] = this.getSubmissionStatePDA();
    return this.program.account.submissionState.fetch(submissionState);
  }

  /**
   * Get lottery entry for a user
   */
  async getLotteryEntry(user: PublicKey, round: number) {
    const [lotteryEntry] = this.getLotteryEntryPDA(user, round);
    return this.program.account.lotteryEntry.fetch(lotteryEntry);
  }

  /**
   * Get round stats
   */
  async getRoundStats(round: number) {
    const [roundStats] = this.getRoundStatsPDA(round);
    return this.program.account.roundStats.fetch(roundStats);
  }

  /**
   * Get submission
   */
  async getSubmission(user: PublicKey, round: number) {
    const [submission] = this.getSubmissionPDA(user, round);
    return this.program.account.submission.fetch(submission);
  }
}

export { ReelSubmission };
