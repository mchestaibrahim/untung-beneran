import { useLayoutEffect, useRef } from 'react';
import { formatNumber, parseRupiah } from '../../utils/currency.js';

// Input rupiah yang menampilkan titik ribuan saat mengetik ("15000" -> "15.000"),
// tapi `value` / `onChange` tetap angka bulat. Kursor dijaga di posisi digit yang sama
// supaya tidak loncat ke ujung saat titik bertambah.
export default function RupiahInput({ value, onChange, className = '', maxDigits = 12, ...rest }) {
  const ref = useRef(null);
  const digitsBeforeCaret = useRef(null);
  const display = Number(value) > 0 ? formatNumber(value) : '';

  useLayoutEffect(() => {
    const el = ref.current;
    const want = digitsBeforeCaret.current;
    if (want == null || !el || document.activeElement !== el) return;
    let pos = 0;
    for (let seen = 0; pos < display.length && seen < want; pos++) {
      if (/\d/.test(display[pos])) seen++;
    }
    el.setSelectionRange(pos, pos);
    digitsBeforeCaret.current = null;
  });

  return (
    <input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={`ub-input tabular-nums ${className}`}
      value={display}
      onChange={(e) => {
        const { value: raw, selectionStart } = e.target;
        digitsBeforeCaret.current = raw.slice(0, selectionStart ?? raw.length).replace(/\D/g, '').length;
        onChange(parseRupiah(raw.replace(/\D/g, '').slice(0, maxDigits)));
      }}
      {...rest}
    />
  );
}
