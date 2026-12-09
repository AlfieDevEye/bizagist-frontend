export const COVER_IMAGE_WIDTHS = {
  lead: 1200,
  secondary: 768,
  compact: 480,
  article: 1200,
};

function heightForWidth(width) {
  return Math.round((width * 9) / 16);
}

export function buildCloudinaryDeliveryUrl(url, width) {
  if (!url || typeof url !== 'string') return '';
  if (!/^https?:\/\//i.test(url) || !/res\.cloudinary\.com/i.test(url)) return url;
  if (!url.includes('/image/upload/')) return url;

  const targetWidth = Number(width) || COVER_IMAGE_WIDTHS.article;
  const height = heightForWidth(targetWidth);
  const transform = `f_auto,q_auto,c_fill,g_auto,w_${targetWidth},h_${height}`;
  const [beforeUpload, afterUpload] = url.split('/image/upload/');
  if (/^(?:[^/]+\/)*[^/]*(?:f_auto|q_auto|c_fill|g_auto|w_\d+)/i.test(afterUpload.split('/')[0])) return url;
  return `${beforeUpload}/image/upload/${transform}/${afterUpload}`;
}

export const buildImageUrl = buildCloudinaryDeliveryUrl;
export const buildCloudinaryUrl = buildCloudinaryDeliveryUrl;
export const getImageUrl = buildCloudinaryDeliveryUrl;

export function getCoverImageSources(url, preset = 'secondary') {
  if (!url || !/res\.cloudinary\.com/i.test(url)) {
    return { src: url || '', srcSet: '', sizes: '' };
  }

  const widths = preset === 'lead'
    ? [768, 1200]
    : preset === 'compact'
      ? [480, 768]
      : [480, 768, 1200];
  const srcSet = widths
    .map((width) => `${buildCloudinaryDeliveryUrl(url, width)} ${width}w`)
    .join(', ');

  return {
    src: buildCloudinaryDeliveryUrl(url, COVER_IMAGE_WIDTHS[preset] || COVER_IMAGE_WIDTHS.article),
    srcSet,
    sizes: preset === 'lead'
      ? '(max-width: 767px) 100vw, 66vw'
      : preset === 'compact'
        ? '(max-width: 767px) 100vw, 360px'
        : '(max-width: 767px) 100vw, 42vw',
  };
}
