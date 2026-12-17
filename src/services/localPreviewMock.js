// TEMPORARY local-only preview mock used ONLY when .env is absent.
// Delete this file and restore src/services/supabaseClient.js before pushing.
import { DEMO_CREDENTIALS } from './demo.js';

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function makeInitialState() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const day = (offset) => isoDate(new Date(y, m, Math.max(1, now.getDate() - offset)));
  const prevDay = (d) => isoDate(new Date(y, m - 1, d));

  const bizId = 'preview-biz-1';
  const userId = 'preview-user-1';

  const channels = [
    { id: 'ch-1', business_id: bizId, name: 'Toko Offline', commission_percentage: 0, packaging_cost: 500, seller_promotion: 0, created_at: '2026-01-01T00:00:00Z' },
    { id: 'ch-2', business_id: bizId, name: 'GoFood', commission_percentage: 0.2, packaging_cost: 1500, seller_promotion: 1000, created_at: '2026-01-02T00:00:00Z' },
    { id: 'ch-3', business_id: bizId, name: 'GrabFood', commission_percentage: 0.2, packaging_cost: 1500, seller_promotion: 0, created_at: '2026-01-03T00:00:00Z' },
    { id: 'ch-4', business_id: bizId, name: 'ShopeeFood', commission_percentage: 0.18, packaging_cost: 1200, seller_promotion: 500, created_at: '2026-01-04T00:00:00Z' },
  ];

  const products = [
    { id: 'prod-1', business_id: bizId, name: 'Ayam Geprek Sambal Matah', base_price: 22000, description: 'Nasi + ayam geprek + lalapan', created_at: '2026-01-05T00:00:00Z' },
    { id: 'prod-2', business_id: bizId, name: 'Cilor Bumbu Pedas', base_price: 15000, description: 'Porsi jumbo isi 12 tusuk', created_at: '2026-01-06T00:00:00Z' },
    { id: 'prod-3', business_id: bizId, name: 'Es Teh Tarik', base_price: 10000, description: 'Cup 16oz', created_at: '2026-01-07T00:00:00Z' },
  ];

  const ingredients = [
    { id: 'ing-1', product_id: 'prod-1', name: 'Ayam potong', price: 8500, quantity_per_serving: 1 },
    { id: 'ing-2', product_id: 'prod-1', name: 'Beras & bumbu', price: 3200, quantity_per_serving: 1 },
    { id: 'ing-3', product_id: 'prod-2', name: 'Aci & telur', price: 5200, quantity_per_serving: 1 },
    { id: 'ing-4', product_id: 'prod-2', name: 'Minyak & bumbu tabur', price: 1800, quantity_per_serving: 1 },
    { id: 'ing-5', product_id: 'prod-3', name: 'Teh, susu kental & es', price: 3100, quantity_per_serving: 1 },
  ];

  const product_channel_prices = [
    { id: 'pcp-1', product_id: 'prod-1', sales_channel_id: 'ch-2', selling_price: 29000 },
    { id: 'pcp-2', product_id: 'prod-1', sales_channel_id: 'ch-3', selling_price: 28000 },
    { id: 'pcp-3', product_id: 'prod-2', sales_channel_id: 'ch-2', selling_price: 20000 },
  ];

  const sales = [
    { id: 's-1', business_id: bizId, product_id: 'prod-1', sales_channel_id: 'ch-1', quantity: 18, selling_price_snapshot: 22000, commission_snapshot: 0, packaging_cost_snapshot: 500, seller_promotion_snapshot: 0, hpp_snapshot: 11700, transaction_date: day(0), notes: 'Ramai makan siang', created_at: new Date().toISOString() },
    { id: 's-2', business_id: bizId, product_id: 'prod-1', sales_channel_id: 'ch-2', quantity: 14, selling_price_snapshot: 29000, commission_snapshot: 0.2, packaging_cost_snapshot: 1500, seller_promotion_snapshot: 1000, hpp_snapshot: 11700, transaction_date: day(1), notes: null, created_at: new Date().toISOString() },
    { id: 's-3', business_id: bizId, product_id: 'prod-2', sales_channel_id: 'ch-3', quantity: 22, selling_price_snapshot: 15000, commission_snapshot: 0.2, packaging_cost_snapshot: 1500, seller_promotion_snapshot: 0, hpp_snapshot: 7000, transaction_date: day(2), notes: null, created_at: new Date().toISOString() },
    { id: 's-4', business_id: bizId, product_id: 'prod-3', sales_channel_id: 'ch-4', quantity: 30, selling_price_snapshot: 10000, commission_snapshot: 0.18, packaging_cost_snapshot: 1200, seller_promotion_snapshot: 500, hpp_snapshot: 3100, transaction_date: day(3), notes: 'Bundling siang', created_at: new Date().toISOString() },
    { id: 's-5', business_id: bizId, product_id: 'prod-1', sales_channel_id: 'ch-1', quantity: 25, selling_price_snapshot: 22000, commission_snapshot: 0, packaging_cost_snapshot: 500, seller_promotion_snapshot: 0, hpp_snapshot: 11700, transaction_date: day(5), notes: null, created_at: new Date().toISOString() },
    { id: 's-6', business_id: bizId, product_id: 'prod-1', sales_channel_id: 'ch-2', quantity: 16, selling_price_snapshot: 29000, commission_snapshot: 0.2, packaging_cost_snapshot: 1500, seller_promotion_snapshot: 1000, hpp_snapshot: 11700, transaction_date: prevDay(8), notes: 'Bulan lalu', created_at: new Date().toISOString() },
    { id: 's-7', business_id: bizId, product_id: 'prod-2', sales_channel_id: 'ch-1', quantity: 20, selling_price_snapshot: 15000, commission_snapshot: 0, packaging_cost_snapshot: 500, seller_promotion_snapshot: 0, hpp_snapshot: 7000, transaction_date: prevDay(14), notes: 'Bulan lalu', created_at: new Date().toISOString() },
  ];

  const salary_withdrawals = [
    { id: 'w-1', business_id: bizId, amount: 150000, withdrawal_date: day(2), notes: 'Kebutuhan rumah tangga', created_at: new Date().toISOString() },
  ];

  return {
    businesses: [{ id: bizId, user_id: userId, business_name: 'Warung Sambal Preview', reserve_percentage: 0.1, salary_percentage: 0.5 }],
    sales_channels: channels,
    products,
    ingredients,
    product_channel_prices,
    sales,
    salary_withdrawals,
  };
}

