import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('API client base URL', () => {
  it('uses the configured API URL without a trailing slash', async () => {
    vi.stubEnv('VITE_BASE_URL', 'https://api.example.test/api/v1/');
    vi.resetModules();

    const { apiClient } = await import('../api/client');

    expect(apiClient.defaults.baseURL).toBe('https://api.example.test/api/v1');
  });

  it('uses the same-origin API path when no URL is configured', async () => {
    vi.stubEnv('VITE_BASE_URL', '');
    vi.resetModules();

    const { apiClient } = await import('../api/client');

    expect(apiClient.defaults.baseURL).toBe('/api/v1');
  });

  it('uses the deployed Backend API in production when no URL is configured', async () => {
    vi.stubEnv('VITE_BASE_URL', '');
    vi.stubEnv('DEV', false);
    vi.resetModules();

    const { apiClient } = await import('../api/client');

    expect(apiClient.defaults.baseURL).toBe('https://bizagist-backend.vercel.app/api/v1');
  });
});
