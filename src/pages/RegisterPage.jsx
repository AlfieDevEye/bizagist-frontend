import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { register } from '../api/auth';
import { FormField, getFieldDescriptionIds } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { FeedSkeleton } from '../components/Skeletons';
import { usePageMeta } from '../hooks/usePageMeta';
import { getSafeReturnTo } from '../utils/auth-navigation';
import { useLoginNotice } from '../hooks/useLoginNotice';

function fieldErrorsFrom(error) {
  return (error?.fields || []).reduce((errors, item) => {
    if (item?.field && item?.message) errors[item.field] = item.message;
    return errors;
  }, {});
}

export function RegisterPage() {
  useLoginNotice();
  const { user, loading: authLoading, refresh } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(searchParams.get('returnTo'));
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageMeta('Create an account — Bizagist', 'Create a Bizagist reader account.');

  if (authLoading) {
    return <section className="auth-page" aria-busy="true"><h1 tabIndex="-1">Create an account</h1><FeedSkeleton /></section>;
  }
  if (user) return <Navigate to={returnTo} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const formData = new FormData(event.currentTarget);
    const values = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      password: String(formData.get('password') || ''),
    };

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      await register(values);
      const currentUser = await refresh();
      if (!currentUser) {
        setFormError("We couldn't verify your account. Please try again.");
        return;
      }
      navigate(returnTo, { replace: true });
    } catch (error) {
      const nextErrors = fieldErrorsFrom(error);
      if (error?.status === 409 && !nextErrors.email) {
        nextErrors.email = 'An account with this email already exists.';
      }
      setFieldErrors(nextErrors);
      if (error?.status === 429) setFormError('Too many attempts. Try again later.');
      else if (!Object.keys(nextErrors).length) setFormError("We couldn't create your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <p className="kicker">Join the conversation</p>
      <h1 tabIndex="-1">Create an account</h1>
      <form className="auth-form" onSubmit={submit}>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <FormField id="register-name" label="Name" error={fieldErrors.name}>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={getFieldDescriptionIds('register-name', false, Boolean(fieldErrors.name))}
          />
        </FormField>
        <FormField id="register-email" label="Email" error={fieldErrors.email}>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={getFieldDescriptionIds('register-email', false, Boolean(fieldErrors.email))}
          />
        </FormField>
        <FormField id="register-password" label="Password" hint="Use at least 8 characters." error={fieldErrors.password}>
          <div className="password-input-wrap">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength="8"
              required
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={getFieldDescriptionIds('register-password', true, Boolean(fieldErrors.password))}
            />
            <button
              type="button"
              className="password-toggle"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((shown) => !shown)}
            >
              {showPassword ? 'Hide password' : 'Show password'}
            </button>
          </div>
        </FormField>
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </section>
  );
}
