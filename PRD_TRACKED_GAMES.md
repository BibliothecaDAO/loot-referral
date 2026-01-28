# PRD: Multi-Game Tracking (Tracked Games)

## Problem
Blitz runs multiple game contracts over time. The referral verifier currently relies on a static list of contract addresses and a single global start point, which makes it slow to add new games and risky to miss events if configs drift.

## Goals
- Allow adding a new game contract and its starting block without code changes.
- Support multiple active game contracts at once.
- Avoid missing events and avoid re-scanning old blocks unnecessarily.
- Keep the leaderboard accurate and up-to-date for all tracked games.

## Non-goals
- Public, permissionless game registration without moderation.
- Full chain indexer or historic backfill beyond provided start blocks.
- End-user analytics beyond leaderboard points.

## Users
- Admin/operator: manages tracked games and keeps verification accurate.
- Contributor (optional): can propose a new game address if public access is desired.

## User Stories
- As an admin, I can add a new game contract and start block so referrals count games from that point forward.
- As an admin, I can disable a game if it is deprecated or incorrect.
- As an admin, I can see a list of tracked games and their scan status.
- As a contributor (optional), I can suggest a game to track and include its start block.

## Functional Requirements
- Create, edit, and disable tracked games via a UI.
- Each game has: address (required), start block (required), enabled flag, and optional label.
- The verifier reads tracked games from the database and scans each enabled game.
- New games begin scanning at their start block and never scan earlier blocks.
- Duplicate addresses are rejected.

## System Requirements
- Verification remains bounded in time and does not repeatedly scan old blocks.
- New games do not break existing referral counts.
- The system supports multiple contracts concurrently.

## Access Control
- Admin-only access to view/manage games, gated by a simple password prompt.
- Admins can add, edit, and disable tracked games.

## UX Outline
- Admin page gated by a password field (no existing admin pattern to reuse).
- Listing of tracked games (label, address, start block, enabled, last scanned block).
- Add form with validation and inline errors.
- Edit/disable actions per game; start block can be changed.

## Success Metrics
- Time to add a new game: < 2 minutes.
- No missed paid-entry events after a new game is added.
- Verification runtime remains within existing cron limits.

## Risks
- Incorrect start blocks cause missed points or inflated scans.
- Public access could be abused unless moderated.

## Decisions
- Admin-only.
- Start block is editable by admins.
- Human-readable label is supported.
- Tracked games are required in DB (no env fallback).
