// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { useShortcut } from './useShortcut.js';

function Harness({ k, fn }) {
  useShortcut(k, fn);
  return (
    <div>
      <input aria-label="isian" />
      <div role="radiogroup"><button type="button">opsi</button></div>
      <button type="button">biasa</button>
    </div>
  );
}

afterEach(cleanup);

describe('useShortcut', () => {
  it('panah kanan memanggil handler dari tombol biasa', () => {
    const fn = vi.fn();
    const { getByText } = render(<Harness k="arrowright" fn={fn} />);
    fireEvent.keyDown(getByText('biasa'), { key: 'ArrowRight' });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('panah diabaikan di dalam grup radio dan kotak isian', () => {
    const fn = vi.fn();
    const { getByText, getByLabelText } = render(<Harness k="arrowright" fn={fn} />);
    fireEvent.keyDown(getByText('opsi'), { key: 'ArrowRight' });
    fireEvent.keyDown(getByLabelText('isian'), { key: 'ArrowRight' });
    expect(fn).not.toHaveBeenCalled();
  });

  it('"?" (Shift + /) tetap terpicu, Ctrl + tombol tidak', () => {
    const fn = vi.fn();
    const { getByText } = render(<Harness k="?" fn={fn} />);
    fireEvent.keyDown(getByText('biasa'), { key: '?', shiftKey: true });
    fireEvent.keyDown(getByText('biasa'), { key: '?', ctrlKey: true });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
