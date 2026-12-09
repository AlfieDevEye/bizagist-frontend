import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useBlocker, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  createAdminPost,
  getAdminPost,
  updateAdminPost,
  updatePostFeatured,
  updatePostStatus,
  uploadAdminImage,
} from '../api/admin';
import { getCategories } from '../api/categories';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormField, getFieldDescriptionIds } from '../components/FormField';
import { AdminEditorSkeleton } from '../components/Skeletons';
import { ErrorState } from '../components/StateComponents';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';

const TITLE_LIMIT = 180;
const EXCERPT_LIMIT = 500;
const CONTENT_LIMIT = 100000;
const TAG_LIMIT = 5;
const TAG_LENGTH_LIMIT = 30;
const IMAGE_SIZE_LIMIT = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function emptyForm() {
  return {
    title: '',
    slug: '',
    excerpt: '',
    category: '',
    tags: [],
    content: '',
    coverImage: null,
    coverImageAlt: '',
    status: 'draft',
    featured: false,
  };
}

function formFromPost(post, categories) {
  return {
    title: post.title || '',
    slug: post.slug || '',
    excerpt: post.excerpt || '',
    category: categories.find((category) => category.slug === post.category?.slug)?.id || '',
    tags: Array.isArray(post.tags) ? post.tags.map((tag) => tag.toLowerCase()).slice(0, TAG_LIMIT) : [],
    content: post.content || '',
    coverImage: post.coverImage || null,
    coverImageAlt: post.coverImageAlt || '',
    status: post.status === 'published' ? 'published' : 'draft',
    featured: Boolean(post.featured),
  };
}

