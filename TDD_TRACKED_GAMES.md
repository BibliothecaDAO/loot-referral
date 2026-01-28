# TDD: Tracked Games Management

## Overview
Add a database-backed list of game contracts to track, with an admin UI to manage them. The verifier scans each enabled game from its configured start block and maintains per-contract progress to avoid rescans.

## Data Model
Table: tracked_games
- id (uuid, primary key)
- address (text, unique, not null)
- start_block (bigint, not null)
- last_scanned_block (bigint, not null, default -1)
- enabled (boolean, not null, default true)
- label (text, nullable)
- created_at (timestamptz, default now())
- updated_at (timestamptz, default now())

Constraints
- Unique index on address (normalized).
- start_block >= 0.

## API
- GET /api/games
  - Admin-only; returns all tracked games.

- POST /api/games (admin only)
  - Body: { address, start_block, label? }
  - Validates address format, normalizes, and enforces unique constraint.

- PATCH /api/games/:id (admin only)
  - Updates label, start_block, enabled.
- If start_block is moved forward, last_scanned_block is moved up to start_block - 1.

- DELETE /api/games/:id is not required (disable instead).

Auth
- Introduce ADMIN_API_KEY (env). Required for all endpoints in /api/games.
- UI requires a password to load; store in localStorage and send via header (e.g., x-admin-key).

## Verifier Changes
- Query tracked_games where enabled=true.
- If no tracked games exist, treat as a configuration error (do not fall back to env).
- For each contract:
  - fromBlock = max(start_block, last_scanned_block + 1)
  - toBlock = latestBlockNumber
  - fetch events with PAID_ENTRY_EVENT_KEY
  - countPaidEntriesForReferees(events, lastCheckedByReferee, playerIndex)
- After a full verify run completes (hasMore=false), update last_scanned_block per contract to latestBlockNumber.

## UI
- New admin page: /admin/games
- Password field gates access to load the games list
- List table: label, address, start_block, last_scanned_block, enabled, updated_at
- Add form with address + start block inputs
- Toggle enabled, edit label/start block
- Minimal auth: admin token prompt stored in localStorage; show page only if token present

## Validation Rules
- address must be valid Starknet hex and normalize to canonical form
- start_block must be integer >= 0 and not in the future (soft warning allowed)
- prevent duplicates (by normalized address)

## Migrations
- Create tracked_games table and indexes.
- No env fallback; tracked_games is the single source of truth.

## Testing
Unit tests (Vitest)
- address normalization and validation for game registration
- start_block validation and last_scanned_block clamping
- verifier computes per-contract fromBlock correctly
- verify updates last_scanned_block only when hasMore=false

Integration tests
- POST /api/games rejects invalid addresses and duplicates
- GET /api/games requires admin auth

## Rollout Plan
- Deploy migration
- Set ADMIN_API_KEY in prod
- Seed initial contracts
- Enable admin UI
- Monitor verification runtime and RPC usage

## Decisions
- Admin-only access
- start_block can be edited
