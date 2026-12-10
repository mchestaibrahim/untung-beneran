import { describe, it, expect } from 'vitest';
import { friendlyError, isNetworkError } from './errorMessage.js';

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

  it('H9: kode Supabase/Postgres lain diterjemahkan dengan langkah berikutnya', () => {
    expect(friendlyError({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' }))
      .toMatch(/sudah tidak ada.*Muat ulang/);
    expect(friendlyError({ code: '23502', message: 'null value in column "name" violates not-null constraint' }))
      .toMatch(/isian wajib/);
    expect(friendlyError({ code: '22P02', message: 'invalid input syntax for type integer: "abc"' })).toMatch(/format yang salah/);
    expect(friendlyError({ code: '22001', message: 'value too long for type character varying(120)' })).toMatch(/terlalu panjang/);
    expect(friendlyError({ message: 'Too Many Requests', status: 429 })).toMatch(/Tunggu sebentar/);
    expect(friendlyError({ message: 'Service Unavailable', status: 503 })).toMatch(/Server sedang gangguan/);
  });

  it('isNetworkError hanya untuk putus jaringan, bukan error isian', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError({ code: '23505', message: 'duplicate key' })).toBe(false);
  });

  it('memakai pesan cadangan untuk error yang tidak dikenal atau kosong', () => {
    expect(friendlyError({ message: 'XX000 internal' }, 'Gagal menyimpan.')).toBe('Gagal menyimpan.');
    expect(friendlyError(null)).toMatch(/Coba lagi/);
  });
});
