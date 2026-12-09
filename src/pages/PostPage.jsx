import ReactMarkdown from 'react-markdown';
import { Link, useParams } from 'react-router-dom';
import { getPost } from '../api/posts';
import { CategoryLabel } from '../components/CategoryLabel';
import { CompactStory } from '../components/StoryCards';
import { CoverImage } from '../components/CoverImage';
import { ErrorState } from '../components/StateComponents';
import { ArticleSkeleton } from '../components/Skeletons';
import { PostActions } from '../components/PostActions';
import { CommentsSection } from '../components/CommentsSection';
import { PostMeta } from '../components/PostMeta';
import { ReadingProgress } from '../components/ReadingProgress';
import { useAsync } from '../hooks/useAsync';
import { usePageMeta } from '../hooks/usePageMeta';
import { useEffect, useState } from 'react';

function isAllowedMarkdownUrl(value) {
  if (!value) return false;
  try {
    const protocol = new URL(value).protocol;
    return ['http:', 'https:', 'mailto:'].includes(protocol);
  } catch {
    return false;
  }
}

function transformMarkdownUrl(value) {
  return isAllowedMarkdownUrl(value) ? value : '';
}

function MarkdownLink({ href, children, ...props }) {
  if (!isAllowedMarkdownUrl(href)) return <span>{children}</span>;
  return (
    <a {...props} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function PostNotFound() {
  return (
    <section className="not-found" role="status">
      <p className="kicker">The archive</p>
      <h1 tabIndex="-1">This story has left the newsroom.</h1>
      <p>Head back to the front page and pick another.</p>
      <Link to="/" className="text-link">Back to the front page</Link>
    </section>
  );
}

export function PostPage() {
  const { slug } = useParams();
  const request = useAsync(() => getPost(slug), [slug]);
  const post = request.data?.post;
  const [commentCount, setCommentCount] = useState(0);

  useEffect(() => {
    setCommentCount(Number(post?.commentCount) || 0);
  }, [post?.id, post?.commentCount]);

  usePageMeta(
    post?.title || 'Story — Bizagist',
    post?.excerpt || 'Read the latest sports analysis and stories from Bizagist.',
  );

  if (request.loading) {
    return <article className="post-shell" aria-busy="true"><ArticleSkeleton /></article>;
  }
  if (request.error?.status === 404) return <PostNotFound />;
  if (request.error) return <ErrorState onRetry={request.retry} />;
  if (!post) return <ErrorState onRetry={request.retry} />;

  const related = Array.isArray(request.data.related) ? request.data.related.slice(0, 4) : [];
  const tags = Array.isArray(post.tags) ? post.tags : [];

  return (
    <>
      <ReadingProgress />
      <article className="post-shell">
        <header className="post-header">
          <CategoryLabel category={post.category} />
          <h1 tabIndex="-1">{post.title}</h1>
          <PostMeta author={post.author} publishedAt={post.publishedAt} readTimeMinutes={post.readTimeMinutes} />
        </header>
        <CoverImage
          coverImage={post.coverImage}
          coverImageAlt={post.coverImageAlt}
          eager
          preset="article"
          category={post.category?.name}
          className="post-cover"
        />
        <PostActions
          key={post.id}
          postId={post.id}
          slug={post.slug}
          title={post.title}
          excerpt={post.excerpt}
          likeCount={post.likeCount}
          likedByMe={post.likedByMe}
          commentCount={commentCount}
          onComment={() => {
            const comments = document.getElementById('comments');
            const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            comments?.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
            document.getElementById('comment-body')?.focus({ preventScroll: true });
          }}
        />
        <div className="article-body">
          <ReactMarkdown
            skipHtml
            urlTransform={transformMarkdownUrl}
            components={{ a: MarkdownLink }}
          >
            {post.content || ''}
          </ReactMarkdown>
        </div>
        <CommentsSection key={post.id} postId={post.id} commentCount={commentCount} onCountChange={setCommentCount} />
        {tags.length > 0 && (
          <nav className="post-tags" aria-label="Story topics">
            {tags.map((tag) => (
              <Link key={tag} to={`/search?q=${encodeURIComponent(tag)}`} className="post-tag">
                {tag}
              </Link>
            ))}
          </nav>
        )}
        {related.length > 0 && (
          <section className="related-stories" aria-labelledby="keep-reading-heading">
            <div className="section-heading">
              <div><p className="kicker">More from the desk</p><h2 id="keep-reading-heading">Keep reading</h2></div>
              <span className="section-rule" />
            </div>
            <div className="latest-list">
              {related.map((story) => <CompactStory key={story.id || story.slug} post={story} />)}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
