import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { register } from '../api/auth';
import { FieldErrorSummary, FormField, getFieldDescriptionIds } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FeedSkeleton } from '../components/Skeletons';
import { usePageMeta } from '../hooks/usePageMeta';
import { getSafeReturnTo } from '../utils/auth-navigation';
import { useLoginNotice } from '../hooks/useLoginNotice';
import { getPasswordChecks, validateEmail, validateName, validatePassword } from '../utils/validation';

const REGISTRATION_FIELDS = [
  { key: 'name', id: 'register-name', label: 'Name' },
  { key: 'email', id: 'register-email', label: 'Email' },
  { key: 'password', id: 'register-password', label: 'Password' },
];

function fieldErrorsFrom(error) {
  const allowedFields = new Set(REGISTRATION_FIELDS.map(({ key }) => key));
  return (error?.fields || []).reduce((errors, item) => {
    if (allowedFields.has(item?.field) && item?.message) errors[item.field] = item.message;
    return errors;
  }, {});
}

function truncatePassword(value) {
  let result = '';
  for (const character of value) {
    if (result.length + character.length > 15) break;
    result += character;
  }
  return result;
}

function PasswordChecklist({ checks }) {
  return (
    <div className="password-requirements" aria-live="polite" aria-atomic="false">
      <ul>
        {checks.map((check) => (
          <li key={check.id} className={check.met ? 'is-met' : 'is-not-met'}>
            <svg aria-hidden="true" viewBox="0 0 16 16" focusable="false">
              {check.met
                ? <path d="m3 8.2 3.2 3.1L13 4.8" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                : <path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />}
            </svg>
            <span>{check.label}</span>
            <span className="visually-hidden">{check.met ? 'met' : 'not met'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RegisterPage() {
  useLoginNotice();
  const { user, loading: authLoading, refresh } = useAuth();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(searchParams.get('returnTo'));
  const namePasteRef = useRef(false);
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageMeta('Create an account — Bizagist', 'Create a Bizagist reader account.');

  const checks = getPasswordChecks(values.password, { name: values.name, email: values.email });
  const passedChecks = checks.filter((check) => check.met).length;
  const passwordStrength = passedChecks >= 7 ? 'Strong' : passedChecks >= 4 ? 'Okay' : 'Weak';
  const validationErrors = {
    name: validateName(values.name).message,
    email: validateEmail(values.email).message,
    password: validatePassword(values.password, { name: values.name, email: values.email }).message,
  };
  const visibleErrors = Object.fromEntries(REGISTRATION_FIELDS.map(({ key }) => [
    key,
    serverErrors[key] || ((touched[key] || showErrorSummary) ? validationErrors[key] : ''),
  ]));
  const summaryErrors = showErrorSummary
    ? REGISTRATION_FIELDS
      .filter(({ key }) => visibleErrors[key])
      .map(({ key, ...field }) => ({ ...field, message: visibleErrors[key] }))
    : [];

  if (authLoading) {
    return <section className="auth-page" aria-busy="true"><h1 tabIndex="-1">Create an account</h1><FeedSkeleton /></section>;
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

  const touchField = (field) => setTouched((current) => ({ ...current, [field]: true }));

  const focusFirstInvalid = (errors) => {
    const firstInvalid = REGISTRATION_FIELDS.find(({ key }) => errors[key]);
    if (firstInvalid) document.getElementById(firstInvalid.id)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validation = {
      name: validateName(values.name),
      email: validateEmail(values.email),
      password: validatePassword(values.password, { name: values.name, email: values.email }),
    };
    const invalidFields = Object.fromEntries(
      Object.entries(validation)
        .filter(([, result]) => !result.valid)
        .map(([field, result]) => [field, result.message]),
    );

    setServerErrors({});
    setFormError('');
    if (Object.keys(invalidFields).length) {
      setTouched({ name: true, email: true, password: true });
      setShowErrorSummary(true);
      focusFirstInvalid(invalidFields);
      addToast('Please fix the highlighted fields.', 'urgent');
      return;
    }

    setShowErrorSummary(false);
    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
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
      setServerErrors(nextErrors);
      if (error?.status === 400 && Object.keys(nextErrors).length) {
        setTouched((current) => ({ ...current, ...Object.fromEntries(Object.keys(nextErrors).map((field) => [field, true])) }));
        setShowErrorSummary(true);
        focusFirstInvalid(nextErrors);
      } else {
        setShowErrorSummary(false);
        if (error?.status === 429) setFormError('Too many attempts. Try again later.');
        else if (!Object.keys(nextErrors).length) setFormError("We couldn't create your account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const passwordLength = Array.from(values.password).length;

  return (
    <section className="auth-page">
      <p className="kicker">Join the conversation</p>
      <h1 tabIndex="-1">Create an account</h1>
      <form className="auth-form" noValidate onSubmit={submit}>
        <FieldErrorSummary errors={summaryErrors} />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <FormField id="register-name" label="Name" hint="Letters only, 2 to 50 characters" error={visibleErrors.name}>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            onBlur={() => touchField('name')}
            onPaste={() => {
              namePasteRef.current = true;
              window.setTimeout(() => { namePasteRef.current = false; }, 0);
            }}
            onChange={(event) => {
              const isPaste = namePasteRef.current || event.nativeEvent.inputType === 'insertFromPaste';
              namePasteRef.current = false;
              const value = isPaste ? event.target.value : event.target.value.replace(/\p{N}/gu, '');
              updateField('name', value);
            }}
            aria-invalid={Boolean(visibleErrors.name)}
            aria-describedby={getFieldDescriptionIds('register-name', true, Boolean(visibleErrors.name))}
          />
        </FormField>
        <FormField id="register-email" label="Email" hint="Use a full email like name@example.com" error={visibleErrors.email}>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={values.email}
            onBlur={() => touchField('email')}
            onChange={(event) => updateField('email', event.target.value)}
            aria-invalid={Boolean(visibleErrors.email)}
            aria-describedby={getFieldDescriptionIds('register-email', true, Boolean(visibleErrors.email))}
          />
        </FormField>
        <FormField
          id="register-password"
          label="Password"
          hint="8 to 15 characters with upper and lower case, a number and a symbol"
          error={visibleErrors.password}
        >
          <div className="password-input-wrap">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              maxLength={15}
              required
              value={values.password}
              onBlur={() => touchField('password')}
              onChange={(event) => updateField('password', truncatePassword(event.target.value))}
              aria-invalid={Boolean(visibleErrors.password)}
              aria-describedby={getFieldDescriptionIds('register-password', true, Boolean(visibleErrors.password))}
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
        <PasswordChecklist checks={checks} />
        <div className="password-feedback">
          <span>Password strength: <strong>{passwordStrength}</strong></span>
          <span aria-label="Password character count">{passwordLength} / 15</span>
        </div>
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </section>
  );
}
