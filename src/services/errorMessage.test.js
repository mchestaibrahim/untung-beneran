import { describe, it, expect } from 'vitest';
import { friendlyError } from './errorMessage.js';

describe('friendlyError', () => {
  it('menerjemahkan putus jaringan', () => {
    expect(friendlyError(new TypeError('Failed to fetch'))).toMatch(/Koneksi internet terputus/);
  });

  it('menerjemahkan batas gaji aman dari RPC tanpa angka mentah', () => {
    const msg = friendlyError({ message: 'Penarikan (900000) melebihi gaji aman (528457) untuk periode ini' });
    expect(msg).toMatch(/melebihi gaji aman/);
    expect(msg).not.toMatch(/900000/);
  });

  it('menyembunyikan pesan RLS dan kode Postgres', () => {
    expect(friendlyError({ message: 'new row violates row-level security policy', code: '42501' }))
      .toMatch(/tidak punya akses/);
    expect(friendlyError({ message: 'duplicate key value violates unique constraint', code: '23505' }))
      .toMatch(/sudah dipakai/);
  });

  it('memakai pesan cadangan untuk error yang tidak dikenal atau kosong', () => {
    expect(friendlyError({ message: 'XX000 internal' }, 'Gagal menyimpan.')).toBe('Gagal menyimpan.');
    expect(friendlyError(null)).toMatch(/Coba lagi/);
  });
});
