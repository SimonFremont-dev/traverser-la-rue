/** Card props */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'bordered' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

/**
 * Reusable Card component for displaying content in a contained layout.
 *
 * @example
 * ```tsx
 * <Card>
 *   <Card.Header>Title</Card.Header>
 *   <Card.Body>Content goes here</Card.Body>
 *   <Card.Footer>Footer content</Card.Footer>
 * </Card>
 * ```
 */
export function Card({
  children,
  variant = 'default',
  padding = 'md',
  className = '',
  ...props
}: CardProps) {
  const variantClasses = {
    default: 'bg-white shadow-card',
    bordered: 'bg-white border border-slate-200',
    elevated: 'bg-white shadow-lg',
  };

  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={`${variantClasses[variant]} ${paddingClasses[padding]} rounded-xl ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

/** Card Header component */
export function CardHeader({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`text-lg font-semibold text-slate-900 mb-4 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

/** Card Body component */
export function CardBody({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`text-slate-600 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

/** Card Footer component */
export function CardFooter({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-3 ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

// Assign display names for debugging
Card.displayName = 'Card';
CardHeader.displayName = 'Card.Header';
CardBody.displayName = 'Card.Body';
CardFooter.displayName = 'Card.Footer';

// Export compound components
Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

export default Card;
