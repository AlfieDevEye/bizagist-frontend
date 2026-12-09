import { Link } from 'react-router-dom';
import { CategoryLabel } from './CategoryLabel';
import { PostMeta } from './PostMeta';
import { CoverImage } from './CoverImage';

export function LeadStory({ post }) {
  return (
    <article className="lead-story">
      <CategoryLabel category={post.category} />
      <CoverImage
        coverImage={post.coverImage}
        coverImageAlt={post.coverImageAlt}
        eager
        preset="lead"
        category={post.category?.name}
        className="lead-story-image"
      />
      <div className="lead-story-copy">
        <h2><Link to={`/posts/${post.slug}`}>{post.title}</Link></h2>
        {post.excerpt && <p className="lead-excerpt">{post.excerpt}</p>}
        <PostMeta author={post.author} publishedAt={post.publishedAt} readTimeMinutes={post.readTimeMinutes} />
      </div>
    </article>
  );
}

export function SecondaryStory({ post }) {
  return (
    <article className="secondary-story">
      <CoverImage
        coverImage={post.coverImage}
        coverImageAlt={post.coverImageAlt}
        preset="secondary"
        category={post.category?.name}
        className="secondary-story-image"
      />
      <div>
        <CategoryLabel category={post.category} />
        <h3><Link to={`/posts/${post.slug}`}>{post.title}</Link></h3>
        <PostMeta author={post.author} publishedAt={post.publishedAt} readTimeMinutes={post.readTimeMinutes} />
      </div>
    </article>
  );
}

export function CompactStory({ post, className = '' }) {
  return (
    <article className={`compact-story ${className}`.trim()}>
      <CategoryLabel category={post.category} />
      <h3><Link to={`/posts/${post.slug}`}>{post.title}</Link></h3>
      <PostMeta author={post.author} publishedAt={post.publishedAt} readTimeMinutes={post.readTimeMinutes} />
    </article>
  );
}
