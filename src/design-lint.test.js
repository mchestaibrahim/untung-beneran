// H4: aturan desain yang bisa dicek mesin, jalan bersama `npx vitest run`.
// - Tidak ada warna hex di JSX: pakai token Tailwind / var(--color-*) (lihat DESIGN.md).
// - Tidak ada kelas slate-*: palet proyek memakai ink/muted/line.
// - Setiap ikon lucide punya aria-hidden: ikon dekoratif; label ada di teks / aria-label tombol.
// - Tidak ada input tanggal/bulan bawaan: tampilannya ikut bahasa browser (dd/mm/yyyy).
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(process.cwd(), 'src');
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const jsx = walk(SRC).filter((p) => p.endsWith('.jsx') && !/\.test\.jsx$/.test(p));
const rel = (p) => relative(process.cwd(), p).replaceAll('\\', '/');
// Komentar diabaikan: penjelasan di komentar boleh menyebut hex (mis. rasio kontras).
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('aturan desain di kode', () => {
  it('tidak ada warna hex di JSX', () => {
    const hits = jsx.flatMap((p) => {
      const m = stripComments(readFileSync(p, 'utf8')).match(/#[0-9a-fA-F]{3,8}\b/g) || [];
      // Abaikan tautan jangkar (#hitungan, #fitur) yang kebetulan berupa huruf a-f saja.
      return m.filter((h) => /\d/.test(h)).map((h) => `${rel(p)}: ${h}`);
    });
    expect(hits).toEqual([]);
  });

  it('tidak ada kelas slate-*', () => {
    const hits = jsx.filter((p) => /\bslate-\d/.test(readFileSync(p, 'utf8'))).map(rel);
    expect(hits).toEqual([]);
  });

  it('tidak ada <input type="date"> bawaan browser (pakai DatePicker)', () => {
    const hits = jsx.filter((p) => /type=["'](date|month)["']/.test(stripComments(readFileSync(p, 'utf8')))).map(rel);
    expect(hits).toEqual([]);
  });

  // Fase 3: setiap tombol/tautan punya tinggi minimal 44px lewat kelasnya. className berupa variabel
  // ({arrow}, {cta.cls}) dilewati karena isinya tidak terbaca di sini; pastikan variabelnya sendiri 44px.
  it('tombol & tautan punya target sentuh minimal 44px', () => {
    const OK = /min-h-\[4[48]px\]|\bh-1[1-6]\b|\bh-full\b|ub-btn|\bpy-3\b|sr-only|\bp-5\b/;
    const hits = jsx.flatMap((p) => {
      const text = readFileSync(p, 'utf8');
      const out = [];
      for (const m of text.matchAll(/<(button|Link|a)\b((?:=>|[^>])*?)>/gs)) {
        const cm = m[2].match(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{([^}]*)\})/s) || [];
        if (cm[3] || OK.test(cm[1] ?? cm[2] ?? '')) continue;
        out.push(`${rel(p)}:${text.slice(0, m.index).split('\n').length} <${m[1]}>`);
      }
      return out;
    });
    expect(hits).toEqual([]);
  });

  it('setiap ikon lucide punya aria-hidden', () => {
    const hits = jsx.flatMap((p) => iconsWithoutAriaHidden(readFileSync(p, 'utf8')).map((t) => `${rel(p)}: ${t}`));
    expect(hits).toEqual([]);
  });

  it('pemeriksa ikon benar-benar menangkap pelanggaran (bukan selalu hijau)', () => {
    const bad = "import { Plus, X } from 'lucide-react';\n<Plus size={18} />\n<X size={20} aria-hidden=\"true\" />";
    expect(iconsWithoutAriaHidden(bad)).toEqual(['<Plus size={18} />']);
  });
});

function iconsWithoutAriaHidden(src) {
  const imp = src.match(/import\s*\{([^}]+)\}\s*from\s*'lucide-react'/);
  if (!imp) return [];
  const icons = imp[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean);
  return icons.flatMap((name) => {
    const tags = src.match(new RegExp(`<${name}\\b[^>]*?/?>`, 'g')) || [];
    return tags.filter((t) => !t.includes('aria-hidden')).map((t) => t.replace(/\s+/g, ' '));
  });
}
