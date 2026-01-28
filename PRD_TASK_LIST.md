# Loot Survivor Referral Program – PRD Task List

> Source: Project PRD (nested referral rewards, 3-level upline).  
> Scope: backend + database + verification + leaderboard + client integration.

## Backend & Database
- [x] Create `referrals` table migration with upline tracking (L1–L3) and game counters.
- [x] Create `referral_points` table migration for weighted points (direct/L2/L3 + total).
- [x] Create `update_referral_points` RPC to update referral counts + points atomically.
- [x] Update `POST /api/referrals` to:
  - [x] validate addresses + prevent self-referral
  - [x] fetch referrer upline, build new upline (max depth 3)
  - [x] insert referral row with `upline_addresses`
  - [x] initialize `referral_points` row for new referee if missing
- [x] Update `GET /api/referrals?leaderboard=true` to:
  - [x] read from `referral_points`
  - [x] join usernames from `referrals`
  - [x] include players count + weighted points
  - [x] apply caching headers
- [x] Update `/api/verify` to:
  - [x] scan paid-entry events for game contracts
  - [x] map events to referee addresses
  - [x] call `update_referral_points` RPC with new game counts
  - [x] update `last_checked_block` for processed referrals
- [x] Update `/api/cron/verify` to batch the new verify flow.

## Frontend
- [x] Update leaderboard UI to show weighted points + players count from new API response.
- [x] Ensure referral capture + submission remains compatible with new backend.

## Testing (TDD)
- [x] Add a test runner + config (Vitest) and set up environment defaults.
- [x] Unit tests for:
  - [x] Starknet address validation + normalization
  - [x] Upline construction logic
  - [x] Leaderboard shaping logic
  - [x] Paid-entry event mapping to referees
- [x] Mock external dependencies (Supabase, RPC fetch, Cartridge API) where needed.
