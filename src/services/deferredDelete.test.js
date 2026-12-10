import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { scheduleDelete, isPendingDelete, flushDeletes, flushDeletesOnUnload, UNDO_MS } from './deferredDelete.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('hapus yang bisa diurungkan', () => {
  it('panggilan hapus baru dikirim setelah waktu urungkan habis', async () => {
    const commit = vi.fn().mockResolvedValue();
    const onDone = vi.fn();
    scheduleDelete('s1', commit, { onDone });
    expect(isPendingDelete('s1')).toBe(true);
    await vi.advanceTimersByTimeAsync(UNDO_MS - 1);
    expect(commit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalled();
    expect(isPendingDelete('s1')).toBe(false);
  });

  it('urungkan sebelum waktunya: tidak pernah terhapus', async () => {
    const commit = vi.fn().mockResolvedValue();
    const undo = scheduleDelete('s2', commit);
    expect(undo()).toBe(true);
    await vi.advanceTimersByTimeAsync(UNDO_MS * 2);
    expect(commit).not.toHaveBeenCalled();
    expect(undo()).toBe(false); // urungkan kedua kali: tidak ada yang dibatalkan
  });

  it('gagal di server dilaporkan lewat onError', async () => {
    const onError = vi.fn();
    scheduleDelete('s3', () => Promise.reject(new Error('Failed to fetch')), { onError });
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
  });

  it('flushDeletes mengirim yang tertunda saat itu juga (tab ditutup)', async () => {
    const commit = vi.fn().mockResolvedValue();
    scheduleDelete('s4', commit);
    await flushDeletes();
    expect(commit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(UNDO_MS);
    expect(commit).toHaveBeenCalledTimes(1); // tidak terkirim dua kali
  });

  it('flushDeletes mengirim SEMUA yang tertunda', async () => {
    const a = vi.fn().mockResolvedValue();
    const b = vi.fn().mockResolvedValue();
    scheduleDelete('f1', a);
    scheduleDelete('f2', b);
    await flushDeletes();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    expect(isPendingDelete('f1') || isPendingDelete('f2')).toBe(false);
  });

  it('tab ditutup (pagehide): pakai onUnload (keepalive), bukan fetch biasa; tidak terkirim lagi nanti', async () => {
    const commit = vi.fn().mockResolvedValue();
    const onUnload = vi.fn();
    const plain = vi.fn().mockResolvedValue(); // tanpa onUnload: tetap dikirim lewat commit
    scheduleDelete('u1', commit, { onUnload });
    scheduleDelete('u2', plain);
    flushDeletesOnUnload();
    expect(onUnload).toHaveBeenCalledTimes(1);
    expect(commit).not.toHaveBeenCalled();
    expect(plain).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(UNDO_MS * 2);
    expect(onUnload).toHaveBeenCalledTimes(1);
    expect(commit).not.toHaveBeenCalled();
  });
});

describe('keepaliveDelete', () => {
  it('DELETE ke PostgREST dengan keepalive + token sesi yang tersimpan', async () => {
    vi.resetModules();
    vi.doMock('./supabaseClient.js', () => ({
      supabase: { auth: { storageKey: 'sb-uji-auth-token' } }, SUPABASE_URL: 'https://uji.supabase.co', SUPABASE_ANON_KEY: 'anon',
    }));
    const store = { 'sb-uji-auth-token': JSON.stringify({ access_token: 'tok-123' }) };
    vi.stubGlobal('localStorage', { getItem: (k) => store[k] ?? null });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const { keepaliveDelete } = await import('./keepaliveDelete.js');

    expect(keepaliveDelete('sales', 's-9')).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://uji.supabase.co/rest/v1/sales?id=eq.s-9');
    expect(init).toMatchObject({ method: 'DELETE', keepalive: true, headers: { apikey: 'anon', Authorization: 'Bearer tok-123' } });

    delete store['sb-uji-auth-token']; // tanpa sesi: tidak mengirim apa pun
    expect(keepaliveDelete('sales', 's-10')).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    vi.doUnmock('./supabaseClient.js');
  });
});
