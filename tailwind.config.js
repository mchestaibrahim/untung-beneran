/** @type {import('tailwindcss').Config} */

// ── Design System: Apple iOS 18+ Human Interface Guidelines ─────────────────
// System Grouped Background (#F2F2F7), Elevated Pure White Cards (#FFFFFF),
// System Blue (#007AFF), System Green (#34C759), System Red (#FF3B30),
// System Orange (#FF9500), Hairline Separators (rgba(60, 60, 67, 0.12)).
const strong = {
  brand: '#007AFF',   // iOS System Blue
  profit: '#248A3D',  // iOS Accessible System Green (AA on white)
  warning: '#B25000', // iOS Accessible System Orange (AA on white)
  loss: '#D70015',    // iOS Accessible System Red (AA on white)
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#007AFF',
          action: '#007AFF',
          strong: strong.brand,
          deep: '#0062CC',
          light: '#E5F1FF',
        },
        accent: {
          DEFAULT: '#007AFF',
          deep: '#0062CC',
        },
        obsidian: '#1C1C1E',
        panel: '#EFEFF4',
        profit: { DEFAULT: '#34C759', strong: strong.profit },
        loss: { DEFAULT: '#FF3B30', strong: strong.loss },
        warning: { DEFAULT: '#FF9500', strong: strong.warning },
        ocean: { DEFAULT: '#32ADE6', strong: '#0071A4' },
        ios: {
          blue: '#007AFF',
          green: '#34C759',
          red: '#FF3B30',
          orange: '#FF9500',
          indigo: '#5856D6',
          purple: '#AF52DE',
          cyan: '#32ADE6',
          teal: '#5AC8FA',
          gray: '#8E8E93',
        },
        canvas: '#F2F2F7',
        surface: '#FFFFFF',
        ink: '#000000',
        muted: '#636366',
        tertiary: '#AEAEB2',
        line: 'rgba(60, 60, 67, 0.12)',
        cost: { modal: '#8E8E93', komisi: '#5856D6', biaya: '#FF9500', promo: '#AF52DE' },
        alloc: { salary: '#007AFF', taken: '#5AC8FA', reserve: '#5856D6', business: '#34C759' },
      },
      textColor: Object.fromEntries(
        Object.entries(strong).map(([k, v]) => [k, { DEFAULT: v, strong: v }]),
      ),
      borderRadius: {
        sm: '10px',
        DEFAULT: '12px',
        md: '14px',
        lg: '16px',
        xl: '18px',
        '2xl': '20px',
        card: '20px',
        sheet: '28px',
        alert: '14px',
        pill: '9999px',
        full: '9999px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0, 0, 0, 0.04), 0 0 0 0.5px rgba(60, 60, 67, 0.06)',
        'card-lg': '0 4px 20px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.04)',
        sheet: '0 -8px 40px rgba(0, 0, 0, 0.14)',
        popover: '0 8px 32px rgba(0, 0, 0, 0.14), 0 0 0 0.5px rgba(60, 60, 67, 0.10)',
        pop: '0 2px 10px rgba(0, 122, 255, 0.22)',
        seg: '0 1px 3px rgba(0, 0, 0, 0.10), 0 1px 2px rgba(0, 0, 0, 0.06)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Inter"',
          'system-ui',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      transitionDuration: {
        fast: '120ms',
        base: '220ms',
        slow: '380ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.32, 0.72, 0, 1)',
        ios: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
};
