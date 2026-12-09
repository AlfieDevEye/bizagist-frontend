import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Footer } from '../components/Footer';
import { socialLinks } from '../config/social';
import { getCategories } from '../api/categories';

vi.mock('../api/categories', () => ({ getCategories: vi.fn() }));

beforeEach(() => {
  getCategories.mockResolvedValue([
    { name: 'Business', slug: 'business', group: 'general' },
    { name: 'Football', slug: 'football', group: 'sport' },
    { name: 'Athletics', slug: 'athletics', group: 'sport' },
  ]);
});

function renderFooter(props = {}) {
  return render(<MemoryRouter><Footer {...props} /></MemoryRouter>);
}

describe('footer social links', () => {
  it('renders no links when configured URLs are empty', () => {
    expect(socialLinks.every(({ url }) => url === '')).toBe(true);
    renderFooter();
    expect(screen.queryByRole('link', { name: /^Bizagist on / })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Follow' })).toBeNull();
  });

  it('renders a configured link with a safe target and accessible name', () => {
    renderFooter({ socialLinks: [{ platform: 'x', url: 'https://social.example/bizagist' }] });
    const link = screen.getByRole('link', { name: 'Bizagist on X' });
    expect(link.getAttribute('href')).toBe('https://social.example/bizagist');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.querySelector('svg')).not.toBeNull();
  });

  it('renders categories from the API in sport-first order', async () => {
    renderFooter();
    const football = await screen.findByRole('link', { name: 'Football' });
    const athletics = screen.getByRole('link', { name: 'Athletics' });
    const business = screen.getByRole('link', { name: 'Business' });
    expect(football.getAttribute('href')).toBe('/categories/football');
    expect(football.compareDocumentPosition(athletics) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(athletics.compareDocumentPosition(business) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
