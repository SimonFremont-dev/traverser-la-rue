import { Routes, Route } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { healthApi } from './services/api';
import { useToasts, showErrorToast, useLoading } from './stores/useAppStore';

// Temporary placeholder components for each step
function LoadingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
        <p className="text-slate-600">Loading CV Builder...</p>
      </div>
    </div>
  );
}

function ErrorPage({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-danger-600 mb-4">Error</h1>
        <p className="text-slate-600">{message}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Reload
        </button>
      </div>
    </div>
  );
}

function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-primary-600">CV Builder</h1>
              <span className="ml-2 text-sm text-slate-500">Job Offer Processor</span>
            </div>
            <div className="flex items-center space-x-4">
              <a
                href="https://github.com/SimonFremont-dev/traverser-la-rue"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-slate-600"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-sm text-slate-500 text-center">
            CV Builder &copy; 2026 - Built with React & Go
          </p>
        </div>
      </footer>
    </div>
  );
}

function Step1_LoadJobOffer() {
  return (
    <MainLayout>
      <div className="card">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Step 1: Load Job Offer</h2>
        <p className="text-slate-600 mb-6">
          Provide a job offer from a URL, upload a text file, or paste the job description directly.
        </p>
        <div className="space-y-6">
          <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center">
            <p className="text-slate-500">Job offer input will be implemented here.</p>
            <p className="text-sm text-slate-400 mt-2">
              (URL input, file upload, and text area)
            </p>
          </div>
          <button
            onClick={() => alert('Navigate to Step 2')}
            className="btn btn-primary"
          >
            Continue to Step 2
          </button>
        </div>
      </div>
    </MainLayout>
  );
}

function Step2_Keywords() {
  return (
    <MainLayout>
      <div className="card">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Step 2: Extracted Keywords</h2>
        <p className="text-slate-600 mb-6">
          These are the technical keywords extracted from the job offer.
        </p>
        <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center">
          <p className="text-slate-500">Keywords will be displayed here.</p>
        </div>
        <div className="flex justify-between mt-6">
          <button onClick={() => alert('Go back to Step 1')} className="btn btn-secondary">
            Back
          </button>
          <button onClick={() => alert('Navigate to Step 3')} className="btn btn-primary">
            Continue to Step 3
          </button>
        </div>
      </div>
    </MainLayout>
  );
}

function Step3_SkillMatching() {
  return (
    <MainLayout>
      <div className="card">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Step 3: Skill Matching</h2>
        <p className="text-slate-600 mb-6">
          Match extracted keywords against your profile skills and the database.
        </p>
        <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center">
          <p className="text-slate-500">Skill matching interface will be implemented here.</p>
        </div>
        <div className="flex justify-between mt-6">
          <button onClick={() => alert('Go back to Step 2')} className="btn btn-secondary">
            Back
          </button>
          <button onClick={() => alert('Navigate to Step 4')} className="btn btn-primary">
            Continue to Step 4
          </button>
        </div>
      </div>
    </MainLayout>
  );
}

function Step4_Resume() {
  return (
    <MainLayout>
      <div className="card">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Step 4: Resume Generation</h2>
        <p className="text-slate-600 mb-6">
          Your customized resume based on the job offer.
        </p>
        <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center">
          <p className="text-slate-500">Generated resume will be displayed here.</p>
        </div>
        <div className="flex justify-between mt-6">
          <button onClick={() => alert('Go back to Step 3')} className="btn btn-secondary">
            Back
          </button>
          <div className="flex space-x-2">
            <button onClick={() => alert('Download resume')} className="btn btn-success">
              Download
            </button>
            <button onClick={() => alert('Copy to clipboard')} className="btn btn-outline">
              Copy
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

// Toast notification component
function ToastContainer() {
  const { toasts, removeToast } = useToasts();

  if (toasts.toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.toasts.map((toast) => (
        <div
          key={toast.id}
          className={`p-4 rounded-lg shadow-lg animate-slide-in ${
            toast.type === 'success'
              ? 'bg-success-500 text-white'
              : toast.type === 'error'
                ? 'bg-danger-500 text-white'
                : toast.type === 'warning'
                  ? 'bg-warning-500 text-white'
                  : 'bg-primary-500 text-white'
          }`}
          onClick={() => removeToast(toast.id)}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}

// Main App component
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
        setErrorMessage(error instanceof Error ? error.message : 'Failed to connect to backend');
        setIsLoading(false);
        showErrorToast(error instanceof Error ? error.message : 'Failed to connect to backend');
      } finally {
        setLoading(false);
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
        <Route path="/" element={<Step1_LoadJobOffer />} />
        <Route path="/keywords" element={<Step2_Keywords />} />
        <Route path="/skills" element={<Step3_SkillMatching />} />
        <Route path="/resume" element={<Step4_Resume />} />
      </Routes>
    </>
  );
}

export default App;
