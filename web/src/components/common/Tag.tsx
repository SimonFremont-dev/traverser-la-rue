/** Tag color variants */
export type TagColor = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'gray';

/** Tag size types */
export type TagSize = 'sm' | 'md' | 'lg';

/** Tag props */
export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: TagColor;
  size?: TagSize;
  isRemovable?: boolean;
  onRemove?: () => void;
  isActive?: boolean;
}

/**
 * Tag component for displaying small, labeled items.
 * Supports different colors, sizes, and removable functionality.
 *
 * @example
 * ```tsx
 * <Tag color="primary">React</Tag>
 *
 * <Tag color="success" isRemovable onRemove={() => removeTag('React')}>
 *   React
 * </Tag>
 *
 * <Tag color="warning" size="lg">Important</Tag>
 * ```
 */
export function Tag({
  children,
  color = 'primary',
  size = 'md',
  isRemovable = false,
  onRemove,
  isActive = true,
  className = '',
  ...props
}: TagProps) {
  const colorClasses = {
    primary: 'bg-primary-100 text-primary-800',
    secondary: 'bg-slate-100 text-slate-800',
    success: 'bg-success-100 text-success-800',
    warning: 'bg-warning-100 text-warning-800',
    danger: 'bg-danger-100 text-danger-800',
    info: 'bg-blue-100 text-blue-800',
    gray: 'bg-gray-100 text-gray-800',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base',
  };

  const handleRemove = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onRemove?.();
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 font-medium rounded-full
        ${colorClasses[color]}
        ${sizeClasses[size]}
        ${!isActive ? 'opacity-50' : ''}
        ${className}
      `.trim()}
      {...props}
    >
      {children}
      {isRemovable && onRemove && (
        <button
          type="button"
          onClick={handleRemove}
          className="
            flex-shrink-0 w-4 h-4 rounded-full
            hover:bg-black/10 transition-colors
            flex items-center justify-center
            text-current opacity-60 hover:opacity-100
          "
          aria-label="Remove tag"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </span>
  );
}

export default Tag;
