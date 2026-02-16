import { Connection, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, web3, BN } from '@coral-xyz/anchor';
import { ReelVoting } from '../types/reel_voting';

export const REEL_VOTING_PROGRAM_ID = new PublicKey('ReEL333333333333333333333333333333333333333');

export interface VoteAllocation {
  submissionId: PublicKey;
  tokens: BN;
}

export class ReelVotingSDK {
  program: Program<ReelVoting>;
  provider: AnchorProvider;

  constructor(program: Program<ReelVoting>, provider: AnchorProvider) {
    this.program = program;
    this.provider = provider;
  }

  /**
   * Get voting state PDA
   */
  getVotingStatePDA(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('voting_state')],
      this.program.programId
    );
  }

  /**
   * Get voting round PDA
   */
  getVotingRoundPDA(round: number): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('voting_round'),
        Buffer.from(new BN(round).toArray('le', 4)),
      ],
      this.program.programId
    );
  }

  /**
   * Get user vote PDA
   */
  getUserVotePDA(user: PublicKey, round: number): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('user_vote'),
        user.toBuffer(),
        Buffer.from(new BN(round).toArray('le', 4)),
      ],
      this.program.programId
    );
  }

  /**
   * Initialize voting system
   */
  async initialize(
    tokenMint: PublicKey,
    treasury: PublicKey
  ): Promise<string> {
    const [votingState] = this.getVotingStatePDA();

    const tx = await this.program.methods
      .initialize()
      .accounts({
        votingState,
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
   * Start voting for a round
   */
  async startVoting(
    round: number,
    submissionAccounts: PublicKey[]
  ): Promise<string> {
    const [votingState] = this.getVotingStatePDA();
    const [votingRound] = this.getVotingRoundPDA(round);

    const tx = await this.program.methods
      .startVoting(round, submissionAccounts)
      .accounts({
        votingState,
        votingRound,
        authority: this.provider.publicKey,
        systemProgram: SystemProgram.programId,
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    return tx;
  }

  /**
   * Cast a vote using quadratic voting
   * 
   * @param votes - Array of vote allocations (submissionId, tokens to spend)
   * @param userTokenAccount - User's token account
   * @param treasuryTokenAccount - Treasury token account
   * @param tokenMint - Token mint
   */
  async castVote(
    votes: VoteAllocation[],
    userTokenAccount: PublicKey,
    treasuryTokenAccount: PublicKey,
    tokenMint: PublicKey
  ): Promise<string> {
    const [votingState] = this.getVotingStatePDA();
    const votingStateData = await this.program.account.votingState.fetch(votingState);
    
    // Get current active round
    const activeRound = await this.getActiveRound();
    if (!activeRound) {
      throw new Error('No active voting round');
    }

    const [votingRound] = this.getVotingRoundPDA(activeRound);
    const [userVote] = this.getUserVotePDA(this.provider.publicKey, activeRound);

    // Convert votes to program format
    const programVotes = votes.map(v => ({
      submissionId: v.submissionId,
      tokens: v.tokens,
    }));

    const tx = await this.program.methods
      .castVote(programVotes)
      .accounts({
        votingState,
        votingRound,
        userVote,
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
   * End voting for a round (only authority)
   */
  async endVoting(round: number): Promise<string> {
    const [votingState] = this.getVotingStatePDA();
    const [votingRound] = this.getVotingRoundPDA(round);

    const tx = await this.program.methods
      .endVoting()
      .accounts({
        votingState,
        votingRound,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Record voting results (only authority)
   */
  async recordResults(
    round: number,
    results: { submissionId: PublicKey; voteCount: number; totalVotingPower: BN }[]
  ): Promise<string> {
    const [votingState] = this.getVotingStatePDA();
    const [votingRound] = this.getVotingRoundPDA(round);

    const programResults = results.map(r => ({
      submissionId: r.submissionId,
      voteCount: r.voteCount,
      totalVotingPower: r.totalVotingPower,
    }));

    const tx = await this.program.methods
      .recordResults(programResults)
      .accounts({
        votingState,
        votingRound,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Update voting parameters (only authority)
   */
  async updateParams(
    voteCost: BN,
    votingDuration: BN
  ): Promise<string> {
    const [votingState] = this.getVotingStatePDA();

    const tx = await this.program.methods
      .updateParams(voteCost, votingDuration)
      .accounts({
        votingState,
        authority: this.provider.publicKey,
      })
      .rpc();

    return tx;
  }

  /**
   * Get voting state
   */
  async getVotingState() {
    const [votingState] = this.getVotingStatePDA();
    return this.program.account.votingState.fetch(votingState);
  }

  /**
   * Get voting round
   */
  async getVotingRound(round: number) {
    const [votingRound] = this.getVotingRoundPDA(round);
    return this.program.account.votingRound.fetch(votingRound);
  }

  /**
   * Get user vote
   */
  async getUserVote(user: PublicKey, round: number) {
    const [userVote] = this.getUserVotePDA(user, round);
    return this.program.account.userVote.fetch(userVote);
  }

  /**
   * Get active round number
   */
  async getActiveRound(): Promise<number | null> {
    // This would iterate through rounds to find active one
    // For now, return a placeholder
    return 1;
  }

  /**
   * Calculate voting power for a given token amount
   * Uses quadratic formula: sqrt(tokens)
   */
  calculateVotingPower(tokens: BN): BN {
    // Integer square root
    const n = tokens.toNumber();
    if (n < 2) return tokens;

    let low = 1;
    let high = n;
    let result = 1;

    while (low <= high) {
      const mid = Math.floor(low + (high - low) / 2);
      const midSquared = mid * mid;

      if (midSquared === n) {
        return new BN(mid);
      } else if (midSquared < n) {
        low = mid + 1;
        result = mid;
      } else {
        high = mid - 1;
      }
    }

    return new BN(result);
  }

  /**
   * Calculate vote cost for given allocations
   */
  calculateVoteCost(votes: VoteAllocation[], voteCost: BN): BN {
    let totalCost = new BN(0);
    for (const vote of votes) {
      totalCost = totalCost.add(vote.tokens.mul(voteCost).div(new BN(1_000_000_000)));
    }
    return totalCost;
  }
}

export { ReelVoting };
