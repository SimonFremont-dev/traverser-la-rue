/** Loader size types */
export type LoaderSize = 'sm' | 'md' | 'lg' | 'xl';

/** Loader props */
export interface LoaderProps {
  size?: LoaderSize;
  message?: string;
  className?: string;
}

/**
 * Loading spinner component with optional message.
 *
 * @example
 * ```tsx
 * <Loader size="lg" message="Loading data..." />
 *
 * <Loader size="sm" />
 * ```
 */
export function Loader({ size = 'md', message, className = '' }: LoaderProps) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-4',
    lg: 'h-12 w-12 border-4',
    xl: 'h-16 w-16 border-6',
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-4 ${className}`}>
      <div
        className={`animate-spin rounded-full border-primary-200 border-t-primary-600 ${sizeClasses[size]}`}
        role="status"
        aria-label="Loading"
      >
        <span className="sr-only">Loading...</span>
      </div>
      {message && <p className="text-sm text-slate-500">{message}</p>}
    </div>
  );
}

/** Full page loader */
export function FullPageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">
      <Loader size="xl" message={message} />
    </div>
  );
}

export default Loader;
