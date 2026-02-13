import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { lookupAddresses } from '@cartridge/controller';
import { isValidStarknetAddress, normalizeStarknetAddress } from '@/lib/starknet';
import { buildUplineAddresses } from '@/lib/referralUpline';
import { buildLeaderboard } from '@/lib/leaderboard';

const STARKNET_RPC_URL = process.env.STARKNET_RPC;

// CORS: whitelist client origins that are allowed to call this API from browsers.
const ALLOWED_ORIGINS = new Set<string>([
  'https://death-mountain-coral.vercel.app',
  'https://loot-referral.io',
  'http://localhost:3000',
]);

function buildCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get('origin');
  const isAllowed = origin ? ALLOWED_ORIGINS.has(origin) : false;

  // If the origin isn't explicitly allowed, omit ACAO so browsers block it.
  if (!isAllowed || !origin) {
    return { Vary: 'Origin' };
  }

  // Echo back the allowed origin (required when using a whitelist).
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    // For preflight, browsers send the requested headers in this field; echoing it is simplest.
    'Access-Control-Allow-Headers':
      request.headers.get('access-control-request-headers') ?? 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function withCorsHeaders(request: NextRequest, headersInit?: HeadersInit): Headers {
  const headers = new Headers(headersInit);
  const cors = buildCorsHeaders(request);
  for (const [k, v] of Object.entries(cors)) headers.set(k, v);
  return headers;
}

if (!STARKNET_RPC_URL) {
  throw new Error(
    'Missing STARKNET_RPC environment variable. ' +
    'This server-only variable is required for referral creation. ' +
    'Add it to your .env.local file (without NEXT_PUBLIC_ prefix).'
  );
}

// TypeScript assertion: STARKNET_RPC_URL is guaranteed to be defined after the check above
const STARKNET_RPC: string = STARKNET_RPC_URL;

