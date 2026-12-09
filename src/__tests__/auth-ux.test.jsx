import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logout, getCurrentUser, login, register } from '../api/auth';
import { likePost, unlikePost } from '../api/posts';
import { AuthContext, AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { ToastRegion } from '../components/ToastRegion';
import { LikeButton } from '../components/LikeButton';
import { Masthead } from '../components/Masthead';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

vi.mock('../api/auth', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

vi.mock('../api/posts', () => ({
  likePost: vi.fn(),
  unlikePost: vi.fn(),
}));

vi.mock('../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([]),
}));

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function renderAuthPage(path, element, user = null, refresh = vi.fn().mockResolvedValue({ name: 'Reader', role: 'reader' })) {
  return render(
    <ToastProvider>
      <AuthContext.Provider value={{ user, isAdmin: user?.role === 'admin', loading: false, refresh, logout: vi.fn() }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/login" element={element} />
            <Route path="/register" element={element} />
            <Route path="*" element={<p>Home destination</p>} />
          </Routes>
          <LocationText />
        </MemoryRouter>
        <ToastRegion />
      </AuthContext.Provider>
    </ToastProvider>,
  );
}

function renderLikeButton({ user = null, likeCount = 4, likedByMe = false } = {}) {
  return render(
    <ToastProvider>
      <AuthContext.Provider value={{ user }}>
        <MemoryRouter initialEntries={['/posts/test-story']}>
          <LikeButton postId="0123456789abcdef01234567" slug="test-story" likeCount={likeCount} likedByMe={likedByMe} />
          <LocationText />
        </MemoryRouter>
      </AuthContext.Provider>
      <ToastRegion />
    </ToastProvider>,
  );
}

function renderMasthead(user = null) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthContext.Provider value={{ user, isAdmin: user?.role === 'admin', loading: false, logout: vi.fn(), refresh: vi.fn() }}>
          <MemoryRouter initialEntries={['/']}>
            <Masthead />
            <LocationText />
          </MemoryRouter>
        </AuthContext.Provider>
        <ToastRegion />
      </ToastProvider>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('login and registration forms', () => {
  it('logs in, refreshes the current user, and navigates to a safe return path', async () => {
    const refresh = vi.fn().mockResolvedValue({ name: 'Reader', role: 'reader' });
    login.mockResolvedValue({});
    renderAuthPage('/login?returnTo=%2Fposts%2Fmatch-report', <LoginPage />, null, refresh);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/posts/match-report'));
    expect(login).toHaveBeenCalledWith({ email: 'reader@example.test', password: 'secret123' });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ['/login?returnTo=%2F%2Fevil.com'],
    ['/login?returnTo=https%3A%2F%2Fevil.com'],
  ])('falls back to home for an unsafe returnTo', async (path) => {
    login.mockResolvedValue({});
    renderAuthPage(path, <LoginPage />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/'));
  });

  it('shows a generic wrong-credentials error and inline field errors', async () => {
    login.mockRejectedValueOnce({ status: 401 });
    renderAuthPage('/login', <LoginPage />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Email or password is incorrect.');

    login.mockRejectedValueOnce({ status: 422, fields: [{ field: 'email', message: 'Enter a valid email address.' }] });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    const email = screen.getByLabelText('Email');
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(email.getAttribute('aria-describedby')).toContain('login-email-error');
  });

  it('shows a rate-limit message for a 429 response', async () => {
    login.mockRejectedValue({ status: 429 });
    renderAuthPage('/login', <LoginPage />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Too many attempts. Try again later.');
  });

  it('validates a pasted name with digits and filters digits while typing', async () => {
    const { unmount } = renderAuthPage('/register', <RegisterPage />);
    const pastedName = screen.getByLabelText('Name');
    fireEvent.paste(pastedName, { clipboardData: { getData: () => '1212' } });
    fireEvent.change(pastedName, { target: { value: '1212' }, inputType: 'insertFromPaste' });
    fireEvent.blur(pastedName);

    expect(pastedName.value).toBe('1212');
    expect(await screen.findByText('Use letters, spaces, hyphens, apostrophes, or full stops only.')).toBeTruthy();

    unmount();
    renderAuthPage('/register', <RegisterPage />);
    const typedName = screen.getByLabelText('Name');
    fireEvent.change(typedName, { target: { value: 'Jane2 Reader' } });
    expect(typedName.value).toBe('Jane Reader');
  });

  it('shows an email format error after the field is blurred', async () => {
    renderAuthPage('/register', <RegisterPage />);
    const email = screen.getByLabelText('Email');
    fireEvent.change(email, { target: { value: '1212@gmail' } });
    fireEvent.blur(email);

    expect(await screen.findByText('Enter a full email like name@example.com.')).toBeTruthy();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-describedby')).toContain('register-email-error');
  });

  it('updates every password checklist item as its condition changes', () => {
    renderAuthPage('/register', <RegisterPage />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jane Reader' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'jane@example.com' } });
    const password = screen.getByLabelText('Password');
    const scenarios = [
      ['8 to 15 characters', 'Sun#42'],
      ['One uppercase letter', 'sun#rise42'],
      ['One lowercase letter', 'SUN#RISE42'],
      ['One number', 'Sun#risexx'],
      ['One special character', 'Sunrise42'],
      ['No spaces', 'Sun #rise42'],
      ['Not a common password', 'password'],
      ['Does not contain your name or email', 'Jane#Rise42'],
    ];

    for (const [label, invalidPassword] of scenarios) {
      fireEvent.change(password, { target: { value: invalidPassword } });
      expect(screen.getByText(label).parentElement.textContent).toContain('not met');
      fireEvent.change(password, { target: { value: 'Sun#rise42' } });
      expect(screen.getByText(label).parentElement.textContent).toContain('met');
    }
  });

  it('limits registration passwords to 15 characters', () => {
    renderAuthPage('/register', <RegisterPage />);
    const password = screen.getByLabelText('Password');
    fireEvent.change(password, { target: { value: 'Sun#rise42123456' } });

    expect(password.maxLength).toBe(15);
    expect(password.value).toHaveLength(15);
    expect(screen.getByText('15 / 15')).toBeTruthy();
  });

  it('does not call the registration API for invalid fields and focuses the first summary field', async () => {
    renderAuthPage('/register', <RegisterPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(register).not.toHaveBeenCalled();
    expect(await screen.findByRole('link', { name: 'Name: Name is required.' })).toBeTruthy();
    expect(await screen.findByText('Please fix the highlighted fields.')).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
  });

  it('submits a valid registration password', async () => {
    register.mockResolvedValueOnce({});
    renderAuthPage('/register', <RegisterPage />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jane Reader' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Sun#rise42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(register).toHaveBeenCalledWith({
      name: 'Jane Reader',
      email: 'jane@example.com',
      password: 'Sun#rise42',
    }));
  });

  it('maps Backend 400 field errors to the inline message and summary', async () => {
    register.mockRejectedValueOnce({
      status: 400,
      fields: [{ field: 'email', message: 'Email is already in use.' }],
    });
    renderAuthPage('/register', <RegisterPage />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jane Reader' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Sun#rise42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const email = screen.getByLabelText('Email');
    expect(await screen.findByRole('link', { name: 'Email: Email is already in use.' })).toBeTruthy();
    expect(await screen.findByText('Email is already in use.')).toBeTruthy();
    expect(email.getAttribute('aria-describedby')).toContain('register-email-error');
    await waitFor(() => expect(document.activeElement).toBe(email));
  });

  it('shows a duplicate-email 409 inline during registration', async () => {
    register.mockRejectedValue({ status: 409 });
    renderAuthPage('/register', <RegisterPage />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Reader Name' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Sun#rise42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    const email = screen.getByLabelText('Email');
    expect(await screen.findByText('An account with this email already exists.')).toBeTruthy();
    expect(email.getAttribute('aria-describedby')).toContain('register-email-error');
    expect(screen.queryByText(/Please check the following fields/)).toBeNull();
  });

  it('allows simple passwords during login without registration strength checks', async () => {
    login.mockResolvedValueOnce({});
    renderAuthPage('/login', <LoginPage />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'reader@example.test', password: 'x' }));
    expect(screen.queryByText(/Password must/)).toBeNull();
  });

  it('toggles password visibility with an announced pressed state', () => {
    renderAuthPage('/login', <LoginPage />);
    const password = screen.getByLabelText('Password');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(password.getAttribute('type')).toBe('password');
    fireEvent.click(toggle);
    expect(password.getAttribute('type')).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('redirects an already signed-in reader away from the login page', async () => {
    renderAuthPage('/login', <LoginPage />, { name: 'Reader', role: 'reader' });
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/'));
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });
});

describe('masthead account controls', () => {
  it('shows sign-in and registration links to an anonymous visitor', () => {
    renderMasthead();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Register' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
  });

  it('shows a reader name and sign-out without an Admin link', () => {
    renderMasthead({ name: 'Reader Isaac', role: 'reader' });
    expect(screen.getByText('Reader Isaac')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
  });

  it('shows the Admin link only to admins', () => {
    renderMasthead({ name: 'Editor Isaac', role: 'admin' });
    expect(screen.getByRole('link', { name: 'Admin' })).toBeTruthy();
  });

  it('signs out, refreshes auth state, announces success, and returns home', async () => {
    getCurrentUser.mockResolvedValueOnce({ name: 'Reader Isaac', role: 'reader' }).mockResolvedValueOnce(null);
    logout.mockResolvedValue({});
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/posts/story']}>
              <Masthead />
              <LocationText />
            </MemoryRouter>
            <ToastRegion />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeTruthy();
    expect(logout).toHaveBeenCalledOnce();
    expect(getCurrentUser).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('You have signed out.')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/'));
  });
});

describe('LikeButton', () => {
  it('sends a logged-out visitor to login with a return path', () => {
    renderLikeButton();
    fireEvent.click(screen.getByRole('button', { name: /Like/ }));
    expect(screen.getByTestId('location').textContent).toBe('/login?returnTo=%2Fposts%2Ftest-story');
    expect(likePost).not.toHaveBeenCalled();
  });

  it('optimistically updates while pending, then rolls back and announces failure', async () => {
    let rejectLike;
    likePost.mockImplementation(() => new Promise((resolve, reject) => { rejectLike = reject; }));
    const { container } = renderLikeButton({ user: { name: 'Reader', role: 'reader' } });
    const button = screen.getByRole('button', { name: /Like/ });

    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBe(true);
    expect(container.querySelector('.post-action-label').textContent).toBe('Liked 5');

    await act(async () => rejectLike({ status: 500 }));
    expect((await screen.findByRole('alert')).textContent).toContain("We couldn't update this like. Try again.");
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.getAttribute('aria-busy')).toBe('false');
    expect(button.disabled).toBe(false);
    expect(container.querySelector('.post-action-label').textContent).toBe('Like 4');
  });

  it('uses the server response after a successful optimistic request', async () => {
    likePost.mockResolvedValue({ liked: true, likeCount: 19 });
    const { container } = renderLikeButton({ user: { name: 'Reader', role: 'reader' } });
    fireEvent.click(screen.getByRole('button', { name: /Like/ }));
    await waitFor(() => expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('false'));
    expect(container.querySelector('.post-action-label').textContent).toBe('Liked 19');
  });
});
