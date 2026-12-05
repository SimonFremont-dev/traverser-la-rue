import Header from './Header';
import Navigation from './Navigation';
import Footer from './Footer';

/** Layout props */
export interface LayoutProps {
  children: React.ReactNode;
  className?: string;
  showHeader?: boolean;
  showNavigation?: boolean;
  showFooter?: boolean;
}

/**
 * Main application layout component.
 * Wraps content with header, navigation, and footer.
 *
 * @example
 * ```tsx
 * <Layout>
 *   <PageContent />
 * </Layout>
 * ```
 */
export function Layout({
  children,
  className = '',
  showHeader = true,
  showNavigation = true,
  showFooter = true,
}: LayoutProps) {
  return (
    <div className={`min-h-screen flex flex-col ${className}`}>
      {showHeader && <Header />}
      {showNavigation && <Navigation />}

      {/* Main content */}
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">{children}</div>
      </main>

      {showFooter && <Footer />}
    </div>
  );
}

export default Layout;