function parseBlockNumber(value: any): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;

  const v = value.trim().toLowerCase();
  if (!v) return null;
  if (v.startsWith('0x')) {
    const n = parseInt(v, 16);
    return Number.isFinite(n) ? n : null;
  }
  if (/^\d+$/.test(v)) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  }
  if (/^[0-9a-f]+$/.test(v)) {
    const n = parseInt(`0x${v}`, 16);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

async function rpcRequest<T = any>(method: string, params: any[]): Promise<T> {
  const response = await fetch(STARKNET_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });

  if (!response.ok) {
    throw new Error(`[REFERRAL] RPC ${method} failed: ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  if (payload?.error) {
    throw new Error(`[REFERRAL] RPC ${method} error: ${JSON.stringify(payload.error)}`);
  }
  return payload?.result as T;
}

async function getLatestBlockNumber(): Promise<number> {
  const result: any = await rpcRequest('starknet_blockHashAndNumber', []);
  const blockNumber = parseBlockNumber(result?.block_number ?? result);
  if (blockNumber === null) {
    throw new Error(`[REFERRAL] Unexpected blockHashAndNumber result: ${JSON.stringify(result)}`);
  }
  return blockNumber;
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: withCorsHeaders(request),
  });
}

/**
 * POST /api/referrals
 * Create a new referral mapping
 */
export async function POST(request: NextRequest) {
  try {
    // Basic abuse protection: limit referral creation per IP.
    const ip = getClientIp(request);
    const rl = rateLimit({ key: `referrals:post:${ip}`, limit: 20, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: withCorsHeaders(request, {
            'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)),
          }),
        }
      );
    }

    const body = await request.json();
    const refereeAddressRaw = typeof body?.referee_address === 'string' ? body.referee_address.trim() : '';
    const referrerAddressRaw = typeof body?.referrer_address === 'string' ? body.referrer_address.trim() : '';

    // Validate input
    if (!refereeAddressRaw || !referrerAddressRaw) {
      return NextResponse.json(
        { error: 'Missing required fields: referee_address and referrer_address' },
        { status: 400, headers: withCorsHeaders(request) }
      );
    }

    // Validate Starknet address format (starts with 0x and up to 64 hex chars)
    // Allow shorter lengths because Starknet addresses may omit leading zeros
    if (!isValidStarknetAddress(refereeAddressRaw) || !isValidStarknetAddress(referrerAddressRaw)) {
      return NextResponse.json(
        { error: 'Invalid Starknet address format' },
        { status: 400, headers: withCorsHeaders(request) }
      );
    }

    const referee_address = normalizeStarknetAddress(refereeAddressRaw);
    const referrer_address = normalizeStarknetAddress(referrerAddressRaw);

    if (!referee_address || !referrer_address) {
      return NextResponse.json(
        { error: 'Invalid Starknet address format' },
        { status: 400, headers: withCorsHeaders(request) }
      );
    }

    // Prevent self-referral
    if (referee_address === referrer_address) {
      return NextResponse.json(
        { error: 'Cannot refer yourself' },
        { status: 400, headers: withCorsHeaders(request) }
      );
    }

    // Get current block number to ensure we only count games played AFTER referral creation
    const currentBlock = await getLatestBlockNumber();
    console.log(`[REFERRAL] Creating referral at block ${currentBlock}`);

    // Lookup usernames for both referee and referrer
    let referee_username: string | undefined;
    let referrer_username: string | undefined;
    
    try {
      const addressMap = await lookupAddresses([referee_address, referrer_address]);
      referee_username = addressMap.get(referee_address) || undefined;
      referrer_username = addressMap.get(referrer_address) || undefined;
      console.log(`[REFERRAL] Username lookup: referee="${referee_username}", referrer="${referrer_username}"`);
    } catch (usernameError) {
      // Log but don't fail - usernames are optional
      console.warn('[REFERRAL] Failed to lookup usernames:', usernameError);
    }

    // Fetch referrer's upline (if any), then build new referee upline list
    const { data: referrerRow, error: referrerLookupError } = await supabaseAdmin
      .from('referrals')
      .select('upline_addresses')
      .eq('referee_address', referrer_address)
      .maybeSingle();

    if (referrerLookupError) {
      throw referrerLookupError;
    }

    const upline_addresses = buildUplineAddresses(referrer_address, referrerRow?.upline_addresses || []);

    // Insert referral mapping
    const { data, error } = await supabaseAdmin
      .from('referrals')
      .insert({
        referee_address,
        referrer_address,
        upline_addresses,
        referee_username,
        referrer_username,
        has_played: false,
        last_checked_block: currentBlock,  // Set to current block, not 0!
      })
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation (referee already exists)
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Referral already exists for this address' },
          { status: 409, headers: withCorsHeaders(request) }
        );
      }
      throw error;
    }

    // Ensure the referee has a referral_points row (so they can appear later as a referrer)
    const { error: pointsError } = await supabaseAdmin
      .from('referral_points')
      .upsert(
        {
          address: referee_address,
          direct_games: 0,
          level2_games: 0,
          level3_games: 0,
          points_total: 0,
        },
        { onConflict: 'address' }
      );

    if (pointsError) {
      try {
        const rollbackQuery = supabaseAdmin.from('referrals').delete();
        if (data?.id) {
          rollbackQuery.eq('id', data.id);
        } else {
          rollbackQuery.eq('referee_address', referee_address);
        }
        const { error: rollbackError } = await rollbackQuery;
        if (rollbackError) {
          console.error('[REFERRAL] Failed to rollback referral insert after points error:', rollbackError);
        }
      } catch (rollbackError) {
        console.error('[REFERRAL] Failed to rollback referral insert after points error:', rollbackError);
      }
      throw pointsError;
    }

    return NextResponse.json({ success: true, data }, { status: 201, headers: withCorsHeaders(request) });
  } catch (error: any) {
    console.error('Error creating referral:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500, headers: withCorsHeaders(request) }
    );
  }
}

/**
 * GET /api/referrals
 * Get leaderboard data
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const leaderboard = searchParams.get('leaderboard') === 'true';

    if (leaderboard) {
      // Public endpoint, but keep it cheap:
      // - cached at CDN (s-maxage)
      // - only aggregated output (no raw rows)

      const { data: pointsRows, error: pointsError } = await supabaseAdmin
        .from('referral_points')
        .select('address, direct_games, level2_games, level3_games, points_total')
        .gt('points_total', 0)
        .order('points_total', { ascending: false })
        .limit(100);

      if (pointsError) throw pointsError;

      const addressSet = new Set<string>();
      (pointsRows || []).forEach((row) => {
        if (!row?.address) return;
        const normalized = normalizeStarknetAddress(row.address);
        if (normalized) addressSet.add(normalized);
        addressSet.add(row.address.toLowerCase().trim());
      });
      const addresses = Array.from(addressSet);
      let referralRows: Array<{ referrer_address: string; referrer_username?: string | null }> = [];

      if (addresses.length > 0) {
        const { data: referralsData, error: referralsError } = await supabaseAdmin
          .from('referrals')
          .select('referrer_address, referrer_username')
          .in('referrer_address', addresses);

        if (referralsError) throw referralsError;
        referralRows = referralsData || [];
      }

      const leaderboardData = buildLeaderboard(pointsRows || [], referralRows).slice(0, 100);

      return NextResponse.json(
        { data: leaderboardData },
        {
          headers: withCorsHeaders(request, {
            // Let CDN cache; clients can "refresh" safely without hammering Supabase.
            'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300',
          }),
        }
      );
    }

    // Do not expose raw referral rows publicly.
    return NextResponse.json(
      { error: 'Not found' },
      {
        status: 404,
        headers: withCorsHeaders(request, {
          'Cache-Control': 'no-store',
        }),
      }
    );
  } catch (error: any) {
    console.error('Error fetching referrals:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500, headers: withCorsHeaders(request) }
    );
  }
}
