import { NEWSLETTER_ENABLED } from '../config/newsletter';

function submitSignup(event) {
  event.preventDefault();
  // TODO: Connect the newsletter API when signup is enabled.
}

export function NewsletterSignup() {
  return (
    <section className="footer-column footer-newsletter" aria-labelledby="newsletter-heading">
      <h2 id="newsletter-heading">The Bizagist briefing</h2>
      <p>Sports news, straight to your inbox.</p>
      {!NEWSLETTER_ENABLED && <p className="newsletter-status">Coming soon</p>}
      <form onSubmit={NEWSLETTER_ENABLED ? submitSignup : undefined}>
        <label htmlFor="newsletter-email">Email address</label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={!NEWSLETTER_ENABLED}
        />
        <button type="submit" className="newsletter-submit" disabled={!NEWSLETTER_ENABLED}>
          Subscribe
        </button>
      </form>
    </section>
  );
}
