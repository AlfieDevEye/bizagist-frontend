export function formatStoryDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function PostMeta({ author, publishedAt, readTimeMinutes, date }) {
  const parts = [];
  if (author?.name) parts.push(author.name);
  const storyDate = formatStoryDate(publishedAt || date);
  if (storyDate) parts.push(storyDate);
  if (readTimeMinutes) parts.push(`${readTimeMinutes} min read`);
  if (!parts.length) return null;
  return <p className="post-meta">{parts.join(' · ')}</p>;
}
