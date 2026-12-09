import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { likePost, unlikePost } from '../api/posts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LikeButton({ postId, likeCount: initialLikeCount = 0, likedByMe: initialLiked = false }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [liked, setLiked] = useState(Boolean(initialLiked));
  const [likeCount, setLikeCount] = useState(Number(initialLikeCount) || 0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setLiked(Boolean(initialLiked));
    setLikeCount(Number(initialLikeCount) || 0);
  }, [postId, initialLiked, initialLikeCount]);

  const handleClick = async () => {
    if (!user) {
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { state: { notice: 'login-required' } });
      return;
    }
    if (pending) return;

    const previousLiked = liked;
    const previousCount = likeCount;
    const nextLiked = !previousLiked;
    setLiked(nextLiked);
    setLikeCount(Math.max(0, previousCount + (nextLiked ? 1 : -1)));
    setPending(true);
    try {
      const state = nextLiked ? await likePost(postId) : await unlikePost(postId);
      setLiked(state.liked);
      setLikeCount(state.likeCount);
    } catch {
      setLiked(previousLiked);
      setLikeCount(previousCount);
      addToast("We couldn't update this like. Try again.", 'urgent');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="post-action-item">
      <button
        type="button"
        className="post-action-icon"
        aria-label="Like this story"
        aria-pressed={liked}
        aria-busy={pending}
        disabled={pending}
        onClick={handleClick}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.4 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"
            fill={liked ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span className="post-action-label">{liked ? 'Liked' : 'Like'} <span className="like-count">{likeCount}</span></span>
    </div>
  );
}
