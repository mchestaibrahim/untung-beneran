import { useState } from 'react';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';

// Menutup form yang sudah diisi tidak boleh membuang isian tanpa bertanya.
// - Form bersih: Esc / X / Batal / klik latar langsung menutup.
// - Form kotor: klik latar diabaikan (gampang kepencet di HP); Esc / X / Batal membuka
//   konfirmasi "Buang isian?" dengan pilihan aman "Lanjut isi" sebagai fokus awal.
// Pakai `requestClose` untuk Esc (useDialog), X, dan Batal; `onBackdrop` untuk latar;
// render `confirm` di dalam komponen form.
export function useGuardedClose(dirty, onClose, what = 'ini') {
  const [asking, setAsking] = useState(false);

  const requestClose = () => (dirty ? setAsking(true) : onClose());
  const onBackdrop = (e) => {
    if (e.target === e.currentTarget && !dirty) onClose();
  };

  const confirm = asking ? (
    <ConfirmDialog title={`Buang isian ${what}?`} confirmLabel="Buang" cancelLabel="Lanjut isi"
      onConfirm={() => { setAsking(false); onClose(); }} onCancel={() => setAsking(false)}>
      Yang sudah kamu isi akan hilang.
    </ConfirmDialog>
  ) : null;

  return { requestClose, onBackdrop, confirm };
}
