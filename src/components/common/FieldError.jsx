import { AlertCircle } from 'lucide-react';

// Pesan validasi di bawah field. Sambungkan ke input lewat aria-describedby={id} + aria-invalid.
export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-loss-strong">
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

// Props aksesibilitas untuk input yang mungkin error.
export const errorProps = (id, message) => (message
  ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
  : {});

// Fokus ke field error pertama setelah tombol Simpan ditekan.
export function focusFirstError(errors, order) {
  const first = order.find((key) => errors[key]);
  if (first) document.getElementById(first)?.focus();
}
