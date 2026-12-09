import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LikeButton } from './LikeButton';

function getPostUrl(slug) {
  return `${window.location.origin}/posts/${encodeURIComponent(slug)}`;
}

function SocialLink({ href, label }) {
  return (
    <a href={href} role="menuitem" target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}

export function PostActions({
  postId,
  slug,
  title,
  excerpt,
  likeCount,
  likedByMe,
  commentCount,
  onComment,
}) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);
  const shareButtonRef = useRef(null);
  const shareMenuRef = useRef(null);

  const closeShareMenu = () => {
    setShareOpen(false);
    shareButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!shareOpen) return undefined;

    const handlePointerDown = (event) => {
      if (shareMenuRef.current?.contains(event.target) || shareButtonRef.current?.contains(event.target)) return;
      closeShareMenu();
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeShareMenu();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    shareMenuRef.current?.querySelector('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shareOpen]);

  const handleComment = () => {
    if (!user) {
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { state: { notice: 'login-required' } });
      return;
    }
    onComment();
  };

  const copyLink = async () => {
    try {
      await window.navigator.clipboard.writeText(getPostUrl(slug));
      addToast('Link copied');
    } catch {
      addToast('Unable to copy the link. Copy it from your browser address bar.', 'urgent');
    }
    closeShareMenu();
  };

  const share = async () => {
    const url = getPostUrl(slug);
    if (typeof window.navigator.share === 'function') {
      try {
        await window.navigator.share({ title, text: excerpt, url });
      } catch (error) {
        if (error?.name !== 'AbortError') addToast('Unable to share this story.', 'urgent');
      }
      return;
    }
    setShareOpen((open) => !open);
  };

  const url = getPostUrl(slug);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title || '');
  const encodedExcerpt = encodeURIComponent(excerpt || '');

  return (
    <nav className="post-actions" aria-label="Story actions">
      <LikeButton postId={postId} slug={slug} likeCount={likeCount} likedByMe={likedByMe} />
      <div className="post-action-item">
        <button type="button" className="post-action-icon" aria-label="Comment on this story" onClick={handleComment}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.6-.9L4 20l1.2-4.1A7.5 7.5 0 1 1 20 11.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="post-action-label">Comment <span>{commentCount}</span></span>
      </div>
      <div className="post-action-item post-share-wrap">
        <button
          ref={shareButtonRef}
          type="button"
          className="post-action-icon"
          aria-label="Share this story"
          aria-haspopup={typeof window.navigator.share === 'function' ? undefined : 'menu'}
          aria-expanded={typeof window.navigator.share === 'function' ? undefined : shareOpen}
          onClick={share}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M14 5 20 11l-6 6M20 11H9a5 5 0 0 0-5 5v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="post-action-label">Share</span>
        {shareOpen && (
          <div className="post-share-menu" role="menu" aria-label="Share this story" ref={shareMenuRef}>
            <button type="button" role="menuitem" onClick={copyLink}>Copy link</button>
            <SocialLink label="WhatsApp" href={`https://wa.me/?text=${encodeURIComponent(`${excerpt || ''} ${url}`.trim())}`} />
            <SocialLink label="X" href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedExcerpt}`} />
            <SocialLink label="Facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} />
            <a role="menuitem" href={`mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${excerpt || ''}\n\n${url}`)}`}>Email</a>
          </div>
        )}
      </div>
    </nav>
  );
}
