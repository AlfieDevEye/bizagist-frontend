import { useEffect, useState } from 'react';
import { createAdminCategory, deleteAdminCategory, getAdminCategories, updateAdminCategory } from '../api/admin';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormField, getFieldDescriptionIds } from '../components/FormField';
import { AdminTableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateComponents';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';

function CategoryForm({ category, onSave, onSaved, onError, onCancel }) {
  const [name, setName] = useState(category?.name || '');
  const [group, setGroup] = useState(category?.group || 'sport');
  const [description, setDescription] = useState(category?.description || '');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const prefix = category ? `edit-category-${category.id}` : 'create-category';
  const nameId = `${prefix}-name`;
  const groupId = `${prefix}-group`;
  const descriptionId = `${prefix}-description`;

  const submit = async (event) => {
    event.preventDefault();
    setNameError('');
    setSaving(true);
    try {
      await onSave(category?.id, { name: name.trim(), group, description: description.trim() });
      if (!category) {
        setName('');
        setGroup('sport');
        setDescription('');
      }
      onSaved();
    } catch (error) {
      if (error.status === 409) setNameError(error.message);
      else onError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-category-form" onSubmit={submit}>
      <FormField id={nameId} label="Category name" error={nameError}>
        <input
          id={nameId}
          value={name}
          onChange={(event) => { setName(event.target.value); setNameError(''); }}
          required
          aria-invalid={Boolean(nameError)}
          aria-describedby={getFieldDescriptionIds(nameId, false, Boolean(nameError))}
        />
      </FormField>
      <FormField id={groupId} label="Group">
        <select id={groupId} value={group} onChange={(event) => setGroup(event.target.value)}>
          <option value="sport">Sport</option>
          <option value="general">General</option>
        </select>
      </FormField>
      <FormField id={descriptionId} label="Description">
        <textarea id={descriptionId} value={description} onChange={(event) => setDescription(event.target.value)} rows="3" />
      </FormField>
      <div className="admin-category-form-actions">
        <button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving…' : category ? 'Save changes' : 'Add category'}</button>
        {category && <button type="button" className="button button-secondary" onClick={onCancel} disabled={saving}>Cancel edit</button>}
      </div>
    </form>
  );
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [deleteTrigger, setDeleteTrigger] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  const { addToast } = useToast();

  usePageMeta('Categories — Bizagist Admin', 'Manage Bizagist story categories.');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    getAdminCategories()
      .then((items) => { if (active) setCategories(items); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const saveCategory = async (categoryId, values) => {
    try {
      if (categoryId) {
        await updateAdminCategory(categoryId, values);
        addToast('Category updated.', 'polite');
      } else {
        await createAdminCategory(values);
        addToast('Category created.', 'polite');
      }
    } finally {
      setReloadKey((current) => current + 1);
    }
  };

  const deleteCategory = async () => {
    if (!deletingCategory) return;
    setPendingId(deletingCategory.id);
    try {
      await deleteAdminCategory(deletingCategory.id);
      addToast('Category deleted.', 'polite');
    } catch (requestError) {
      addToast(requestError.message || 'The category could not be deleted.', 'urgent');
    } finally {
      setPendingId(null);
      setReloadKey((current) => current + 1);
      setDeletingCategory(null);
      setDeleteTrigger(null);
    }
  };

  const onFormError = (requestError) => {
    addToast(requestError.message || 'The category could not be saved.', 'urgent');
  };

  const groups = [
    { key: 'sport', label: 'Sport' },
    { key: 'general', label: 'General' },
  ];

  return (
    <section className="admin-page">
      <p className="kicker">Bizagist Admin</p>
      <div className="admin-page-heading"><h1 tabIndex="-1">Categories</h1></div>
      <section className="admin-category-create" aria-labelledby="create-category-heading">
        <h2 id="create-category-heading">Add a category</h2>
        <CategoryForm onSave={saveCategory} onSaved={() => {}} onError={onFormError} />
      </section>

      {loading && categories.length === 0 ? <AdminTableSkeleton /> : error ? (
        <ErrorState onRetry={() => setReloadKey((current) => current + 1)} />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories yet." />
      ) : (
        <div className="admin-category-groups">
          {groups.map(({ key, label }) => {
            const groupCategories = categories.filter((category) => category.group === key);
            if (groupCategories.length === 0) return null;
            return (
              <section className="admin-category-group" key={key} aria-labelledby={`category-group-${key}`}>
                <h2 id={`category-group-${key}`}>{label}</h2>
                <ul>
                  {groupCategories.map((category) => (
                    <li key={category.id} className="admin-category-record">
                      {editingId === category.id ? (
                        <CategoryForm
                          key={category.id}
                          category={category}
                          onSave={saveCategory}
                          onSaved={() => setEditingId(null)}
                          onError={onFormError}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <div className="admin-category-summary">
                          <div>
                            <h3>{category.name}</h3>
                            {category.description && <p>{category.description}</p>}
                          </div>
                          <div className="admin-row-actions">
                            <button type="button" className="admin-action-button" onClick={() => setEditingId(category.id)} disabled={pendingId === category.id}>Edit</button>
                            <button type="button" className="admin-action-button admin-delete-trigger" onClick={(event) => { setDeletingCategory(category); setDeleteTrigger(event.currentTarget); }} disabled={pendingId === category.id}>Delete</button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {deletingCategory && (
        <ConfirmDialog
          title={`Delete ${deletingCategory.name}?`}
          description="Stories using this category will prevent deletion. This can't be undone."
          confirmLabel="Delete category"
          busy={pendingId === deletingCategory.id}
          returnFocus={deleteTrigger}
          onCancel={() => { setDeletingCategory(null); setDeleteTrigger(null); }}
          onConfirm={deleteCategory}
        />
      )}
    </section>
  );
}