function slugPreview(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

function isAllowedMarkdownUrl(value) {
  if (!value) return false;
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function transformMarkdownUrl(value) {
  return isAllowedMarkdownUrl(value) ? value : '';
}

function PreviewLink({ href, children, ...props }) {
  if (!isAllowedMarkdownUrl(href)) return <span>{children}</span>;
  return <a {...props} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function MarkdownPreview({ content }) {
  return (
    <section className="admin-markdown-preview" aria-label="Markdown preview">
      <p className="kicker">Live preview</p>
      <div className="admin-markdown-preview-content">
        <ReactMarkdown skipHtml urlTransform={transformMarkdownUrl} components={{ a: PreviewLink }}>
          {content}
        </ReactMarkdown>
      </div>
    </section>
  );
}

function fieldErrorsFrom(error) {
  return (error.fields || []).reduce((errors, item) => {
    if (item?.field && item?.message) errors[item.field] = item.message;
    return errors;
  }, {});
}

function uploadMessage(error) {
  if (error.status === 413) return 'That image is larger than the 2 MB upload limit.';
  if (error.status === 415) return 'Choose a JPG, PNG, or WebP image.';
  if (error.status === 429) return 'Too many image uploads. Wait a little and try again.';
  if (error.status === 400) return 'The image could not be accepted. Choose a valid JPG, PNG, or WebP under 2 MB.';
  return error.message || 'The image could not be uploaded. Try again.';
}

function notFoundState() {
  return (
    <section className="not-found" role="status">
      <p className="kicker">The archive</p>
      <h1 tabIndex="-1">This story has left the newsroom.</h1>
      <p>Head back to the post list and choose another story.</p>
      <Link to="/admin/posts" className="text-link">Back to posts</Link>
    </section>
  );
}

export default function AdminPostEditorPage({ mode = 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isCreate = mode === 'create';
  const { addToast } = useToast();
  const initialForm = useMemo(emptyForm, []);
  const [values, setValues] = useState(initialForm);
  const [savedValues, setSavedValues] = useState(isCreate ? initialForm : null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isCreate);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const snapshot = JSON.stringify(values);
  const dirty = (savedValues !== null && snapshot !== JSON.stringify(savedValues)) || Boolean(tagInput.trim()) || uploading;
  const allowNavigationRef = useRef(false);
  const shouldBlock = useCallback(() => dirty && !allowNavigationRef.current, [dirty]);
  const blocker = useBlocker(shouldBlock);

  usePageMeta(
    isCreate ? 'New story — Bizagist Admin' : 'Edit story — Bizagist Admin',
    isCreate ? 'Create a Bizagist story.' : 'Edit a Bizagist story.',
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setLoadError(false);
    const categoryRequest = getCategories();
    const postRequest = isCreate ? Promise.resolve(null) : getAdminPost(id);

    Promise.all([categoryRequest, postRequest])
      .then(([items, response]) => {
        if (!active) return;
        const nextCategories = Array.isArray(items) ? items : [];
        setCategories(nextCategories);
        if (!isCreate) {
          if (!response?.post) {
            setNotFound(true);
            return;
          }
          const nextValues = formFromPost(response.post, nextCategories);
          setValues(nextValues);
          setSavedValues(nextValues);
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 404) setNotFound(true);
        else setLoadError(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, isCreate, retryKey]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    allowNavigationRef.current = false;
  }, [location.key]);

  const updateField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const addTag = () => {
    const tag = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!tag) return;
    if (tag.length > TAG_LENGTH_LIMIT) {
      setTagError(`Tags must be ${TAG_LENGTH_LIMIT} characters or fewer.`);
      return;
    }
    if (values.tags.includes(tag)) {
      setTagInput('');
      setTagError('');
      return;
    }
    if (values.tags.length >= TAG_LIMIT) {
      setTagError(`A story can have no more than ${TAG_LIMIT} tags.`);
      return;
    }
    updateField('tags', [...values.tags, tag]);
    setTagInput('');
    setTagError('');
  };

  const removeTag = (tagToRemove) => {
    updateField('tags', values.tags.filter((tag) => tag !== tagToRemove));
    setTagError('');
  };

  const uploadCover = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError('');
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > IMAGE_SIZE_LIMIT) {
      setUploadError('That image is larger than the 2 MB upload limit.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const result = await uploadAdminImage(file, (eventProgress) => {
        if (eventProgress.total) {
          setUploadProgress(Math.round((eventProgress.loaded / eventProgress.total) * 100));
        }
      });
      if (!result?.url) throw new Error('The image upload did not return a usable image URL.');
      updateField('coverImage', result.url);
      setUploadProgress(100);
      addToast('Cover image uploaded.', 'polite');
    } catch (error) {
      setUploadError(uploadMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const handleStatusChange = (status) => {
    setValues((current) => ({ ...current, status, featured: status === 'draft' ? false : current.featured }));
  };

  const save = async (event) => {
    event.preventDefault();
    if (values.coverImage && !values.coverImageAlt.trim()) {
      setFieldErrors((current) => ({ ...current, coverImageAlt: 'Add alternative text for this cover image.' }));
      return;
    }
    setSubmitting(true);
    setFieldErrors({});

    const targetStatus = event.nativeEvent.submitter?.value === 'publish' ? 'published' : values.status;
    const body = {
      title: values.title.trim(),
      excerpt: values.excerpt.trim(),
      content: values.content,
      category: values.category,
      tags: values.tags.map((tag) => tag.toLowerCase()),
      coverImage: values.coverImage || null,
      coverImageAlt: values.coverImage ? values.coverImageAlt.trim() : null,
    };

    try {
      if (isCreate) {
        const response = await createAdminPost({ ...body, status: targetStatus });
        if (!response?.post?.id) throw new Error('The story was created but the response did not include its id.');
        addToast(targetStatus === 'published' ? 'Story published.' : 'Story saved as a draft.', 'polite');
        const nextValues = {
          ...values,
          slug: response.post.slug || slugPreview(values.title),
          status: targetStatus,
          featured: false,
        };
        setValues(nextValues);
        setSavedValues(nextValues);
        allowNavigationRef.current = true;
        navigate(`/admin/posts/${encodeURIComponent(response.post.id)}/edit`, { replace: true });
        return;
      }

      const response = await updateAdminPost(id, { ...body, slug: values.slug.trim() });
      if (targetStatus !== savedValues.status) await updatePostStatus(id, targetStatus);
      const targetFeatured = targetStatus === 'published' && values.featured;
      if (targetFeatured !== Boolean(savedValues.featured)) await updatePostFeatured(id, targetFeatured);

      const nextValues = {
        ...values,
        slug: response?.post?.slug || values.slug.trim(),
        status: targetStatus,
        featured: targetFeatured,
      };
      setValues(nextValues);
      setSavedValues(nextValues);
      if (response?.slugChangedWarning) {
        addToast('Story updated. Changing a published slug breaks existing links.', 'urgent');
      } else {
        addToast(targetStatus === 'published' ? 'Story published.' : 'Story saved.', 'polite');
      }
    } catch (error) {
      const mappedErrors = fieldErrorsFrom(error);
      if (Object.keys(mappedErrors).length) setFieldErrors(mappedErrors);
      else addToast(error.message || 'The story could not be saved.', 'urgent');
    } finally {
      setSubmitting(false);
    }
  };

  const titleId = 'admin-post-title';
  const excerptId = 'admin-post-excerpt';
  const slugId = 'admin-post-slug';
  const categoryId = 'admin-post-category';
  const tagsId = 'admin-post-tags';
  const contentId = 'admin-post-content';
  const imageId = 'admin-post-cover';
  const imageAltId = 'admin-post-cover-alt';
  const publishedSlugWarning = values.status === 'published' || savedValues?.status === 'published';

  if (loading) return <section className="admin-page" aria-busy="true"><AdminEditorSkeleton /></section>;
  if (notFound) return notFoundState();
  if (loadError) return <section className="admin-page"><ErrorState onRetry={() => setRetryKey((current) => current + 1)} /></section>;

  return (
    <section className="admin-page admin-editor-page">
      <p className="kicker">Bizagist Admin / {isCreate ? 'New story' : 'Edit story'}</p>
      <div className="admin-page-heading">
        <h1 tabIndex="-1">{isCreate ? 'New story' : 'Edit story'}</h1>
        <Link className="text-link" to="/admin/posts">Back to posts</Link>
      </div>

      <form className="admin-post-editor" onSubmit={save} aria-busy={submitting || uploading}>
        <FormField
          id={titleId}
          label="Title"
          hint={`${values.title.length} / ${TITLE_LIMIT}`}
          error={fieldErrors.title}
        >
          <input
            id={titleId}
            value={values.title}
            onChange={(event) => updateField('title', event.target.value)}
            maxLength={TITLE_LIMIT}
            required
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={getFieldDescriptionIds(titleId, true, Boolean(fieldErrors.title))}
          />
        </FormField>

        <FormField
          id={slugId}
          label={isCreate ? 'Slug preview' : 'Slug'}
          hint={isCreate ? (slugPreview(values.title) || 'Generated from the title after saving.') : publishedSlugWarning ? 'Changing the slug of a published story breaks existing links.' : 'Lowercase words separated by hyphens.'}
          error={fieldErrors.slug}
        >
          {isCreate ? (
            <input id={slugId} value={slugPreview(values.title)} readOnly aria-describedby={getFieldDescriptionIds(slugId, true, Boolean(fieldErrors.slug))} />
          ) : (
            <input
              id={slugId}
              value={values.slug}
              onChange={(event) => updateField('slug', event.target.value.toLowerCase())}
              maxLength={200}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={getFieldDescriptionIds(slugId, true, Boolean(fieldErrors.slug))}
            />
          )}
        </FormField>

        <FormField
          id={excerptId}
          label="Excerpt"
          hint={`${values.excerpt.length} / ${EXCERPT_LIMIT}`}
          error={fieldErrors.excerpt}
        >
          <textarea
            id={excerptId}
            value={values.excerpt}
            onChange={(event) => updateField('excerpt', event.target.value)}
            maxLength={EXCERPT_LIMIT}
            rows="3"
            required
            aria-invalid={Boolean(fieldErrors.excerpt)}
            aria-describedby={getFieldDescriptionIds(excerptId, true, Boolean(fieldErrors.excerpt))}
          />
        </FormField>

        <FormField id={categoryId} label="Category" error={fieldErrors.category}>
          <select
            id={categoryId}
            value={values.category}
            onChange={(event) => updateField('category', event.target.value)}
            required
            aria-invalid={Boolean(fieldErrors.category)}
            aria-describedby={getFieldDescriptionIds(categoryId, false, Boolean(fieldErrors.category))}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </FormField>

        <FormField id={tagsId} label="Tags" hint={`Add up to ${TAG_LIMIT} lowercase tags.`} error={fieldErrors.tags || tagError}>
          <div className="admin-tag-entry">
            <input
              id={tagsId}
              value={tagInput}
              onChange={(event) => { setTagInput(event.target.value); setTagError(''); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault();
                  addTag();
                }
              }}
              maxLength={TAG_LENGTH_LIMIT + 1}
              aria-invalid={Boolean(fieldErrors.tags || tagError)}
              aria-describedby={getFieldDescriptionIds(tagsId, true, Boolean(fieldErrors.tags || tagError))}
            />
            <button type="button" className="button button-secondary" onClick={addTag}>Add tag</button>
          </div>
          {values.tags.length > 0 && (
            <ul className="admin-tag-list" aria-label="Story tags">
              {values.tags.map((tag) => (
                <li key={tag}>
                  <span>{tag}</span>
                  <button type="button" className="admin-tag-remove" aria-label={`Remove ${tag}`} onClick={() => removeTag(tag)}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </FormField>

        <div className="admin-markdown-layout">
          <FormField id={contentId} label="Markdown content" hint={`${values.content.length} / ${CONTENT_LIMIT}`} error={fieldErrors.content}>
            <textarea
              id={contentId}
              className="admin-markdown-input"
              value={values.content}
              onChange={(event) => updateField('content', event.target.value)}
              maxLength={CONTENT_LIMIT}
              rows="18"
              required
              aria-invalid={Boolean(fieldErrors.content)}
              aria-describedby={getFieldDescriptionIds(contentId, true, Boolean(fieldErrors.content))}
            />
          </FormField>
          <MarkdownPreview content={values.content} />
        </div>

        <section className="admin-cover-fields" aria-labelledby="admin-cover-heading">
          <h2 id="admin-cover-heading">Cover image</h2>
          <FormField
            id={imageId}
            label="Choose image"
            hint="JPG, PNG, or WebP. Maximum file size 2 MB."
            error={uploadError || fieldErrors.coverImage}
          >
            <input
              id={imageId}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={uploadCover}
              disabled={uploading}
              aria-invalid={Boolean(uploadError || fieldErrors.coverImage)}
              aria-describedby={getFieldDescriptionIds(imageId, true, Boolean(uploadError || fieldErrors.coverImage))}
            />
          </FormField>
          {uploading && <p className="admin-upload-progress" role="status">Uploading cover image… {uploadProgress}%</p>}
          {values.coverImage && (
            <div className="admin-cover-preview">
              <img src={values.coverImage} alt={values.coverImageAlt || 'Cover image preview'} />
              <button
                type="button"
                className="button button-secondary"
                onClick={() => { updateField('coverImage', null); updateField('coverImageAlt', ''); setUploadError(''); }}
              >
                Remove cover
              </button>
            </div>
          )}
          {values.coverImage && (
            <FormField
              id={imageAltId}
              label="Cover image alternative text"
              hint={`${values.coverImageAlt.length} / 300`}
              error={fieldErrors.coverImageAlt}
            >
              <input
                id={imageAltId}
                value={values.coverImageAlt}
                onChange={(event) => updateField('coverImageAlt', event.target.value)}
                maxLength={300}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.coverImageAlt)}
                aria-describedby={getFieldDescriptionIds(imageAltId, true, Boolean(fieldErrors.coverImageAlt))}
              />
            </FormField>
          )}
        </section>

        <FormField id="admin-post-status" label="Status">
          <select id="admin-post-status" value={values.status} onChange={(event) => handleStatusChange(event.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </FormField>

        {!isCreate && (
          <label className="admin-editor-toggle">
            <input
              type="checkbox"
              checked={values.featured}
              disabled={values.status !== 'published'}
              onChange={(event) => updateField('featured', event.target.checked)}
            />
            <span>Feature this story</span>
          </label>
        )}

        <div className="admin-editor-actions">
          <button type="submit" className="button button-primary" value="save" disabled={submitting || uploading}>
            {submitting ? 'Saving…' : 'Save'}
          </button>
          <button type="submit" className="button button-secondary" value="publish" disabled={submitting || uploading}>
            {submitting ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </form>

      {blocker.state === 'blocked' && (
        <ConfirmDialog
          kicker="Unsaved changes"
          title="Leave without saving?"
          description="You have unsaved changes. If you leave now, they will be lost."
          confirmLabel="Leave page"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </section>
  );
}
