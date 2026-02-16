use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Token, TokenAccount, Transfer};

// Voting contract for $REEL with quadratic voting
declare_id!("ReEL333333333333333333333333333333333333333");

/// Cost per vote: 100 $REEL
pub const VOTE_COST: u64 = 100_000_000_000; // 100 with 9 decimals

/// Voting phase duration in seconds (2 days)
pub const VOTING_DURATION: i64 = 2 * 24 * 60 * 60;

#[program]
pub mod reel_voting {
    use super::*;

    /// Initialize the voting system
    pub fn initialize(ctx: Context<InitializeVoting>) -> Result<()> {
        let voting_state = &mut ctx.accounts.voting_state;
        voting_state.authority = ctx.accounts.authority.key();
        voting_state.token_mint = ctx.accounts.token_mint.key();
        voting_state.treasury = ctx.accounts.treasury.key();
        voting_state.vote_cost = VOTE_COST;
        voting_state.voting_duration = VOTING_DURATION;
        voting_state.bump = ctx.bumps.voting_state;
        
        msg!("Voting system initialized");
        msg!("Vote cost: {} $REEL", VOTE_COST / 1_000_000_000);
        
        Ok(())
    }

    /// Start voting for a round
    pub fn start_voting(
        ctx: Context<StartVoting>,
        round: u32,
        submission_accounts: Vec<Pubkey>,
    ) -> Result<()> {
        let voting_round = &mut ctx.accounts.voting_round;
        let current_time = Clock::get()?.unix_timestamp;
        
        voting_round.round = round;
        voting_round.start_time = current_time;
        voting_round.end_time = current_time + ctx.accounts.voting_state.voting_duration;
        voting_round.total_votes = 0;
        voting_round.total_voting_power = 0;
        voting_round.is_active = true;
        voting_round.submission_count = submission_accounts.len() as u8;
        
        msg!("Voting started for round {}", round);
        msg!("Submissions: {}", submission_accounts.len());
        
        Ok(())
    }

