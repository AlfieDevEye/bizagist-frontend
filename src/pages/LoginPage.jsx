import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { login } from '../api/auth';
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

export function LoginPage() {
  useLoginNotice();
  const { user, loading: authLoading, refresh } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(searchParams.get('returnTo'));
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageMeta('Sign in — Bizagist', 'Sign in to your Bizagist reader account.');

  if (authLoading) {
    return <section className="auth-page" aria-busy="true"><h1 tabIndex="-1">Sign in</h1><FeedSkeleton /></section>;
  }
  if (user) return <Navigate to={returnTo} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const formData = new FormData(event.currentTarget);
    const credentials = {
      email: String(formData.get('email') || '').trim(),
      password: String(formData.get('password') || ''),
    };

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      await login(credentials);
      const currentUser = await refresh();
      if (!currentUser) {
        setFormError("We couldn't verify your sign-in. Please try again.");
        return;
      }
      navigate(returnTo, { replace: true });
    } catch (error) {
      setFieldErrors(fieldErrorsFrom(error));
      if (error?.status === 401) setFormError('Email or password is incorrect.');
      else if (error?.status === 429) setFormError('Too many attempts. Try again later.');
      else if (!error?.fields?.length) setFormError("We couldn't sign you in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <p className="kicker">Your Bizagist account</p>
      <h1 tabIndex="-1">Sign in</h1>
      <form className="auth-form" onSubmit={submit}>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <FormField id="login-email" label="Email" error={fieldErrors.email}>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={getFieldDescriptionIds('login-email', false, Boolean(fieldErrors.email))}
          />
        </FormField>
        <FormField id="login-password" label="Password" error={fieldErrors.password}>
          <div className="password-input-wrap">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={getFieldDescriptionIds('login-password', false, Boolean(fieldErrors.password))}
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
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="auth-switch">New to Bizagist? <Link to="/register">Create an account</Link></p>
    </section>
  );
}
