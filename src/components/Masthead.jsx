import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getCategories } from '../api/categories';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function Masthead() {
  const { user, isAdmin, loading: authLoading, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [navError, setNavError] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const searchButtonRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchFormRef = useRef(null);

  useEffect(() => {
    let active = true;
    getCategories().then((items) => {
      if (active) setCategories(items);
    }).catch(() => {
      if (active) setNavError(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    setSearchOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!searchFormRef.current?.contains(event.target) && !searchButtonRef.current?.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('click', closeOnOutsideClick);
    return () => document.removeEventListener('click', closeOnOutsideClick);
  }, [searchOpen]);

  const sport = categories.filter((category) => category.group === 'sport');
  const general = categories.filter((category) => category.group === 'general');
  const dateLine = new Intl.DateTimeFormat('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const queryFromUrl = location.pathname === '/search' ? new URLSearchParams(location.search).get('q') || '' : '';

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      return;
    }
    setSearchQuery(queryFromUrl);
    setSearchOpen(true);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    setSearchOpen(false);
    searchButtonRef.current?.focus();
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      addToast('You have signed out.', 'polite');
      setMenuOpen(false);
      navigate('/', { replace: true });
    } catch {
      addToast("We couldn't sign you out. Please try again.", 'urgent');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="site-header" id="page-top">
      <div className="masthead-wrap page-width">
        <p className="date-line">{dateLine} <span>· Sports first</span></p>
        <Link className="wordmark" to="/" aria-label="Bizagist home">BIZAGIST<span aria-hidden="true">.</span></Link>
        <div className="masthead-tools">
          <div className="masthead-controls">
            <button
              ref={searchButtonRef}
              type="button"
              className="masthead-search-toggle"
              aria-label="Search"
              aria-expanded={searchOpen}
              aria-controls="masthead-search-form"
              onClick={toggleSearch}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </svg>
            </button>
            <ThemeToggle />
            <button
              type="button"
              className="menu-toggle"
              aria-controls="category-navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="menu-icon" aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
              <span>{menuOpen ? 'Close menu' : 'Menu'}</span>
            </button>
          </div>
          <form
            ref={searchFormRef}
            id="masthead-search-form"
            className="masthead-search-form masthead-search-panel"
            role="search"
            hidden={!searchOpen}
            onSubmit={submitSearch}
            onKeyDown={handleSearchKeyDown}
          >
            <label className="visually-hidden" htmlFor="masthead-search">Search stories</label>
            <input
              ref={searchInputRef}
              id="masthead-search"
              className="masthead-search-input"
              type="search"
              name="q"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            <button type="submit" className="masthead-search-button">Search</button>
          </form>
        </div>
      </div>
      <nav id="category-navigation" className={`category-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Story categories">
        <div className="page-width category-nav-inner">
          {sport.map((category) => <Link key={category.slug} to={`/categories/${category.slug}`} onClick={() => setMenuOpen(false)}>{category.name}</Link>)}
          {general.length > 0 && <span className="nav-divider" aria-hidden="true">|</span>}
          {general.map((category) => <Link key={category.slug} to={`/categories/${category.slug}`} onClick={() => setMenuOpen(false)}>{category.name}</Link>)}
          {!authLoading && (
            <div className="account-nav" role="group" aria-label="Account">
              {user ? (
                <>
                  <span className="account-name">{user.name}</span>
                  {isAdmin && <Link to="/admin/posts" onClick={() => setMenuOpen(false)}>Admin</Link>}
                  <button type="button" className="account-signout" disabled={signingOut} aria-busy={signingOut} onClick={handleSignOut}>
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}>Register</Link>
                </>
              )}
            </div>
          )}
          <div className="mobile-nav-search">
            <form className="masthead-search-form" action="/search" method="get" role="search">
              <label className="visually-hidden" htmlFor="mobile-masthead-search">Search stories</label>
              <input id="mobile-masthead-search" className="masthead-search-input" type="search" name="q" />
              <button type="submit" className="masthead-search-button">Search</button>
            </form>
            <Link className="mobile-search-link" to="/search" onClick={() => setMenuOpen(false)}>Search</Link>
          </div>
          {navError && <span className="nav-status" role="status">Sections are unavailable.</span>}
        </div>
      </nav>
    </header>
  );
}
