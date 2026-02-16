use anchor_lang::prelude::*;
use anchor_spl::token::{self, Burn, Mint, MintTo, Token, TokenAccount, Transfer};

// Constants for $REEL token
declare_id!("ReEL111111111111111111111111111111111111111");

/// 2% burn on transfers (in basis points: 200 = 2%)
pub const BURN_BPS: u16 = 200;
pub const BPS_DENOMINATOR: u16 = 10_000;

/// Initial supply: 1 billion $REEL
pub const INITIAL_SUPPLY: u64 = 1_000_000_000_000_000_000; // 1B with 9 decimals

/// Token decimals
pub const DECIMALS: u8 = 9;

#[program]
pub mod reel_token {
    use super::*;

    /// Initialize the $REEL token mint
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let token_config = &mut ctx.accounts.token_config;
        token_config.authority = ctx.accounts.authority.key();
        token_config.mint = ctx.accounts.mint.key();
        token_config.burn_bps = BURN_BPS;
        token_config.total_burned = 0;
        token_config.transfer_tax_enabled = true;
        
        msg!("$REEL Token initialized");
        msg!("Burn rate: {}%", BURN_BPS as f64 / 100.0);
        
        Ok(())
    }

    /// Mint initial supply to the treasury
    pub fn mint_initial_supply(ctx: Context<MintInitialSupply>, amount: u64) -> Result<()> {
        require!(
            ctx.accounts.authority.key() == ctx.accounts.token_config.authority,
            ReelTokenError::Unauthorized
        );

        let cpi_accounts = MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.treasury_token_account.to_account_info(),
            authority: ctx.accounts.mint_authority.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::mint_to(cpi_ctx, amount)?;
        
        msg!("Minted {} $REEL to treasury", amount);
        
        Ok(())
    }

    /// Transfer tokens with automatic burn
    pub fn transfer_with_burn(ctx: Context<TransferWithBurn>, amount: u64) -> Result<()> {
        let token_config = &ctx.accounts.token_config;
        
        if !token_config.transfer_tax_enabled {
            // Simple transfer without burn
            let cpi_accounts = Transfer {
                from: ctx.accounts.from.to_account_info(),
                to: ctx.accounts.to.to_account_info(),
                authority: ctx.accounts.authority.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::transfer(cpi_ctx, amount)?;
            return Ok(());
        }

        // Calculate burn amount (2%)
        let burn_amount = (amount as u128)
            .checked_mul(token_config.burn_bps as u128)
            .unwrap()
            .checked_div(BPS_DENOMINATOR as u128)
            .unwrap() as u64;
        
        let transfer_amount = amount.checked_sub(burn_amount).unwrap();

        // Burn tokens first
        if burn_amount > 0 {
            let cpi_accounts = Burn {
                mint: ctx.accounts.mint.to_account_info(),
                from: ctx.accounts.from.to_account_info(),
                authority: ctx.accounts.authority.to_account_info(),
            };
            
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            
            token::burn(cpi_ctx, burn_amount)?;
            
            // Update total burned
            let config = &mut ctx.accounts.token_config;
            config.total_burned = config.total_burned.checked_add(burn_amount).unwrap();
            
            msg!("Burned {} $REEL ({}%)", burn_amount, BURN_BPS as f64 / 100.0);
        }

        // Transfer remaining tokens
        let cpi_accounts = Transfer {
            from: ctx.accounts.from.to_account_info(),
            to: ctx.accounts.to.to_account_info(),
            authority: ctx.accounts.authority.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::transfer(cpi_ctx, transfer_amount)?;
        
        msg!("Transferred {} $REEL", transfer_amount);
        
        Ok(())
    }

    /// Burn tokens from an account
    pub fn burn(ctx: Context<BurnTokens>, amount: u64) -> Result<()> {
        let cpi_accounts = Burn {
            mint: ctx.accounts.mint.to_account_info(),
            from: ctx.accounts.token_account.to_account_info(),
            authority: ctx.accounts.authority.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::burn(cpi_ctx, amount)?;
        
        // Update total burned
        let config = &mut ctx.accounts.token_config;
        config.total_burned = config.total_burned.checked_add(amount).unwrap();
        
        msg!("Burned {} $REEL", amount);
        
        Ok(())
    }

    /// Update burn rate (only authority)
    pub fn update_burn_rate(ctx: Context<UpdateConfig>, new_burn_bps: u16) -> Result<()> {
        require!(
            new_burn_bps <= 1000, // Max 10%
            ReelTokenError::InvalidBurnRate
        );
        
        let config = &mut ctx.accounts.token_config;
        config.burn_bps = new_burn_bps;
        
        msg!("Updated burn rate to {}%", new_burn_bps as f64 / 100.0);
        
        Ok(())
    }

    /// Toggle transfer tax (only authority)
    pub fn toggle_transfer_tax(ctx: Context<UpdateConfig>) -> Result<()> {
        let config = &mut ctx.accounts.token_config;
        config.transfer_tax_enabled = !config.transfer_tax_enabled;
        
        msg!(
            "Transfer tax {}",
            if config.transfer_tax_enabled { "enabled" } else { "disabled" }
        );
        
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + TokenConfig::SIZE,
        seeds = [b"token_config"],
        bump
    )]
    pub token_config: Account<'info, TokenConfig>,
    
    #[account(
        init,
        payer = authority,
        mint::decimals = DECIMALS,
        mint::authority = mint_authority,
    )]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: This is the mint authority PDA
    #[account(
        seeds = [b"mint_authority"],
        bump
    )]
    pub mint_authority: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct MintInitialSupply<'info> {
    #[account(
        mut,
        seeds = [b"token_config"],
        bump
    )]
    pub token_config: Account<'info, TokenConfig>,
    
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    
    /// CHECK: This is the mint authority PDA
    #[account(
        seeds = [b"mint_authority"],
        bump
    )]
    pub mint_authority: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,
    
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct TransferWithBurn<'info> {
    #[account(
        mut,
        seeds = [b"token_config"],
        bump
    )]
    pub token_config: Account<'info, TokenConfig>,
    
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub from: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub to: Account<'info, TokenAccount>,
    
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct BurnTokens<'info> {
    #[account(
        mut,
        seeds = [b"token_config"],
        bump
    )]
    pub token_config: Account<'info, TokenConfig>,
    
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub token_account: Account<'info, TokenAccount>,
    
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    #[account(
        mut,
        seeds = [b"token_config"],
        bump,
        has_one = authority @ ReelTokenError::Unauthorized
    )]
    pub token_config: Account<'info, TokenConfig>,
    
    pub authority: Signer<'info>,
}

#[account]
pub struct TokenConfig {
    pub authority: Pubkey,
    pub mint: Pubkey,
    pub burn_bps: u16,
    pub total_burned: u64,
    pub transfer_tax_enabled: bool,
}

impl TokenConfig {
    pub const SIZE: usize = 32 + 32 + 2 + 8 + 1;
}

#[error_code]
pub enum ReelTokenError {
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Invalid burn rate")]
    InvalidBurnRate,
    #[msg("Insufficient balance")]
    InsufficientBalance,
}
