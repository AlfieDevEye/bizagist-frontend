import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NewsletterSignup } from '../components/NewsletterSignup';
import { NEWSLETTER_ENABLED } from '../config/newsletter';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('inactive newsletter signup', () => {
  it('shows Coming soon and does not submit, request, or store anything', () => {
    expect(NEWSLETTER_ENABLED).toBe(false);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { container } = render(<NewsletterSignup />);
    const input = screen.getByRole('textbox', { name: 'Email address' });
    const button = screen.getByRole('button', { name: 'Subscribe' });
    const form = container.querySelector('form');

    expect(screen.getByText('Coming soon')).toBeTruthy();
    expect(input.disabled).toBe(true);
    expect(button.disabled).toBe(true);
    expect(form.onsubmit).toBeNull();
    fireEvent.submit(form);
    expect(fetch).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });
});
