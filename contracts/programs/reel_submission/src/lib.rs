use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Token, TokenAccount, Transfer};

// Submission contract for $REEL
declare_id!("ReEL222222222222222222222222222222222222222");

/// Cost to submit a prompt: 10,000 $REEL
pub const SUBMISSION_COST: u64 = 10_000_000_000_000; // 10,000 with 9 decimals

/// Cost for priority queue skip: 25,000 $REEL
pub const PRIORITY_COST: u64 = 25_000_000_000_000; // 25,000 with 9 decimals

/// Number of lottery slots per round
pub const LOTTERY_SLOTS: u8 = 40;

/// Number of priority slots per round
pub const PRIORITY_SLOTS: u8 = 10;

/// Round duration in seconds (7 days)
pub const ROUND_DURATION: i64 = 7 * 24 * 60 * 60;

#[program]
pub mod reel_submission {
    use super::*;

    /// Initialize the submission system
    pub fn initialize(ctx: Context<InitializeSubmission>) -> Result<()> {
        let submission_state = &mut ctx.accounts.submission_state;
        submission_state.authority = ctx.accounts.authority.key();
        submission_state.token_mint = ctx.accounts.token_mint.key();
        submission_state.treasury = ctx.accounts.treasury.key();
        submission_state.current_round = 1;
        submission_state.submission_cost = SUBMISSION_COST;
        submission_state.priority_cost = PRIORITY_COST;
        submission_state.lottery_slots = LOTTERY_SLOTS;
        submission_state.priority_slots = PRIORITY_SLOTS;
        submission_state.round_start_time = Clock::get()?.unix_timestamp;
        submission_state.bump = ctx.bumps.submission_state;
        
        msg!("Submission system initialized");
        msg!("Submission cost: {} $REEL", SUBMISSION_COST / 1_000_000_000);
        msg!("Priority cost: {} $REEL", PRIORITY_COST / 1_000_000_000);
        
        Ok(())
    }

