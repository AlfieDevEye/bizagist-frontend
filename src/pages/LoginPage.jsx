import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { login } from '../api/auth';
import { FieldErrorSummary, FormField, getFieldDescriptionIds } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FeedSkeleton } from '../components/Skeletons';
import { usePageMeta } from '../hooks/usePageMeta';
import { getSafeReturnTo } from '../utils/auth-navigation';
import { useLoginNotice } from '../hooks/useLoginNotice';
import { validateEmail } from '../utils/validation';

const LOGIN_FIELDS = [
  { key: 'email', id: 'login-email', label: 'Email' },
  { key: 'password', id: 'login-password', label: 'Password' },
];

function fieldErrorsFrom(error) {
  const allowedFields = new Set(LOGIN_FIELDS.map(({ key }) => key));
  return (error?.fields || []).reduce((errors, item) => {
    if (allowedFields.has(item?.field) && item?.message) errors[item.field] = item.message;
    return errors;
  }, {});
}

export function LoginPage() {
  useLoginNotice();
  const { user, loading: authLoading, refresh } = useAuth();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(searchParams.get('returnTo'));
  const [values, setValues] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageMeta('Sign in — Bizagist', 'Sign in to your Bizagist reader account.');

  const validationErrors = {
    email: validateEmail(values.email).message,
    password: values.password ? '' : 'Password is required.',
  };
  const visibleErrors = Object.fromEntries(LOGIN_FIELDS.map(({ key }) => [
    key,
    serverErrors[key] || ((touched[key] || showErrorSummary) ? validationErrors[key] : ''),
  ]));
  const summaryErrors = showErrorSummary
    ? LOGIN_FIELDS
      .filter(({ key }) => visibleErrors[key])
      .map(({ key, ...field }) => ({ ...field, message: visibleErrors[key] }))
    : [];

  if (authLoading) {
    return <section className="auth-page" aria-busy="true"><h1 tabIndex="-1">Sign in</h1><FeedSkeleton /></section>;
  }
  if (user) return <Navigate to={returnTo} replace />;

  const updateField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const focusFirstInvalid = (errors) => {
    const firstInvalid = LOGIN_FIELDS.find(({ key }) => errors[key]);
    if (firstInvalid) document.getElementById(firstInvalid.id)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const invalidFields = {
      email: validateEmail(values.email).message,
      password: values.password ? '' : 'Password is required.',
    };
    const errors = Object.fromEntries(Object.entries(invalidFields).filter(([, message]) => message));
    setServerErrors({});
    setFormError('');
    if (Object.keys(errors).length) {
      setTouched({ email: true, password: true });
      setShowErrorSummary(true);
      focusFirstInvalid(errors);
      addToast('Please fix the highlighted fields.', 'urgent');
      return;
    }

    setShowErrorSummary(false);
    setSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      const currentUser = await refresh();
      if (!currentUser) {
        setFormError("We couldn't verify your sign-in. Please try again.");
        return;
      }
      navigate(returnTo, { replace: true });
    } catch (error) {
      const nextErrors = fieldErrorsFrom(error);
      setServerErrors(nextErrors);
      if (Object.keys(nextErrors).length) {
        setShowErrorSummary(true);
        setTouched((current) => ({ ...current, ...Object.fromEntries(Object.keys(nextErrors).map((field) => [field, true])) }));
        focusFirstInvalid(nextErrors);
      } else {
        setShowErrorSummary(false);
      }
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
      <form className="auth-form" noValidate onSubmit={submit}>
        <FieldErrorSummary errors={summaryErrors} />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <FormField id="login-email" label="Email" hint="Use a full email like name@example.com" error={visibleErrors.email}>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={values.email}
            onBlur={() => setTouched((current) => ({ ...current, email: true }))}
            onChange={(event) => updateField('email', event.target.value)}
            aria-invalid={Boolean(visibleErrors.email)}
            aria-describedby={getFieldDescriptionIds('login-email', true, Boolean(visibleErrors.email))}
          />
        </FormField>
        <FormField id="login-password" label="Password" hint="Enter your account password" error={visibleErrors.password}>
          <div className="password-input-wrap">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={values.password}
              onBlur={() => setTouched((current) => ({ ...current, password: true }))}
              onChange={(event) => updateField('password', event.target.value)}
              aria-invalid={Boolean(visibleErrors.password)}
              aria-describedby={getFieldDescriptionIds('login-password', true, Boolean(visibleErrors.password))}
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
