use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

// Treasury contract for $REEL
declare_id!("ReEL444444444444444444444444444444444444444");

/// 5% treasury fee on submissions
pub const SUBMISSION_FEE_BPS: u16 = 500;
/// 1% treasury fee on votes
pub const VOTING_FEE_BPS: u16 = 100;
pub const BPS_DENOMINATOR: u16 = 10_000;

#[program]
pub mod reel_treasury {
    use super::*;

    /// Initialize the treasury
    pub fn initialize(ctx: Context<InitializeTreasury>) -> Result<()> {
        let treasury = &mut ctx.accounts.treasury;
        treasury.authority = ctx.accounts.authority.key();
        treasury.token_mint = ctx.accounts.token_mint.key();
        treasury.total_fees_collected = 0;
        treasury.total_distributed = 0;
        treasury.submission_fee_bps = SUBMISSION_FEE_BPS;
        treasury.voting_fee_bps = VOTING_FEE_BPS;
        treasury.bump = ctx.bumps.treasury;
        
        msg!("Treasury initialized");
        msg!("Submission fee: {}%", SUBMISSION_FEE_BPS as f64 / 100.0);
        msg!("Voting fee: {}%", VOTING_FEE_BPS as f64 / 100.0);
        
        Ok(())
    }

    /// Collect submission fee (5%)
    pub fn collect_submission_fee(ctx: Context<CollectFee>, amount: u64) -> Result<()> {
        let fee_amount = (amount as u128)
            .checked_mul(SUBMISSION_FEE_BPS as u128)
            .unwrap()
            .checked_div(BPS_DENOMINATOR as u128)
            .unwrap() as u64;

        if fee_amount > 0 {
            let cpi_accounts = Transfer {
                from: ctx.accounts.from_token_account.to_account_info(),
                to: ctx.accounts.treasury_token_account.to_account_info(),
                authority: ctx.accounts.payer.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::transfer(cpi_ctx, fee_amount)?;
            
            let treasury = &mut ctx.accounts.treasury;
            treasury.total_fees_collected = treasury.total_fees_collected.checked_add(fee_amount).unwrap();
            
            msg!("Collected submission fee: {} $REEL", fee_amount);
        }
        
        Ok(())
    }

    /// Collect voting fee (1%)
    pub fn collect_voting_fee(ctx: Context<CollectFee>, amount: u64) -> Result<()> {
        let fee_amount = (amount as u128)
            .checked_mul(VOTING_FEE_BPS as u128)
            .unwrap()
            .checked_div(BPS_DENOMINATOR as u128)
            .unwrap() as u64;

        if fee_amount > 0 {
            let cpi_accounts = Transfer {
                from: ctx.accounts.from_token_account.to_account_info(),
                to: ctx.accounts.treasury_token_account.to_account_info(),
                authority: ctx.accounts.payer.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::transfer(cpi_ctx, fee_amount)?;
            
            let treasury = &mut ctx.accounts.treasury;
            treasury.total_fees_collected = treasury.total_fees_collected.checked_add(fee_amount).unwrap();
            
            msg!("Collected voting fee: {} $REEL", fee_amount);
        }
        
        Ok(())
    }

    /// Distribute treasury funds (only authority)
    pub fn distribute(ctx: Context<Distribute>, amount: u64) -> Result<()> {
        let treasury = &ctx.accounts.treasury;
        let seeds = &[
            b"treasury".as_ref(),
            treasury.token_mint.as_ref(),
            &[treasury.bump],
        ];
        
        let cpi_accounts = Transfer {
            from: ctx.accounts.treasury_token_account.to_account_info(),
            to: ctx.accounts.recipient_token_account.to_account_info(),
            authority: ctx.accounts.treasury.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, &[seeds]);
        
        token::transfer(cpi_ctx, amount)?;
        
        let treasury = &mut ctx.accounts.treasury;
        treasury.total_distributed = treasury.total_distributed.checked_add(amount).unwrap();
        
        msg!("Distributed {} $REEL to {}", amount, ctx.accounts.recipient.key());
        
        Ok(())
    }

    /// Update fee rates (only authority)
    pub fn update_fees(
        ctx: Context<UpdateTreasury>,
        submission_fee_bps: u16,
        voting_fee_bps: u16,
    ) -> Result<()> {
        require!(
            submission_fee_bps <= 1000 && voting_fee_bps <= 1000,
            TreasuryError::InvalidFeeRate
        );
        
        let treasury = &mut ctx.accounts.treasury;
        treasury.submission_fee_bps = submission_fee_bps;
        treasury.voting_fee_bps = voting_fee_bps;
        
        msg!("Updated fees - Submission: {}%, Voting: {}%", 
            submission_fee_bps as f64 / 100.0,
            voting_fee_bps as f64 / 100.0
        );
        
        Ok(())
    }

    /// Get treasury balance
    pub fn get_balance(ctx: Context<GetBalance>) -> Result<u64> {
        let balance = ctx.accounts.treasury_token_account.amount;
        msg!("Treasury balance: {} $REEL", balance);
        Ok(balance)
    }
}

#[derive(Accounts)]
pub struct InitializeTreasury<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Treasury::SIZE,
        seeds = [b"treasury", token_mint.key().as_ref()],
        bump
    )]
    pub treasury: Account<'info, Treasury>,
    
    pub token_mint: Account<'info, anchor_spl::token::Mint>,
    
    #[account(
        init,
        payer = authority,
        token::mint = token_mint,
        token::authority = treasury
    )]
    pub treasury_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct CollectFee<'info> {
    #[account(
        mut,
        seeds = [b"treasury", treasury.token_mint.as_ref()],
        bump = treasury.bump
    )]
    pub treasury: Account<'info, Treasury>,
    
    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub from_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub payer: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Distribute<'info> {
    #[account(
        mut,
        seeds = [b"treasury", treasury.token_mint.as_ref()],
        bump = treasury.bump,
        has_one = authority @ TreasuryError::Unauthorized
    )]
    pub treasury: Account<'info, Treasury>,
    
    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,
    
    /// CHECK: Recipient account
    pub recipient: UncheckedAccount<'info>,
    
    #[account(
        mut,
        constraint = recipient_token_account.owner == recipient.key() @ TreasuryError::InvalidRecipient
    )]
    pub recipient_token_account: Account<'info, TokenAccount>,
    
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UpdateTreasury<'info> {
    #[account(
        mut,
        seeds = [b"treasury", treasury.token_mint.as_ref()],
        bump = treasury.bump,
        has_one = authority @ TreasuryError::Unauthorized
    )]
    pub treasury: Account<'info, Treasury>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct GetBalance<'info> {
    pub treasury: Account<'info, Treasury>,
    
    pub treasury_token_account: Account<'info, TokenAccount>,
}

#[account]
pub struct Treasury {
    pub authority: Pubkey,
    pub token_mint: Pubkey,
    pub total_fees_collected: u64,
    pub total_distributed: u64,
    pub submission_fee_bps: u16,
    pub voting_fee_bps: u16,
    pub bump: u8,
}

impl Treasury {
    pub const SIZE: usize = 32 + 32 + 8 + 8 + 2 + 2 + 1;
}

#[error_code]
pub enum TreasuryError {
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Invalid fee rate")]
    InvalidFeeRate,
    #[msg("Invalid recipient")]
    InvalidRecipient,
    #[msg("Insufficient treasury balance")]
    InsufficientBalance,
}
