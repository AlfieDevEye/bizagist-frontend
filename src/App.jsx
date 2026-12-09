import { lazy, Suspense, useEffect } from 'react';
import { createBrowserRouter, Route, Routes, RouterProvider, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { ToastRegion } from './components/ToastRegion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedSkeleton, AdminEditorSkeleton, AdminTableSkeleton } from './components/Skeletons';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AdminRoute } from './routes/AdminRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { PostPage } from './pages/PostPage';
import { CategoryPage } from './pages/CategoryPage';
import { SearchPage } from './pages/SearchPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

const AdminPages = lazy(() => import('./pages/AdminPages'));
const AdminPostEditorPage = lazy(() => import('./pages/AdminPostEditorPage'));
const DevStatesPage = import.meta.env.DEV ? lazy(() => import('./pages/DevStatesPage')) : null;

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    let focused = false;
    const focusHeading = () => {
      const heading = document.querySelector('main h1');
      if (!heading) return;
      heading.focus();
      focused = true;
      observer.disconnect();
      window.clearTimeout(timer);
    };
    const observer = new MutationObserver(focusHeading);
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(() => observer.disconnect(), 5000);
    focusHeading();
    return () => {
      if (!focused) observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [location.key]);
  return null;
}

function AppRoutes({ isDevelopment = import.meta.env.DEV } = {}) {
  return (
    <>
      <RouteEffects />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/posts/:slug" element={<PostPage />} />
          <Route path="/categories/:slug" element={<CategoryPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          {isDevelopment && DevStatesPage && (
            <Route path="/__dev/states" element={<Suspense fallback={<FeedSkeleton />}><DevStatesPage /></Suspense>} />
          )}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/admin" element={<ProtectedRoute><AdminRoute><AdminLayout /></AdminRoute></ProtectedRoute>}>
          <Route path="posts" element={<Suspense fallback={<AdminTableSkeleton />}><AdminPages page="posts" /></Suspense>} />
          <Route path="posts/new" element={<Suspense fallback={<AdminEditorSkeleton />}><AdminPostEditorPage mode="create" /></Suspense>} />
          <Route path="posts/:id/edit" element={<Suspense fallback={<AdminEditorSkeleton />}><AdminPostEditorPage mode="edit" /></Suspense>} />
          <Route path="categories" element={<Suspense fallback={<AdminTableSkeleton />}><AdminPages page="categories" /></Suspense>} />
        </Route>
      </Routes>
    </>
  );
}

const appRouter = createBrowserRouter([{ path: '*', element: <AppRoutes /> }]);

export function AppRoutesForTests({ isDevelopment = import.meta.env.DEV } = {}) {
  return <AppRoutes isDevelopment={isDevelopment} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <>
              <ToastRegion />
              <RouterProvider router={appRouter} />
            </>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
