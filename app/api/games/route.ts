import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { normalizeGameAddress, parseNonNegativeInteger } from '@/lib/trackedGames';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

function getAdminKey(request: NextRequest): string | null {
  const headerKey = request.headers.get('x-admin-key');
  if (headerKey) return headerKey;
  const auth = request.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) return auth.slice('Bearer '.length);
  return null;
}

function requireAdmin(request: NextRequest): NextResponse | null {
  if (!ADMIN_API_KEY) {
    return NextResponse.json(
      { error: 'Server misconfigured: ADMIN_API_KEY is not set' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const provided = getAdminKey(request);
  if (!provided || provided !== ADMIN_API_KEY) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const { data, error } = await supabaseAdmin
    .from('tracked_games')
    .select('id, address, label, start_block, last_scanned_block, enabled, created_at, updated_at')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load games' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { data: data || [] },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  let body: any = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const address = normalizeGameAddress(body?.address);
  if (!address) {
    return NextResponse.json(
      { error: 'Invalid game address' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const startBlock = parseNonNegativeInteger(body?.start_block);
  if (startBlock === null) {
    return NextResponse.json(
      { error: 'Invalid start_block' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const label = typeof body?.label === 'string' && body.label.trim() ? body.label.trim() : null;
  const lastScannedBlock = startBlock - 1;

  const { data, error } = await supabaseAdmin
    .from('tracked_games')
    .insert({
      address,
      label,
      start_block: startBlock,
      last_scanned_block: lastScannedBlock,
      enabled: true,
      updated_at: new Date().toISOString(),
    })
    .select('id, address, label, start_block, last_scanned_block, enabled, created_at, updated_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Game address already exists' },
        { status: 409, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create game' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { data },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  );
}
