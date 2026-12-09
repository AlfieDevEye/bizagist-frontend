import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { SkipLink } from '../components/SkipLink';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AdminLayout() {
  const { logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      addToast('Signed out.', 'polite');
      navigate('/');
    } catch (error) {
      addToast(error.message || 'You could not be signed out. Try again.', 'urgent');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <SkipLink />
      <header className="admin-header page-width" id="page-top">
        <Link to="/admin/posts" className="admin-wordmark">Bizagist Admin</Link>
        <ThemeToggle />
        <Link className="admin-view-site" to="/">View site</Link>
      </header>
      <nav className="admin-nav page-width" aria-label="Admin sections">
        <NavLink to="/admin/posts" end>Posts</NavLink>
        <NavLink to="/admin/categories">Categories</NavLink>
        <NavLink to="/admin/posts/new" className="admin-new-story">New story</NavLink>
        <button type="button" className="admin-signout" onClick={handleSignOut} disabled={signingOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
      </nav>
      <main id="main-content" className="admin-main page-width" tabIndex="-1"><Outlet /></main>
      <Footer />
    </>
  );
}
