import React, { forwardRef } from 'react';

/** Button variant types */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';

/** Button size types */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Button props */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Reusable Button component with multiple variants and sizes.
 *
 * @example
 * ```tsx
 * <Button variant="primary" size="md" onClick={handleClick}>
 *   Click me
 * </Button>
 *
 * <Button variant="outline" isLoading={true}>
 *   Loading...
 * </Button>
 *
 * <Button variant="danger" leftIcon={<TrashIcon />}>
 *   Delete
 * </Button>
 * ```
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    // Base classes
    const baseClasses = `
      inline-flex items-center justify-center font-medium rounded-lg
      transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed
    `;

    // Variant classes
    const variantClasses = {
      primary: `
        bg-primary-600 text-white
        hover:bg-primary-700
        focus:ring-primary-500
        active:bg-primary-800
      `,
      secondary: `
        bg-slate-100 text-slate-700
        hover:bg-slate-200
        focus:ring-slate-500
        active:bg-slate-300
      `,
      outline: `
        bg-transparent border border-slate-300 text-slate-700
        hover:bg-slate-50
        focus:ring-slate-500
        active:bg-slate-100
      `,
      ghost: `
        bg-transparent text-slate-700
        hover:bg-slate-100
        focus:ring-slate-500
        active:bg-slate-200
      `,
      danger: `
        bg-danger-600 text-white
        hover:bg-danger-700
        focus:ring-danger-500
        active:bg-danger-800
      `,
      success: `
        bg-success-600 text-white
        hover:bg-success-700
        focus:ring-success-500
        active:bg-success-800
      `,
    };

    // Size classes
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2.5',
    };

    // Full width class
    const widthClass = fullWidth ? 'w-full' : '';

    // Loading spinner
    const spinner = (
      <svg
        className="animate-spin h-4 w-4"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    );

    return (
      <button
        ref={ref}
        className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`.trim()}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            {spinner}
            {children}
          </>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
