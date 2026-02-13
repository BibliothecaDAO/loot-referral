'use client';

import { useEffect, useState, type FormEvent } from 'react';

type GameRow = {
  id: string;
  address: string;
  label?: string | null;
  start_block: number | string;
  last_scanned_block: number | string;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
};

const ADMIN_KEY_STORAGE = 'loot_admin_key';

export default function AdminGamesPage() {
  const [adminKey, setAdminKey] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [games, setGames] = useState<GameRow[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newStartBlock, setNewStartBlock] = useState('');

  useEffect(() => {
    const stored = window.localStorage.getItem(ADMIN_KEY_STORAGE);
    if (stored) {
      setAdminKey(stored);
      setKeyInput(stored);
    }
  }, []);

  useEffect(() => {
    if (!adminKey) return;
    void loadGames();
  }, [adminKey]);

  const loadGames = async () => {
    setLoading(true);
    setAuthError(null);
    setStatus(null);
    try {
      const res = await fetch('/api/games', {
        headers: { 'x-admin-key': adminKey },
      });
      if (res.status === 401) {
        setAuthError('Invalid admin password.');
        handleLogout();
        return;
      }
      const payload = await res.json();
      if (!res.ok) {
        setStatus(payload?.error || 'Failed to load games.');
        return;
      }
      setGames(payload?.data || []);
    } catch (err: any) {
      setStatus(err?.message || 'Failed to load games.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setAuthError('Enter the admin password.');
      return;
    }
    setAdminKey(trimmed);
    window.localStorage.setItem(ADMIN_KEY_STORAGE, trimmed);
    setAuthError(null);
  };

  const handleLogout = () => {
    window.localStorage.removeItem(ADMIN_KEY_STORAGE);
    setAdminKey('');
    setKeyInput('');
    setGames([]);
  };

  const updateGameLocal = (id: string, patch: Partial<GameRow>) => {
    setGames((prev) => prev.map((game) => (game.id === id ? { ...game, ...patch } : game)));
  };

  const handleCreate = async () => {
    setStatus(null);
    setAuthError(null);
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({
          label: newLabel,
          address: newAddress,
          start_block: newStartBlock,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setStatus(payload?.error || 'Failed to add game.');
        return;
      }
      setGames((prev) => [...prev, payload.data]);
      setNewLabel('');
      setNewAddress('');
      setNewStartBlock('');
      setStatus('Game added.');
    } catch (err: any) {
      setStatus(err?.message || 'Failed to add game.');
    }
  };

  const handleSave = async (id: string) => {
    const game = games.find((g) => g.id === id);
    if (!game) return;
    setSavingId(id);
    setStatus(null);

    try {
      const res = await fetch(`/api/games/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({
          label: game.label ?? '',
          start_block: game.start_block,
          enabled: game.enabled,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setStatus(payload?.error || 'Failed to update game.');
        return;
      }
      updateGameLocal(id, payload.data);
      setStatus('Changes saved.');
    } catch (err: any) {
      setStatus(err?.message || 'Failed to update game.');
    } finally {
      setSavingId(null);
    }
  };

  if (!adminKey) {
    return (
      <div className="min-h-screen bg-[#0d0c12] text-white px-6 py-16">
        <div className="max-w-lg mx-auto space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-lg">
          <div className="space-y-2">
            <p className="text-sm uppercase tracking-[0.3em] text-white/60">Admin</p>
            <h1 className="text-3xl font-semibold">Tracked Games</h1>
            <p className="text-sm text-white/70">
              Enter the admin password to manage Blitz game contracts.
            </p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Admin password"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
            />
            {authError && <p className="text-sm text-amber-300">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-400/90 px-4 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              Unlock
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0a10] text-white px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/50">Admin</p>
            <h1 className="text-3xl font-semibold">Tracked Games</h1>
            <p className="text-sm text-white/70">
              Manage every Blitz contract the verifier scans.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadGames}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-white/70 hover:bg-white/5"
            >
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-white/70 hover:bg-white/5"
            >
              Lock
            </button>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-[1.2fr_2fr_1fr_auto] items-end rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-white/60">Label</p>
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Blitz: Arena #5"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
            />
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-white/60">Game Address</p>
            <input
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="0x..."
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
            />
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-white/60">Start Block</p>
            <input
              value={newStartBlock}
              onChange={(e) => setNewStartBlock(e.target.value)}
              placeholder="123456"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
            />
          </div>
          <button
            onClick={handleCreate}
            className="rounded-xl bg-amber-400/90 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Add Game
          </button>
        </section>

        {status && <p className="text-sm text-white/70">{status}</p>}

        <section className="rounded-2xl border border-white/10 bg-black/20">
          <div className="grid grid-cols-12 gap-3 border-b border-white/10 px-6 py-3 text-xs uppercase tracking-[0.2em] text-white/50">
            <div className="col-span-3">Label</div>
            <div className="col-span-4">Address</div>
            <div className="col-span-2">Start Block</div>
            <div className="col-span-2">Last Scanned</div>
            <div className="col-span-1 text-right">Enabled</div>
          </div>
          {loading && (
            <div className="px-6 py-6 text-sm text-white/60">Loading games...</div>
          )}
          {!loading && games.length === 0 && (
            <div className="px-6 py-6 text-sm text-white/60">No games configured yet.</div>
          )}
          <div className="divide-y divide-white/10">
            {games.map((game) => (
              <div key={game.id} className="grid grid-cols-12 gap-3 px-6 py-4 items-center">
                <input
                  value={game.label ?? ''}
                  onChange={(e) => updateGameLocal(game.id, { label: e.target.value })}
                  className="col-span-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                  placeholder="Label"
                />
                <div className="col-span-4 text-xs text-white/70 break-all">{game.address}</div>
                <input
                  value={String(game.start_block ?? '')}
                  onChange={(e) => updateGameLocal(game.id, { start_block: e.target.value })}
                  className="col-span-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                />
                <div className="col-span-2 text-xs text-white/60">
                  {game.last_scanned_block ?? '—'}
                </div>
                <div className="col-span-1 flex items-center justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs text-white/70">
                    <input
                      type="checkbox"
                      checked={game.enabled}
                      onChange={(e) => updateGameLocal(game.id, { enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-white/20 bg-black/40 text-amber-400"
                    />
                  </label>
                  <button
                    onClick={() => handleSave(game.id)}
                    className="rounded-lg border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/60 hover:bg-white/5"
                    disabled={savingId === game.id}
                  >
                    {savingId === game.id ? 'Saving' : 'Save'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
