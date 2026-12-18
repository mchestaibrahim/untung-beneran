import { suggestIngredientNames } from '../data/productTemplates.js';

// Usulan NAMA bahan via Gemini untuk Smart Product Setup. Prinsip yang dijaga:
// - AI HANYA mengusulkan NAMA bahan. Harga & takaran tidak pernah diminta/diisi
//   AI -- itu data nyata yang wajib diisi pengguna (tidak boleh dikarang).
// - Fallback AMAN: tanpa API key, offline, kuota habis, atau jawaban tak valid,
//   otomatis pakai template bawaan (suggestIngredientNames). Fitur tak pernah mati.
// - Hasil AI tetap DIKONFIRMASI pengguna di layar (bisa diedit/hapus).

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
// gemini-2.0-flash: model stabil terbaru untuk v1beta generateContent.
// (gemini-1.5-flash sudah usang di sebagian akun -> 404.)
const MODEL = 'gemini-2.0-flash';
const ENDPOINT = (key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;

export const aiEnabled = () => Boolean(API_KEY);

const PROMPT = (name, category) =>
  `Kamu asisten UMKM kuliner Indonesia. Sebutkan daftar BAHAN BAKU utama untuk membuat satu porsi produk berikut.\n`
  + `Nama produk: "${name}"${category ? ` (kategori: ${category})` : ''}.\n`
  + `Aturan:\n`
  + `- Jawab HANYA nama bahan dalam Bahasa Indonesia, termasuk kemasan bila relevan.\n`
  + `- 4 sampai 8 bahan.\n`
  + `- JANGAN sebutkan harga, jumlah, takaran, atau satuan.\n`
  + `- Balas HANYA array JSON string, contoh: ["Ayam","Nasi","Minyak goreng"]. Tanpa teks lain.`;

/** Parse array JSON string dari teks jawaban model (toleran terhadap code fence). */
function parseNames(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end === -1 || end < start) return null;
  try {
    const arr = JSON.parse(cleaned.slice(start, end + 1));
    if (!Array.isArray(arr)) return null;
    const names = arr
      .map((x) => String(x).trim())
      .filter(Boolean)
      .filter((x) => x.length <= 40) // tolak kalimat panjang (bukan nama bahan)
      .slice(0, 8);
    return names.length ? names : null;
  } catch { return null; }
}

/**
 * Usulkan nama bahan untuk sebuah produk. Memakai AI bila key tersedia; selain
 * itu (atau bila AI gagal) jatuh ke template. Mengembalikan { names, source }
 * dengan source 'ai' | 'template' supaya UI bisa memberi tahu asalnya.
 * @param {string} productName
 * @param {string} [category]
 * @param {AbortSignal} [signal]
 */
export async function suggestIngredientsAI(productName, category = '', signal) {
  const fallback = () => ({ names: suggestIngredientNames(productName, category), source: 'template' });
  const name = String(productName || '').trim();
  if (!API_KEY || name.length < 2) return fallback();

  try {
    const res = await fetch(ENDPOINT(API_KEY), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: PROMPT(name, category) }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 256 },
      }),
    });
    if (!res.ok) return fallback();
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const names = parseNames(text);
    return names ? { names, source: 'ai' } : fallback();
  } catch {
    // Dibatalkan (ganti nama cepat) atau jaringan gagal: pakai template.
    return fallback();
  }
}
