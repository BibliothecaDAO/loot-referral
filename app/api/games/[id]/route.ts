import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { clampLastScannedForStartBlock, parseNonNegativeInteger } from '@/lib/trackedGames';
import { parseBlockNumber } from '@/lib/starknet';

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

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = params?.id;
  if (!id) {
    return NextResponse.json(
      { error: 'Missing game id' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: any = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const updates: Record<string, any> = {};

  if ('label' in body) {
    updates.label = typeof body.label === 'string' && body.label.trim() ? body.label.trim() : null;
  }

  if ('enabled' in body) {
    updates.enabled = Boolean(body.enabled);
  }

  let startBlock: number | null = null;
  if ('start_block' in body) {
    startBlock = parseNonNegativeInteger(body.start_block);
    if (startBlock === null) {
      return NextResponse.json(
        { error: 'Invalid start_block' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    updates.start_block = startBlock;
  }

  if (startBlock !== null) {
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('tracked_games')
      .select('last_scanned_block')
      .eq('id', id)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { error: existingError.message || 'Failed to load game' },
        { status: 500, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!existing) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const lastScanned = parseBlockNumber(existing.last_scanned_block) ?? -1;
    const clamped = clampLastScannedForStartBlock(lastScanned, startBlock);
    if (clamped !== lastScanned) {
      updates.last_scanned_block = clamped;
    }
  }

  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('tracked_games')
    .update(updates)
    .eq('id', id)
    .select('id, address, label, start_block, last_scanned_block, enabled, created_at, updated_at')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update game' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: 'Game not found' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { data },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
