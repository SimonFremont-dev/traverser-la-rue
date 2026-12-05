import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume } from './pages';
import { healthApi } from './services/api';
import { useToasts, showErrorToast, useLoading } from './stores/useAppStore';

/**
 * Loading page component
 */
function LoadingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
        <p className="text-slate-600">Loading CV Builder...</p>
      </div>
    </div>
  );
}

/**
 * Error page component
 */
function ErrorPage({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-danger-600 mb-4">Connection Error</h1>
        <p className="text-slate-600 mb-6">{message}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Reload
        </button>
      </div>
    </div>
  );
}

/**
 * Toast notification container component
 * Displays all active toast notifications
 */
function ToastContainer() {
  const { toasts, removeToast } = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`p-4 rounded-lg shadow-lg animate-slide-in-right ${
            toast.type === 'success'
              ? 'bg-success-500 text-white'
              : toast.type === 'error'
                ? 'bg-danger-500 text-white'
                : toast.type === 'warning'
                  ? 'bg-warning-500 text-black'
                  : 'bg-primary-500 text-white'
          }`}
          onClick={() => removeToast(toast.id)}
        >
          <div className="flex items-center justify-between gap-3">
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeToast(toast.id);
              }}
              className="p-1 rounded hover:bg-black/10 transition-colors"
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Main App component
 * Configures routing and error handling for the application
 */
function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const setLoading = useLoading().setLoading;

  useEffect(() => {
    const checkHealth = async () => {
      try {
        setLoading(true, 'Checking backend connection...');
        const health = await healthApi.check();
        if (health.status !== 'healthy') {
          throw new Error('Backend is not healthy');
        }
        setIsLoading(false);
      } catch (error) {
        setHasError(true);
        const message = error instanceof Error ? error.message : 'Failed to connect to backend';
        setErrorMessage(message);
        setIsLoading(false);
        showErrorToast(message);
      }
    };

    checkHealth();
  }, [setLoading]);

  if (isLoading) {
    return <LoadingPage />;
  }

  if (hasError) {
    return <ErrorPage message={errorMessage} />;
  }

  return (
    <>
      <ToastContainer />
      <Routes>
        {/* Root redirect to step 1 */}
        <Route path="/" element={<Navigate to="/step1" replace />} />

        {/* Step routes - Pages already include Layout */}
        <Route path="/step1" element={<Step1_LoadJobOffer />} />
        <Route path="/step2" element={<Step2_Keywords />} />
        <Route path="/step3" element={<Step3_SkillMatching />} />
        <Route path="/step4" element={<Step4_Resume />} />

        {/* Legacy routes (for backwards compatibility) */}
        <Route path="/keywords" element={<Navigate to="/step2" replace />} />
        <Route path="/skills" element={<Navigate to="/step3" replace />} />
        <Route path="/resume" element={<Navigate to="/step4" replace />} />

        {/* 404 fallback */}
        <Route
          path="*"
          element={
            <Layout>
              <div className="max-w-4xl mx-auto py-12 text-center">
                <h1 className="text-4xl font-bold text-slate-900 mb-4">404</h1>
                <p className="text-xl text-slate-600 mb-6">Page Not Found</p>
              </div>
            </Layout>
          }
        />
      </Routes>
    </>
  );
}

export default App;
