// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { useDialog } from './useDialog.js';

afterEach(cleanup);

function Dialog({ name, children }) {
  const ref = useDialog(() => {});
  return <div ref={ref} role="dialog" aria-label={name}><button type="button">{name}</button>{children}</div>;
}

function Page({ open, nested }) {
  return (
    <>
      <nav id="nav"><a href="#x">Menu</a></nav>
      <main id="main">
        <p id="content">Isi halaman</p>
        {open && (
          <div id="overlay">
            <Dialog name="form" />
            {nested && <Dialog name="konfirmasi" />}
          </div>
        )}
      </main>
      <div id="toast" data-inert-exempt=""><button type="button">Coba lagi</button></div>
    </>
  );
}

const $ = (id) => document.getElementById(id);

describe('useDialog: inert di luar dialog (L14)', () => {
  it('semua di luar dialog inert, kecuali wilayah toast; pulih saat ditutup', () => {
    const { rerender } = render(<Page open={false} />);
    expect($('nav').inert).toBeFalsy();

    rerender(<Page open />);
    expect($('nav').inert).toBe(true);
    expect($('content').inert).toBe(true);
    expect($('toast').inert).toBeFalsy();
    expect($('overlay').inert).toBeFalsy();

    rerender(<Page open={false} />);
    expect($('nav').inert).toBe(false);
    expect($('content').inert).toBe(false);
  });

  it('dialog bertumpuk: konfirmasi meng-inert form di bawahnya, lalu mengembalikan HANYA yang ia ubah', () => {
    const { rerender, getByRole } = render(<Page open />);
    const form = getByRole('dialog', { name: 'form' });
    expect(form.inert).toBeFalsy();

    rerender(<Page open nested />);
    expect(form.inert).toBe(true);

    rerender(<Page open />);
    expect(form.inert).toBe(false);
    expect($('nav').inert).toBe(true); // masih milik form yang tetap terbuka
  });
});
