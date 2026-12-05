import React, { forwardRef, useState } from 'react';

/** Textarea props */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  rows?: number;
  fullWidth?: boolean;
}

/**
 * Reusable Textarea component with label, error handling, and auto-resizing.
 *
 * @example
 * ```tsx
 * <Textarea
 *   label="Description"
 *   placeholder="Enter a description..."
 *   rows={4}
 *   error={errors.description}
 * />
 * ```
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, hint, rows = 3, fullWidth = true, className = '', disabled, id, ...props },
    ref
  ) => {
    const textareaId = id || `textarea-${Math.random().toString(36).substr(2, 9)}`;
    const [isFocused, setIsFocused] = useState(false);

    const hasError = Boolean(error);

    const borderClasses = disabled
      ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
      : hasError
        ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500'
        : isFocused
          ? 'border-primary-500 ring-2 ring-primary-500/20'
          : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500';

    const widthClass = fullWidth ? 'w-full' : '';

    return (
      <div className={`flex flex-col gap-1.5 ${widthClass}`}>
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-slate-700">
            {label}
            {props.required && (
              <span className="text-danger-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          disabled={disabled}
          className={`
            block rounded-lg border bg-white px-3 py-2.5
            text-slate-900 placeholder:text-slate-400
            resize-y
            ${borderClasses}
            transition-all duration-200
            ${className}
          `.trim()}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          aria-invalid={hasError}
          aria-describedby={
            hasError ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined
          }
          {...props}
        />
        {hasError && (
          <p id={`${textareaId}-error`} className="text-sm text-danger-600" role="alert">
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p id={`${textareaId}-hint`} className="text-sm text-slate-500">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
