import { Outlet } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Masthead } from '../components/Masthead';
import { SkipLink } from '../components/SkipLink';
import { TrendingTicker } from '../components/TrendingTicker';

export function PublicLayout() {
  return (
    <>
      <SkipLink />
      <Masthead />
      <TrendingTicker />
      <main id="main-content" className="public-main page-width" tabIndex="-1">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
