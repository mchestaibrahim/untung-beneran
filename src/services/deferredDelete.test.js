import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { scheduleDelete, isPendingDelete, flushDeletes, UNDO_MS } from './deferredDelete.js';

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
});
