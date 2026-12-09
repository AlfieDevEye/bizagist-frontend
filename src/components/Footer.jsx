import { Link } from 'react-router-dom';
import { getCategories } from '../api/categories';
import { socialLinks as configuredSocialLinks } from '../config/social';
import { useAsync } from '../hooks/useAsync';
import { NewsletterSignup } from './NewsletterSignup';

const SOCIAL_ICONS = {
  x: <path d="M18.9 1.2h3.7l-8.1 9.2L24 23.3h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9zm-1.3 19.8h2L6.4 3.3h-2.2z" />,
  facebook: <path d="M13.4 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5v3.1h2.7v8z" />,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.5" cy="6.8" r="1.2" /></>,
  youtube: <><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8Z" /><path d="m9.8 15.4 5.9-3.4-5.9-3.4z" fill="var(--bz-band)" /></>,
  whatsapp: <><path d="M20.5 3.5A11.8 11.8 0 0 0 2 17.7L.5 23.5l6-1.6a11.8 11.8 0 0 0 14-18.4ZM12 21a9 9 0 0 1-4.6-1.3l-.3-.2-3.4.9.9-3.3-.2-.3A9 9 0 1 1 12 21Z" /><path d="M16.9 13.9c-.3-.2-1.7-.9-2-.9s-.5-.2-.7.2-.8.9-1 1.1-.4.2-.7 0a8 8 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.4 0-.5.2-.7l.5-.6.2-.5c0-.2 0-.4-.1-.6s-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5H7c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.3 3.5 5.5 4.9.8.4 1.4.6 1.9.7.8.3 1.5.2 2 .1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.4Z" fill="var(--bz-band)" /></>,
  tiktok: <path d="M19.6 3.4a5.5 5.5 0 0 1-3.3-3v-.2H12v14.3a3.1 3.1 0 1 1-2.2-3l.2-3.6a6.8 6.8 0 1 0 5.7 6.7V7.3a9 9 0 0 0 5.2 1.7V5.4a5.5 5.5 0 0 1-1.3-.2Z" />,
};

export function Footer({ socialLinks = configuredSocialLinks }) {
  const categoriesRequest = useAsync(getCategories, []);
  const categories = Array.isArray(categoriesRequest.data) ? categoriesRequest.data : [];
  const groupOrder = { sport: 0, general: 1 };
  const sortedCategories = [...categories].sort((first, second) => {
    return (groupOrder[first.group] ?? 2) - (groupOrder[second.group] ?? 2);
  });
  const activeSocialLinks = socialLinks.filter(({ url }) => url);

  return (
    <footer className="site-footer">
      <div className="page-width footer-inner">
        <div className="footer-grid">
          <section className="footer-column footer-brand" aria-label="About Bizagist">
            <Link className="footer-wordmark" to="/">BIZAGIST<span>.</span></Link>
            <p>Sports first. Nigeria in every story.</p>
          </section>
          <section className="footer-column footer-sections" aria-labelledby="footer-sections-heading">
            <h2 id="footer-sections-heading">Sections</h2>
            {categoriesRequest.error ? (
              <p role="status">Sections are unavailable.</p>
            ) : (
              <nav aria-label="Footer sections">
                <ul>
                  {sortedCategories.map((category) => (
                    <li key={category.slug}>
                      <Link to={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </section>
          <NewsletterSignup />
          {activeSocialLinks.length > 0 && (
            <section className="footer-column footer-follow" aria-labelledby="footer-follow-heading">
              <h2 id="footer-follow-heading">Follow</h2>
              <nav className="footer-socials" aria-label="Bizagist social media">
                {activeSocialLinks.map(({ platform, url }) => (
                  <a
                    className="footer-social-link"
                    href={url}
                    key={platform}
                    aria-label={`Bizagist on ${platform === 'x' ? 'X' : platform[0].toUpperCase() + platform.slice(1)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{SOCIAL_ICONS[platform]}</svg>
                  </a>
                ))}
              </nav>
            </section>
          )}
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Bizagist</p>
          <a className="footer-top-link" href="#page-top">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