    /// Cast a vote using quadratic voting
    pub fn cast_vote(ctx: Context<CastVote>, votes: Vec<VoteAllocation>) -> Result<()> {
        let voting_state = &ctx.accounts.voting_state;
        let voting_round = &ctx.accounts.voting_round;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Check voting is active
        require!(voting_round.is_active, VotingError::VotingNotActive);
        require!(
            current_time <= voting_round.end_time,
            VotingError::VotingEnded
        );
        
        // Check user hasn't already voted
        require!(
            !ctx.accounts.user_vote.has_voted,
            VotingError::AlreadyVoted
        );

        // Calculate total cost and voting power
        let mut total_cost: u64 = 0;
        let mut total_voting_power: u64 = 0;
        
        for allocation in &votes {
            // Cost = tokens spent (linear)
            let vote_cost = (allocation.tokens as u128)
                .checked_mul(voting_state.vote_cost as u128)
                .unwrap()
                .checked_div(1_000_000_000)
                .unwrap() as u64;
            
            // Voting power = sqrt(tokens) (quadratic)
            let voting_power = calculate_voting_power(allocation.tokens);
            
            total_cost = total_cost.checked_add(vote_cost).unwrap();
            total_voting_power = total_voting_power.checked_add(voting_power).unwrap();
        }

        // Verify user has enough tokens
        require!(
            ctx.accounts.user_token_account.amount >= total_cost,
            VotingError::InsufficientBalance
        );

        // Calculate treasury fee (1%)
        let treasury_fee = (total_cost as u128)
            .checked_mul(100)
            .unwrap()
            .checked_div(10_000)
            .unwrap() as u64;
        
        let burn_amount = total_cost.checked_sub(treasury_fee).unwrap();

        // Transfer treasury fee
        if treasury_fee > 0 {
            let cpi_accounts = Transfer {
                from: ctx.accounts.user_token_account.to_account_info(),
                to: ctx.accounts.treasury_token_account.to_account_info(),
                authority: ctx.accounts.user.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::transfer(cpi_ctx, treasury_fee)?;
        }

        // Burn the rest
        if burn_amount > 0 {
            let cpi_accounts = Burn {
                mint: ctx.accounts.token_mint.to_account_info(),
                from: ctx.accounts.user_token_account.to_account_info(),
                authority: ctx.accounts.user.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::burn(cpi_ctx, burn_amount)?;
        }

        // Record the vote
        let user_vote = &mut ctx.accounts.user_vote;
        user_vote.user = ctx.accounts.user.key();
        user_vote.round = voting_round.round;
        user_vote.votes = votes.clone();
        user_vote.total_cost = total_cost;
        user_vote.total_voting_power = total_voting_power;
        user_vote.has_voted = true;
        user_vote.timestamp = current_time;

        // Update round stats
        let voting_round = &mut ctx.accounts.voting_round;
        voting_round.total_votes = voting_round.total_votes.checked_add(1).unwrap();
        voting_round.total_voting_power = voting_round.total_voting_power.checked_add(total_voting_power).unwrap();

        msg!("User {} voted with {} power", 
            ctx.accounts.user.key(),
            total_voting_power
        );
        
        Ok(())
    }

    /// End voting and tally results (only authority)
    pub fn end_voting(ctx: Context<EndVoting>) -> Result<()> {
        let voting_round = &mut ctx.accounts.voting_round;
        let current_time = Clock::get()?.unix_timestamp;
        
        require!(
            current_time >= voting_round.end_time,
            VotingError::VotingNotEnded
        );
        
        voting_round.is_active = false;
        
        msg!("Voting ended for round {}", voting_round.round);
        msg!("Total votes: {}", voting_round.total_votes);
        msg!("Total voting power: {}", voting_round.total_voting_power);
        
        Ok(())
    }

    /// Record submission results (only authority)
    pub fn record_results(
        ctx: Context<RecordResults>,
        results: Vec<SubmissionResult>,
    ) -> Result<()> {
        let voting_round = &ctx.accounts.voting_round;
        
        require!(!voting_round.is_active, VotingError::VotingStillActive);

        for result in &results {
            msg!(
                "Submission {}: {} votes, {} power",
                result.submission_id,
                result.vote_count,
                result.total_voting_power
            );
        }

        msg!("Recorded {} results", results.len());
        
        Ok(())
    }

    /// Update voting parameters (only authority)
    pub fn update_params(
        ctx: Context<UpdateVoting>,
        vote_cost: u64,
        voting_duration: i64,
    ) -> Result<()> {
        let voting_state = &mut ctx.accounts.voting_state;
        voting_state.vote_cost = vote_cost;
        voting_state.voting_duration = voting_duration;

        msg!("Updated params - Cost: {}, Duration: {}s", vote_cost, voting_duration);
        
        Ok(())
    }

    /// Get voting results for a round
    pub fn get_results(ctx: Context<GetResults>) -> Result<VotingRound> {
        Ok(ctx.accounts.voting_round.clone())
    }
}

/// Calculate voting power using quadratic formula: sqrt(tokens)
fn calculate_voting_power(tokens: u64) -> u64 {
    // Scale tokens to actual amount (with decimals)
    let scaled_tokens = tokens;
    
    // Integer square root
    integer_sqrt(scaled_tokens)
}

/// Integer square root using binary search
fn integer_sqrt(n: u64) -> u64 {
    if n < 2 {
        return n;
    }
    
    let mut low = 1u64;
    let mut high = n;
    let mut result = 1u64;
    
    while low <= high {
        let mid = low + (high - low) / 2;
        let mid_squared = mid.checked_mul(mid).unwrap_or(u64::MAX);
        
        if mid_squared == n {
            return mid;
        } else if mid_squared < n {
            low = mid + 1;
            result = mid;
        } else {
            high = mid - 1;
        }
    }
    
    result
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct VoteAllocation {
    pub submission_id: Pubkey,
    pub tokens: u64, // Amount of tokens allocated to this submission
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct SubmissionResult {
    pub submission_id: Pubkey,
    pub vote_count: u32,
    pub total_voting_power: u64,
}

#[derive(Accounts)]
pub struct InitializeVoting<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + VotingState::SIZE,
        seeds = [b"voting_state"],
        bump
    )]
    pub voting_state: Account<'info, VotingState>,
    
    pub token_mint: Account<'info, anchor_spl::token::Mint>,
    
    /// CHECK: Treasury account
    pub treasury: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct StartVoting<'info> {
    #[account(
        seeds = [b"voting_state"],
        bump = voting_state.bump,
        has_one = authority @ VotingError::Unauthorized
    )]
    pub voting_state: Account<'info, VotingState>,
    
    #[account(
        init,
        payer = authority,
        space = 8 + VotingRound::SIZE,
        seeds = [
            b"voting_round",
            round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub voting_round: Account<'info, VotingRound>,
    
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
    
    /// CHECK: Round number
    #[account(constraint = round > 0)]
    pub round: u32,
}

