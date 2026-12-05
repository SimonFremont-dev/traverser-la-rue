import React, { forwardRef, useState } from 'react';

/** Select option */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Select props */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  fullWidth?: boolean;
}

/**
 * Reusable Select component with label, error handling, and options.
 *
 * @example
 * ```tsx
 * const options = [
 *   { value: 'react', label: 'React' },
 *   { value: 'vue', label: 'Vue' },
 *   { value: 'angular', label: 'Angular' },
 * ];
 *
 * <Select
 *   label="Framework"
 *   options={options}
 *   error={errors.framework}
 * />
 * ```
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { label, error, hint, options, fullWidth = true, className = '', disabled, id, ...props },
    ref
  ) => {
    const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;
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
          <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
            {label}
            {props.required && (
              <span className="text-danger-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          className={`
            block rounded-lg border bg-white px-3 py-2.5
            text-slate-900
            appearance-none bg-no-repeat bg-right-3
            bg-[url('data:image/svg+xml;base64,PHN2ZyBmaWxsPSJ3aGl0ZSIgaGVpZ2h0PSIyNCIgd2lkdGg9IjI0IiB2aWV3Qm94PSIwIDAgMjQgMjQiPjxwYXRoIGQ9Ik0xMC4yNTQ3IDguNjU0NzVMMTEuNTg5MiA5LjM0OXYxLjEwNzI1IDEuMTI1NDhMMTMuMjU0NyA4LjY1NDd6IiBmaWxsPSIjNjY2Ii8+PC9zdmc+')]
            ${borderClasses}
            transition-all duration-200
            ${className}
          `.trim()}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {hasError && (
          <p id={`${selectId}-error`} className="text-sm text-danger-600" role="alert">
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p id={`${selectId}-hint`} className="text-sm text-slate-500">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
