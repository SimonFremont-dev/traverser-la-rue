/** Error message props */
export interface ErrorMessageProps {
  message: string;
  type?: 'error' | 'warning' | 'info';
  className?: string;
}

/**
 * Component for displaying error, warning, or info messages.
 *
 * @example
 * ```tsx
 * <ErrorMessage message="Something went wrong" type="error" />
 *
 * <ErrorMessage message="Please check your input" type="warning" />
 * ```
 */
export function ErrorMessage({ message, type = 'error', className = '' }: ErrorMessageProps) {
  if (!message) return null;

  const typeClasses = {
    error: 'bg-danger-50 text-danger-800 border-danger-200',
    warning: 'bg-warning-50 text-warning-800 border-warning-200',
    info: 'bg-blue-50 text-blue-800 border-blue-200',
  };

  return (
    <div
      className={`
        px-4 py-3 rounded-lg border text-sm
        ${typeClasses[type]}
        ${className}
      `.trim()}
      role="alert"
    >
      {message}
    </div>
  );
}

export default ErrorMessage;