    /// Enter the lottery for a submission slot
    pub fn enter_lottery(ctx: Context<EnterLottery>) -> Result<()> {
        let current_time = Clock::get()?.unix_timestamp;
        let submission_state = &ctx.accounts.submission_state;
        
        // Check if round is still active
        require!(
            current_time < submission_state.round_start_time + ROUND_DURATION,
            SubmissionError::RoundEnded
        );
        
        // Check if user already entered this round
        require!(
            !ctx.accounts.lottery_entry.entered,
            SubmissionError::AlreadyEntered
        );
        
        // Calculate voting weight based on token holdings and time held
        let token_balance = ctx.accounts.user_token_account.amount;
        require!(
            token_balance > 0,
            SubmissionError::InsufficientTokens
        );
        
        // Weight = sqrt(tokens) * time_multiplier
        let time_held = current_time.saturating_sub(ctx.accounts.lottery_entry.first_holding_time);
        let time_multiplier = calculate_time_multiplier(time_held);
        let voting_weight = calculate_voting_weight(token_balance, time_multiplier);
        
        // Burn the submission cost
        let burn_amount = submission_state.submission_cost;
        
        // Collect treasury fee (5%)
        let treasury_fee = (burn_amount as u128)
            .checked_mul(500)
            .unwrap()
            .checked_div(10_000)
            .unwrap() as u64;
        
        let actual_burn = burn_amount.checked_sub(treasury_fee).unwrap();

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
        let cpi_accounts = Burn {
            mint: ctx.accounts.token_mint.to_account_info(),
            from: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::burn(cpi_ctx, actual_burn)?;

        // Update lottery entry
        let lottery_entry = &mut ctx.accounts.lottery_entry;
        lottery_entry.user = ctx.accounts.user.key();
        lottery_entry.round = submission_state.current_round;
        lottery_entry.voting_weight = voting_weight;
        lottery_entry.entered = true;
        lottery_entry.is_priority = false;
        lottery_entry.entry_time = current_time;
        
        // Update round stats
        let round_stats = &mut ctx.accounts.round_stats;
        round_stats.total_entries = round_stats.total_entries.checked_add(1).unwrap();
        round_stats.total_burned = round_stats.total_burned.checked_add(burn_amount).unwrap();
        
        msg!("User {} entered lottery with weight {}", 
            ctx.accounts.user.key(), 
            voting_weight
        );
        
        Ok(())
    }

    /// Enter with priority (skip lottery)
    pub fn enter_priority(ctx: Context<EnterPriority>) -> Result<()> {
        let current_time = Clock::get()?.unix_timestamp;
        let submission_state = &ctx.accounts.submission_state;
        
        // Check if round is still active
        require!(
            current_time < submission_state.round_start_time + ROUND_DURATION,
            SubmissionError::RoundEnded
        );

        // Check priority slots availability
        let round_stats = &ctx.accounts.round_stats;
        require!(
            round_stats.priority_entries < submission_state.priority_slots as u32,
            SubmissionError::PrioritySlotsFull
        );

        // Check if user already entered this round
        require!(
            !ctx.accounts.lottery_entry.entered,
            SubmissionError::AlreadyEntered
        );

        // Burn the priority cost
        let burn_amount = submission_state.priority_cost;
        
        // Collect treasury fee (5%)
        let treasury_fee = (burn_amount as u128)
            .checked_mul(500)
            .unwrap()
            .checked_div(10_000)
            .unwrap() as u64;
        
        let actual_burn = burn_amount.checked_sub(treasury_fee).unwrap();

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
        let cpi_accounts = Burn {
            mint: ctx.accounts.token_mint.to_account_info(),
            from: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::burn(cpi_ctx, actual_burn)?;

        // Update lottery entry
        let lottery_entry = &mut ctx.accounts.lottery_entry;
        lottery_entry.user = ctx.accounts.user.key();
        lottery_entry.round = submission_state.current_round;
        lottery_entry.voting_weight = 0; // Priority entries don't need weight
        lottery_entry.entered = true;
        lottery_entry.is_priority = true;
        lottery_entry.entry_time = current_time;
        lottery_entry.selected = true; // Auto-selected

        // Update round stats
        let round_stats = &mut ctx.accounts.round_stats;
        round_stats.priority_entries = round_stats.priority_entries.checked_add(1).unwrap();
        round_stats.total_burned = round_stats.total_burned.checked_add(burn_amount).unwrap();

        msg!("User {} entered priority queue", ctx.accounts.user.key());
        
        Ok(())
    }

    /// Submit a prompt (only for selected users)
    pub fn submit_prompt(
        ctx: Context<SubmitPrompt>,
        prompt_hash: [u8; 32],
        metadata_uri: String,
    ) -> Result<()> {
        require!(
            ctx.accounts.lottery_entry.selected,
            SubmissionError::NotSelected
        );
        
        require!(
            !ctx.accounts.lottery_entry.submitted,
            SubmissionError::AlreadySubmitted
        );

        require!(
            metadata_uri.len() <= 200,
            SubmissionError::MetadataTooLong
        );

        let submission = &mut ctx.accounts.submission;
        submission.user = ctx.accounts.user.key();
        submission.round = ctx.accounts.submission_state.current_round;
        submission.prompt_hash = prompt_hash;
        submission.metadata_uri = metadata_uri;
        submission.timestamp = Clock::get()?.unix_timestamp;
        submission.votes = 0;
        submission.voting_power = 0;

        let lottery_entry = &mut ctx.accounts.lottery_entry;
        lottery_entry.submitted = true;

        msg!("User {} submitted prompt for round {}", 
            ctx.accounts.user.key(),
            submission.round
        );
        
        Ok(())
    }

    /// Select lottery winners (only authority)
    pub fn select_winners(ctx: Context<SelectWinners>, winners: Vec<Pubkey>) -> Result<()> {
        let submission_state = &ctx.accounts.submission_state;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Can only select after round ends
        require!(
            current_time >= submission_state.round_start_time + ROUND_DURATION,
            SubmissionError::RoundNotEnded
        );

        require!(
            winners.len() <= submission_state.lottery_slots as usize,
            SubmissionError::TooManyWinners
        );

        // Mark winners as selected
        for winner in winners {
            msg!("Selected winner: {}", winner);
            // In a real implementation, we'd update each winner's lottery entry
        }

        msg!("Selected {} lottery winners", winners.len());
        
        Ok(())
    }

    /// Start a new round (only authority)
    pub fn start_new_round(ctx: Context<StartNewRound>) -> Result<()> {
        let submission_state = &mut ctx.accounts.submission_state;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Ensure previous round ended
        require!(
            current_time >= submission_state.round_start_time + ROUND_DURATION,
            SubmissionError::RoundNotEnded
        );

        submission_state.current_round = submission_state.current_round.checked_add(1).unwrap();
        submission_state.round_start_time = current_time;

        msg!("Started round {}", submission_state.current_round);
        
        Ok(())
    }

    /// Update costs (only authority)
    pub fn update_costs(
        ctx: Context<UpdateSubmission>,
        submission_cost: u64,
        priority_cost: u64,
    ) -> Result<()> {
        let submission_state = &mut ctx.accounts.submission_state;
        submission_state.submission_cost = submission_cost;
        submission_state.priority_cost = priority_cost;

        msg!("Updated costs - Submission: {}, Priority: {}", 
            submission_cost, 
            priority_cost
        );
        
        Ok(())
    }
}

/// Calculate time multiplier based on how long tokens have been held
fn calculate_time_multiplier(time_held: i64) -> u64 {
    // 1x for < 7 days, 1.5x for 7-30 days, 2x for > 30 days
    let days_held = time_held / (24 * 60 * 60);
    
    if days_held >= 30 {
        200 // 2x
    } else if days_held >= 7 {
        150 // 1.5x
    } else {
        100 // 1x
    }
}

/// Calculate voting weight: sqrt(tokens) * time_multiplier / 100
fn calculate_voting_weight(token_balance: u64, time_multiplier: u64) -> u64 {
    // Integer square root approximation
    let sqrt_balance = integer_sqrt(token_balance);
    sqrt_balance
        .checked_mul(time_multiplier)
        .unwrap()
        .checked_div(100)
        .unwrap()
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

#[derive(Accounts)]
pub struct InitializeSubmission<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + SubmissionState::SIZE,
        seeds = [b"submission_state"],
        bump
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    pub token_mint: Account<'info, anchor_spl::token::Mint>,
    
    /// CHECK: Treasury account
    pub treasury: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct EnterLottery<'info> {
    #[account(
        mut,
        seeds = [b"submission_state"],
        bump = submission_state.bump
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    #[account(
        init_if_needed,
        payer = user,
        space = 8 + LotteryEntry::SIZE,
        seeds = [
            b"lottery_entry",
            user.key().as_ref(),
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub lottery_entry: Account<'info, LotteryEntry>,
    
    #[account(
        init_if_needed,
        payer = user,
        space = 8 + RoundStats::SIZE,
        seeds = [
            b"round_stats",
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub round_stats: Account<'info, RoundStats>,
    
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
pub struct EnterPriority<'info> {
    #[account(
        mut,
        seeds = [b"submission_state"],
        bump = submission_state.bump
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    #[account(
        init_if_needed,
        payer = user,
        space = 8 + LotteryEntry::SIZE,
        seeds = [
            b"lottery_entry",
            user.key().as_ref(),
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub lottery_entry: Account<'info, LotteryEntry>,
    
    #[account(
        mut,
        seeds = [
            b"round_stats",
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub round_stats: Account<'info, RoundStats>,
    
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
pub struct SubmitPrompt<'info> {
    #[account(
        seeds = [b"submission_state"],
        bump = submission_state.bump
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    #[account(
        mut,
        seeds = [
            b"lottery_entry",
            user.key().as_ref(),
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub lottery_entry: Account<'info, LotteryEntry>,
    
    #[account(
        init,
        payer = user,
        space = 8 + Submission::SIZE,
        seeds = [
            b"submission",
            user.key().as_ref(),
            submission_state.current_round.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub submission: Account<'info, Submission>,
    
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct SelectWinners<'info> {
    #[account(
        mut,
        seeds = [b"submission_state"],
        bump = submission_state.bump,
        has_one = authority @ SubmissionError::Unauthorized
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct StartNewRound<'info> {
    #[account(
        mut,
        seeds = [b"submission_state"],
        bump = submission_state.bump,
        has_one = authority @ SubmissionError::Unauthorized
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct UpdateSubmission<'info> {
    #[account(
        mut,
        seeds = [b"submission_state"],
        bump = submission_state.bump,
        has_one = authority @ SubmissionError::Unauthorized
    )]
    pub submission_state: Account<'info, SubmissionState>,
    
    pub authority: Signer<'info>,
}

#[account]
pub struct SubmissionState {
    pub authority: Pubkey,
    pub token_mint: Pubkey,
    pub treasury: Pubkey,
    pub current_round: u32,
    pub submission_cost: u64,
    pub priority_cost: u64,
    pub lottery_slots: u8,
    pub priority_slots: u8,
    pub round_start_time: i64,
    pub bump: u8,
}

impl SubmissionState {
    pub const SIZE: usize = 32 + 32 + 32 + 4 + 8 + 8 + 1 + 1 + 8 + 1;
}

#[account]
pub struct LotteryEntry {
    pub user: Pubkey,
    pub round: u32,
    pub voting_weight: u64,
    pub entered: bool,
    pub is_priority: bool,
    pub selected: bool,
    pub submitted: bool,
    pub entry_time: i64,
    pub first_holding_time: i64,
}

impl LotteryEntry {
    pub const SIZE: usize = 32 + 4 + 8 + 1 + 1 + 1 + 1 + 8 + 8;
}

#[account]
pub struct RoundStats {
    pub round: u32,
    pub total_entries: u32,
    pub priority_entries: u32,
    pub total_burned: u64,
}

impl RoundStats {
    pub const SIZE: usize = 4 + 4 + 4 + 8;
}

#[account]
pub struct Submission {
    pub user: Pubkey,
    pub round: u32,
    pub prompt_hash: [u8; 32],
    pub metadata_uri: String,
    pub timestamp: i64,
    pub votes: u32,
    pub voting_power: u64,
}

impl Submission {
    // Base size + max metadata URI length (200 chars)
    pub const SIZE: usize = 32 + 4 + 32 + 4 + 200 + 8 + 4 + 8;
}

#[error_code]
pub enum SubmissionError {
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Round has ended")]
    RoundEnded,
    #[msg("Round has not ended yet")]
    RoundNotEnded,
    #[msg("Already entered this round")]
    AlreadyEntered,
    #[msg("Insufficient token balance")]
    InsufficientTokens,
    #[msg("Priority slots are full")]
    PrioritySlotsFull,
    #[msg("Not selected for submission")]
    NotSelected,
    #[msg("Already submitted")]
    AlreadySubmitted,
    #[msg("Metadata URI too long")]
    MetadataTooLong,
    #[msg("Too many winners selected")]
    TooManyWinners,
}
