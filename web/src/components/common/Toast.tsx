import { useEffect, useCallback, useState } from 'react';

/** Toast types */
export type ToastType = 'success' | 'error' | 'info' | 'warning';

/** Toast position */
export type ToastPosition =
  'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

/** Toast props */
export interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  position?: ToastPosition;
  onDismiss?: () => void;
  showCloseButton?: boolean;
  id: string;
}

/** Toast container props */
export interface ToastContainerProps {
  position?: ToastPosition;
}

/**
 * Toast notification component.
 *
 * @example
 * ```tsx
 * <Toast
 *   message="Operation successful!"
 *   type="success"
 *   duration={5000}
 *   onDismiss={() => console.log('dismissed')}
 * />
 * ```
 */
export function Toast({
  message,
  type = 'info',
  duration = 5000,
  position = 'top-right',
  onDismiss,
  showCloseButton = true,
}: ToastProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);

    const timer = setTimeout(() => {
      onDismiss?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const handleDismiss = useCallback(() => {
    setIsMounted(false);
    setTimeout(() => onDismiss?.(), 300); // Allow exit animation
  }, [onDismiss]);

  const typeClasses = {
    success: 'bg-success-500 text-white',
    error: 'bg-danger-500 text-white',
    info: 'bg-primary-500 text-white',
    warning: 'bg-warning-500 text-black',
  };

  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  };

  if (!isMounted) return null;

  return (
    <div
      className={`
        fixed z-50 w-80 p-4 rounded-lg shadow-xl
        ${typeClasses[type]}
        ${positionClasses[position]}
        animate-slide-in-right
        flex items-center gap-3
      `}
      role="alert"
      aria-live="polite"
    >
      <span className="flex-1">{message}</span>
      {showCloseButton && (
        <button
          type="button"
          onClick={handleDismiss}
          className="
            p-1 rounded hover:bg-black/10 transition-colors
            text-white/70 hover:text-white
          "
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

/** Toast container for managing multiple toasts */
export function ToastContainer({ position = 'top-right' }: ToastContainerProps) {
  return <div id="toast-container" className={`fixed z-50 ${positionClasses[position]}`} />;
}

// Helper to show toasts
const positionClasses = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export default Toast;