#[derive(Accounts)]
pub struct CastVote<'info> {
    #[account(
        seeds = [b"voting_state"],
        bump = voting_state.bump
    )]
    pub voting_state: Account<'info, VotingState>,
    
    #[account(
        mut,
        seeds = [
            b"voting_round",
            voting_round.round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub voting_round: Account<'info, VotingRound>,
    
    #[account(
        init,
        payer = user,
        space = 8 + UserVote::SIZE,
        seeds = [
            b"user_vote",
            user.key().as_ref(),
            voting_round.round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub user_vote: Account<'info, UserVote>,
    
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,
    
    pub token_mint: Account<'info, anchor_spl::token::Mint>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct EndVoting<'info> {
    #[account(
        mut,
        seeds = [b"voting_state"],
        bump = voting_state.bump,
        has_one = authority @ VotingError::Unauthorized
    )]
    pub voting_state: Account<'info, VotingState>,
    
    #[account(
        mut,
        seeds = [
            b"voting_round",
            voting_round.round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub voting_round: Account<'info, VotingRound>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct RecordResults<'info> {
    #[account(
        seeds = [b"voting_state"],
        bump = voting_state.bump,
        has_one = authority @ VotingError::Unauthorized
    )]
    pub voting_state: Account<'info, VotingState>,
    
    #[account(
        seeds = [
            b"voting_round",
            voting_round.round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub voting_round: Account<'info, VotingRound>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct UpdateVoting<'info> {
    #[account(
        mut,
        seeds = [b"voting_state"],
        bump = voting_state.bump,
        has_one = authority @ VotingError::Unauthorized
    )]
    pub voting_state: Account<'info, VotingState>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct GetResults<'info> {
    pub voting_state: Account<'info, VotingState>,
    
    #[account(
        seeds = [
            b"voting_round",
            voting_round.round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub voting_round: Account<'info, VotingRound>,
}

#[account]
#[derive(Clone)]
pub struct VotingState {
    pub authority: Pubkey,
    pub token_mint: Pubkey,
    pub treasury: Pubkey,
    pub vote_cost: u64,
    pub voting_duration: i64,
    pub bump: u8,
}

impl VotingState {
    pub const SIZE: usize = 32 + 32 + 32 + 8 + 8 + 1;
}

#[account]
#[derive(Clone)]
pub struct VotingRound {
    pub round: u32,
    pub start_time: i64,
    pub end_time: i64,
    pub total_votes: u32,
    pub total_voting_power: u64,
    pub is_active: bool,
    pub submission_count: u8,
}

impl VotingRound {
    pub const SIZE: usize = 4 + 8 + 8 + 4 + 8 + 1 + 1;
}

#[account]
pub struct UserVote {
    pub user: Pubkey,
    pub round: u32,
    pub votes: Vec<VoteAllocation>,
    pub total_cost: u64,
    pub total_voting_power: u64,
    pub has_voted: bool,
    pub timestamp: i64,
}

impl UserVote {
    // Base size + space for up to 10 vote allocations
    pub const SIZE: usize = 32 + 4 + 4 + (10 * (32 + 8)) + 8 + 8 + 1 + 8;
}

#[error_code]
pub enum VotingError {
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Voting is not active")]
    VotingNotActive,
    #[msg("Voting has ended")]
    VotingEnded,
    #[msg("Voting has not ended yet")]
    VotingNotEnded,
    #[msg("Voting is still active")]
    VotingStillActive,
    #[msg("Already voted in this round")]
    AlreadyVoted,
    #[msg("Insufficient token balance")]
    InsufficientBalance,
    #[msg("Invalid submission")]
    InvalidSubmission,
    #[msg("Too many allocations")]
    TooManyAllocations,
}
