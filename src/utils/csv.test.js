import { describe, it, expect } from 'vitest';
import { toCsv } from './csv.js';

const body = (csv) => csv.replace(/^﻿/, '');

describe('toCsv', () => {
  it('diawali BOM dan memakai pemisah ; dengan akhir baris CRLF', () => {
    const csv = toCsv(['a', 'b'], [[1, 'x']]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(body(csv)).toBe('a;b\r\n1;x\r\n');
  });

  it('mengutip sel yang berisi ; " atau baris baru', () => {
    expect(body(toCsv(['n'], [['pedas; manis'], ['kata "enak"'], ['dua\nbaris']])))
      .toBe('n\r\n"pedas; manis"\r\n"kata ""enak"""\r\n"dua\nbaris"\r\n');
  });

  it('menetralkan teks yang bisa dijalankan sebagai rumus', () => {
    expect(body(toCsv(['n'], [['=SUM(A1)'], ['@cmd'], ['-catatan']]))).toBe("n\r\n'=SUM(A1)\r\n'@cmd\r\n'-catatan\r\n");
  });

  it('angka negatif dan null tidak diubah jadi teks', () => {
    expect(body(toCsv(['u', 'c'], [[-4500, null]]))).toBe('u;c\r\n-4500;\r\n');
  });
});
