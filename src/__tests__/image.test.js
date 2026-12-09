import { describe, expect, it } from 'vitest';
import { buildCloudinaryDeliveryUrl, getCoverImageSources } from '../utils/image';

describe('image delivery helper', () => {
  it('adds fixed 16:9 delivery transforms to Cloudinary URLs', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v123/bizagist/posts/story.jpg';
    const delivery = buildCloudinaryDeliveryUrl(url, 1200);
    expect(delivery).toContain('/image/upload/f_auto,q_auto,c_fill,g_auto,w_1200,h_675/');
  });

  it('leaves non-Cloudinary URLs unchanged', () => {
    expect(buildCloudinaryDeliveryUrl('/images/local-cover.jpg', 480)).toBe('/images/local-cover.jpg');
  });

  it('creates responsive srcset sources', () => {
    const sources = getCoverImageSources('https://res.cloudinary.com/demo/image/upload/v123/story.jpg', 'lead');
    expect(sources.srcSet).toContain('768w');
    expect(sources.srcSet).toContain('1200w');
  });
});
