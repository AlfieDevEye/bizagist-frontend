import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastRegion } from '../components/ToastRegion';
import { ToastProvider, useToast } from '../context/ToastContext';

function ToastHarness() {
  const { addToast } = useToast();
  return (
    <>
      <ToastRegion />
      <button type="button" onClick={() => addToast('First toast')}>Add first</button>
      <button type="button" onClick={() => addToast('Second toast')}>Add second</button>
      <button type="button" onClick={() => addToast('Third toast')}>Add third</button>
      <button type="button" onClick={() => addToast('Fourth toast')}>Add fourth</button>
      <button type="button" onClick={() => addToast('Urgent toast', 'urgent')}>Add urgent</button>
    </>
  );
}

function renderToastHarness() {
  return render(<ToastProvider><ToastHarness /></ToastProvider>);
}

function addToast(buttonName) {
  fireEvent.click(screen.getByRole('button', { name: buttonName }));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('toast auto-dismiss', () => {
  it('remains at 4999 ms and disappears at 5000 ms', () => {
    renderToastHarness();
    addToast('Add first');

    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByText('First toast')).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('First toast')).toBeNull();
  });

  it('pauses while hovered and restarts a fresh five-second timer on pointer leave', () => {
    renderToastHarness();
    addToast('Add first');
    const toast = screen.getByText('First toast').closest('.toast-message');
    fireEvent.pointerEnter(toast);

    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText('First toast')).toBeTruthy();
    fireEvent.pointerLeave(toast);
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByText('First toast')).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('First toast')).toBeNull();
  });

  it('pauses while keyboard focus is inside the toast', () => {
    renderToastHarness();
    addToast('Add first');
    const closeButton = screen.getByRole('button', { name: 'Dismiss notification' });
    fireEvent.focus(closeButton);

    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText('First toast')).toBeTruthy();
    fireEvent.blur(closeButton, { relatedTarget: null });
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText('First toast')).toBeNull();
  });

  it('removes a toast immediately when its close button is pressed', () => {
    renderToastHarness();
    addToast('Add first');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));

    expect(screen.queryByText('First toast')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps independent timers for separate toasts', () => {
    renderToastHarness();
    addToast('Add first');
    act(() => vi.advanceTimersByTime(2500));
    addToast('Add second');

    act(() => vi.advanceTimersByTime(2500));
    expect(screen.queryByText('First toast')).toBeNull();
    expect(screen.getByText('Second toast')).toBeTruthy();
    act(() => vi.advanceTimersByTime(2499));
    expect(screen.getByText('Second toast')).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Second toast')).toBeNull();
  });

  it('clears every toast timer when the provider unmounts', () => {
    const view = renderToastHarness();
    addToast('Add first');
    addToast('Add second');
    expect(vi.getTimerCount()).toBe(2);

    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps only the three newest toasts and preserves polite/assertive live regions', () => {
    renderToastHarness();
    addToast('Add first');
    addToast('Add second');
    addToast('Add third');
    addToast('Add fourth');
    addToast('Add urgent');

    expect(screen.queryByText('First toast')).toBeNull();
    expect(screen.queryByText('Second toast')).toBeNull();
    expect(screen.getByText('Third toast')).toBeTruthy();
    expect(screen.getByText('Fourth toast')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Urgent toast');
    expect(screen.getByRole('alert').closest('[aria-live]').getAttribute('aria-live')).toBe('assertive');
    expect(screen.getByText('Third toast').closest('[aria-live]').getAttribute('aria-live')).toBe('polite');
    expect(document.querySelectorAll('.toast-message')).toHaveLength(3);
  });
});
