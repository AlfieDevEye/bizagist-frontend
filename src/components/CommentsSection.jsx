import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createComment, deleteComment, getComments } from '../api/posts';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState, ErrorState } from './StateComponents';
import { CommentsSkeleton } from './Skeletons';
import { formatStoryDate } from './PostMeta';
import { FormField } from './FormField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const COMMENT_MAX_LENGTH = 1000;
const COMMENT_PAGE_SIZE = 10;

export function CommentsSection({ postId, commentCount, onCountChange }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const [comments, setComments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [body, setBody] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmingComment, setConfirmingComment] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const deleteButtonRef = useRef(null);

  const loadPage = async (page = 1, append = false) => {
    setLoadError(null);
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const response = await getComments(postId, { page, limit: COMMENT_PAGE_SIZE });
      setComments((current) => {
        const received = Array.isArray(response.items) ? response.items : [];
        if (!append) return received;
        const ids = new Set(current.map((comment) => comment.id));
        return [...current, ...received.filter((comment) => !ids.has(comment.id))];
      });
      setPagination(response.pagination || { page, totalPages: page });
    } catch (error) {
      setLoadError({ error, page, append });
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setComments([]);
    getComments(postId, { page: 1, limit: COMMENT_PAGE_SIZE })
      .then((response) => {
        if (!active) return;
        setComments(Array.isArray(response.items) ? response.items : []);
        setPagination(response.pagination || { page: 1, totalPages: 1 });
      })
      .catch((error) => {
        if (active) setLoadError({ error, page: 1, append: false });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [postId]);

  const submit = async (event) => {
    event.preventDefault();
    const trimmedBody = body.trim();
    if (submitting || !trimmedBody || body.length > COMMENT_MAX_LENGTH) return;

    setSubmitting(true);
    setFieldError('');
    setFormError('');
    try {
      const response = await createComment(postId, { body: trimmedBody });
      const comment = response.comment || response;
      const nextCount = Number.isFinite(response.commentCount) ? response.commentCount : commentCount + 1;
      setComments((current) => [comment, ...current.filter((item) => item.id !== comment.id)]);
      onCountChange(nextCount);
      setBody('');
      addToast('Comment posted.');
    } catch (error) {
      if (error?.status === 429) setFormError('Too many comments, try again in a minute.');
      else {
        const bodyError = error?.fields?.find((item) => item.field === 'body')?.message;
        setFieldError(bodyError || 'Your comment could not be posted. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const removeComment = async () => {
    if (!confirmingComment || pendingDeleteId) return;
    const commentId = confirmingComment.id;
    setPendingDeleteId(commentId);
    try {
      const response = await deleteComment(commentId);
      onCountChange(Number.isFinite(response.commentCount) ? response.commentCount : Math.max(0, commentCount - 1));
      setComments((current) => current.filter((comment) => comment.id !== commentId));
      setConfirmingComment(null);
      addToast('Comment deleted.');
    } catch {
      addToast("We couldn't delete this comment. Try again.", 'urgent');
    } finally {
      setPendingDeleteId(null);
    }
  };

  const loginReturnTo = `${location.pathname}${location.search}#comments`;
  const tooLong = body.length > COMMENT_MAX_LENGTH;
  const visibleFieldError = tooLong ? `Comments must be ${COMMENT_MAX_LENGTH} characters or fewer.` : fieldError;

  return (
    <section className="comments-section" id="comments" aria-labelledby="comments-heading">
      <div className="section-heading">
        <div><p className="kicker">Join the conversation</p><h2 id="comments-heading">Comments <span>({commentCount})</span></h2></div>
        <span className="section-rule" />
      </div>
      {user ? (
        <form className="comment-form" onSubmit={submit} noValidate>
          <FormField id="comment-body" label="Your comment" error={visibleFieldError}>
            <textarea
              id="comment-body"
              name="body"
              rows="4"
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                setFieldError('');
                setFormError('');
              }}
              aria-invalid={Boolean(visibleFieldError)}
              aria-describedby={visibleFieldError ? 'comment-body-error comment-counter' : 'comment-counter'}
            />
            <span className="comment-counter" id="comment-counter" aria-live="polite">
              {body.length}/{COMMENT_MAX_LENGTH}
            </span>
          </FormField>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button
            className="button button-primary"
            type="submit"
            disabled={submitting || !body.trim() || tooLong}
          >
            {submitting ? 'Posting…' : 'Post comment'}
          </button>
        </form>
      ) : (
        <p className="comment-signin">
          <Link to={`/login?returnTo=${encodeURIComponent(loginReturnTo)}`} state={{ notice: 'login-required' }}>
            Sign in to comment
          </Link>
        </p>
      )}

      {loading ? (
        <div aria-busy="true"><CommentsSkeleton /></div>
      ) : loadError && !loadError.append ? (
        <ErrorState onRetry={() => loadPage(1)} message="Comments could not be loaded. Please try again." />
      ) : comments.length === 0 ? (
        <EmptyState title="No comments yet. Start the conversation." />
      ) : (
        <>
          <ol className="comment-list">
            {comments.map((comment) => {
              const date = formatStoryDate(comment.createdAt) || 'Recently';
              return (
                <li className="comment-item" key={comment.id}>
                  <div className="comment-meta">
                    <strong>{comment.author?.name || 'Reader'}</strong>
                    <time dateTime={comment.createdAt || undefined}>{date}</time>
                    {comment.canDelete && (
                      <button
                        type="button"
                        className="comment-delete"
                        disabled={pendingDeleteId === comment.id}
                        onClick={(event) => {
                          deleteButtonRef.current = event.currentTarget;
                          setConfirmingComment(comment);
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  <p className="comment-body">{comment.body}</p>
                </li>
              );
            })}
          </ol>
          {loadError?.append && <ErrorState onRetry={() => loadPage(loadError.page, true)} message="More comments could not be loaded." />}
          {pagination?.page < pagination?.totalPages && (
            <button
              type="button"
              className="button button-secondary comment-load-more"
              disabled={loadingMore}
              onClick={() => loadPage(pagination.page + 1, true)}
            >
              {loadingMore ? 'Loading comments…' : 'Load more'}
            </button>
          )}
        </>
      )}
      {confirmingComment && (
        <ConfirmDialog
          title="Delete this comment?"
          description="This comment will be removed permanently. This can't be undone."
          confirmLabel="Delete comment"
          busy={pendingDeleteId === confirmingComment.id}
          returnFocus={deleteButtonRef.current}
          onCancel={() => setConfirmingComment(null)}
          onConfirm={removeComment}
        />
      )}
    </section>
  );
}