function netOfSale(s) {
  const commission = Math.round((Number(s.commission_snapshot) || 0) * (Number(s.selling_price_snapshot) || 0));
  const perUnit = (Number(s.selling_price_snapshot) || 0) - (Number(s.hpp_snapshot) || 0) - commission - (Number(s.packaging_cost_snapshot) || 0) - (Number(s.seller_promotion_snapshot) || 0);
  return perUnit * (Number(s.quantity) || 0);
}

export function createLocalPreviewClient() {
  const db = makeInitialState();
  const listeners = new Set();
  const STORAGE_KEY = 'ub-local-preview-session';
  let seq = 100;
  const nextId = (prefix) => `${prefix}-${++seq}`;

  const readSession = () => {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
  };
  let session = readSession();

  const emit = (event, nextSession) => {
    session = nextSession;
    try {
      if (nextSession) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch { /* ignore */ }
    listeners.forEach((cb) => cb(event, nextSession));
  };

  const makeSession = (email) => ({
    access_token: 'local-preview-token',
    user: { id: 'preview-user-1', email: email || DEMO_CREDENTIALS.email },
  });

  function hydrate(table, rows, selectStr) {
    if (table === 'products' && selectStr.includes('ingredients')) {
      return rows.map((p) => ({
        ...p,
        ingredients: db.ingredients.filter((i) => i.product_id === p.id),
        product_channel_prices: db.product_channel_prices.filter((cp) => cp.product_id === p.id),
      }));
    }
    if (table === 'sales' && selectStr.includes('products')) {
      return rows.map((s) => ({
        ...s,
        products: db.products.find((p) => p.id === s.product_id) ? { name: db.products.find((p) => p.id === s.product_id).name } : null,
        sales_channels: db.sales_channels.find((c) => c.id === s.sales_channel_id) ? { name: db.sales_channels.find((c) => c.id === s.sales_channel_id).name } : null,
      }));
    }
    return rows.map((r) => ({ ...r }));
  }

  function query(table) {
    let op = 'select';
    let selectStr = '*';
    let payload = null;
    const filters = [];
    const orders = [];
    let singleMode = null;

    const execute = () => {
      const list = db[table] ?? [];
      const match = (r) => filters.every(([kind, col, val]) => {
        if (kind === 'eq') return r[col] === val;
        if (kind === 'gte') return r[col] >= val;
        if (kind === 'lte') return r[col] <= val;
        return true;
      });

      let result;
      if (op === 'select') {
        result = hydrate(table, list.filter(match), selectStr);
        for (let i = orders.length - 1; i >= 0; i--) {
          const [col, asc] = orders[i];
          result.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
        }
      } else if (op === 'insert') {
        const items = (Array.isArray(payload) ? payload : [payload]).map((row) => ({
          id: row.id || nextId(table.slice(0, 3)),
          created_at: new Date().toISOString(),
          ...row,
        }));
        db[table].push(...items);
        result = hydrate(table, items, selectStr);
      } else if (op === 'upsert') {
        const items = Array.isArray(payload) ? payload : [payload];
        result = items.map((row) => {
          const idx = db[table].findIndex((r) => r.product_id === row.product_id && r.sales_channel_id === row.sales_channel_id);
          if (idx >= 0) {
            db[table][idx] = { ...db[table][idx], ...row };
            return { ...db[table][idx] };
          }
          const created = { id: nextId(table.slice(0, 3)), ...row };
          db[table].push(created);
          return { ...created };
        });
      } else if (op === 'update') {
        const updated = [];
        db[table] = list.map((r) => {
          if (!match(r)) return r;
          const next = { ...r, ...payload };
          updated.push(next);
          return next;
        });
        result = hydrate(table, updated, selectStr);
      } else if (op === 'delete') {
        db[table] = list.filter((r) => !match(r));
        result = [];
      }

      if (singleMode === 'single') return { data: result[0] ?? null, error: null };
      if (singleMode === 'maybeSingle') return { data: result[0] ?? null, error: null };
      return { data: result, error: null };
    };

    const builder = {
      select(s = '*') { selectStr = s; return builder; },
      insert(v) { op = 'insert'; payload = v; return builder; },
      upsert(v) { op = 'upsert'; payload = v; return builder; },
      update(v) { op = 'update'; payload = v; return builder; },
      delete() { op = 'delete'; return builder; },
      eq(col, val) { filters.push(['eq', col, val]); return builder; },
      gte(col, val) { filters.push(['gte', col, val]); return builder; },
      lte(col, val) { filters.push(['lte', col, val]); return builder; },
      order(col, { ascending = true } = {}) { orders.push([col, ascending]); return builder; },
      single() { singleMode = 'single'; return builder; },
      maybeSingle() { singleMode = 'maybeSingle'; return builder; },
      then(resolve, reject) { return Promise.resolve().then(execute).then(resolve, reject); },
    };
    return builder;
  }

  return {
    from: query,
    rpc(name, args = {}) {
      if (name === 'wallet_summary') {
        const biz = db.businesses.find((b) => b.id === args.p_business_id) || db.businesses[0];
        const inPeriod = db.sales.filter(
          (s) => s.business_id === biz.id && s.transaction_date >= args.p_period_start && s.transaction_date <= args.p_period_end,
        );
        const net = inPeriod.reduce((acc, s) => acc + netOfSale(s), 0);
        const posNet = Math.max(0, net);
        const reserve = Math.round(posNet * (biz.reserve_percentage ?? 0.1));
        const salaryAlloc = Math.round(posNet * (biz.salary_percentage ?? 0.5));
        const withdrawals = db.salary_withdrawals
          .filter((w) => w.business_id === biz.id && w.withdrawal_date >= args.p_period_start && w.withdrawal_date <= args.p_period_end)
          .reduce((acc, w) => acc + Number(w.amount || 0), 0);
        const safe = Math.max(0, salaryAlloc - withdrawals);
        const remaining = Math.max(0, posNet - reserve - salaryAlloc);
        return Promise.resolve({
          data: [{ net_profit: net, reserve_fund: reserve, salary_allocation: salaryAlloc, total_withdrawals: withdrawals, safe_salary: safe, remaining_funds: remaining }],
          error: null,
        });
      }
      if (name === 'withdraw_salary') {
        const row = { id: nextId('w'), business_id: args.p_business_id, amount: args.p_amount, withdrawal_date: args.p_date, notes: args.p_notes, created_at: new Date().toISOString() };
        db.salary_withdrawals.unshift(row);
        return Promise.resolve({ data: row, error: null });
      }
      if (name === 'create_sales_batch') {
        const created = (args.p_rows || []).map((r) => ({ id: nextId('s'), business_id: args.p_business_id, created_at: new Date().toISOString(), ...r }));
        db.sales.unshift(...created);
        return Promise.resolve({ data: created, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
    auth: {
      async getSession() { return { data: { session }, error: null }; },
      async getUser() { return { data: { user: session?.user ?? null }, error: null }; },
      async signInWithPassword({ email }) {
        const s = makeSession(email);
        emit('SIGNED_IN', s);
        return { data: { session: s, user: s.user }, error: null };
      },
      async signUp({ email }) {
        const s = makeSession(email);
        return { data: { session: s, user: s.user }, error: null };
      },
      async signOut() {
        emit('SIGNED_OUT', null);
        return { error: null };
      },
      onAuthStateChange(cb) {
        listeners.add(cb);
        queueMicrotask(() => cb('INITIAL_SESSION', session));
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
    },
  };
}
