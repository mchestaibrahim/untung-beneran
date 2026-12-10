import { describe, it, expect, vi } from 'vitest';

vi.mock('../services/supabaseClient.js', () => ({ supabase: {}, DEMO_CREDENTIALS: {} }));
vi.mock('../services/authService.js', () => ({ onAuthChange: () => ({}), signIn() {}, signOut() {}, signUp() {} }));
vi.mock('../services/businessService.js', () => ({ getBusiness: async () => null }));
const { mergeBusiness } = await import('./AuthContext.jsx');

describe('mergeBusiness', () => {
  const a = { id: 'b1', business_name: 'Warung', reserve_percentage: 0.1 };

  it('mempertahankan objek lama bila isinya sama', () => {
    expect(mergeBusiness(a, { ...a })).toBe(a);
  });
  it('memakai objek baru bila ada isi yang berubah', () => {
    const changed = { ...a, reserve_percentage: 0.2 };
    expect(mergeBusiness(a, changed)).toBe(changed);
  });
  it('memakai objek baru bila id berbeda, dan null bila tidak ada usaha', () => {
    const other = { ...a, id: 'b2' };
    expect(mergeBusiness(a, other)).toBe(other);
    expect(mergeBusiness(a, null)).toBeNull();
  });
});
