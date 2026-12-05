/** Header props */
export interface HeaderProps {
  className?: string;
}

/**
 * Application header component with branding and navigation.
 *
 * @example
 * ```tsx
 * <Header />
 * ```
 */
export function Header({ className = '' }: HeaderProps) {
  return (
    <header className={`bg-white border-b border-slate-200 sticky top-0 z-40 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-primary-600 rounded-lg">
              <span className="text-white font-bold text-xl">CV</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">CV Builder</h1>
              <p className="text-sm text-slate-500">Job Offer Processor & Resume Generator</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            <a
              href="/"
              className="text-slate-600 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              Home
            </a>
            <a
              href="#features"
              className="text-slate-600 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              Features
            </a>
            <a
              href="#about"
              className="text-slate-600 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              About
            </a>
          </nav>

          {/* User Actions */}
          <div className="flex items-center gap-4">
            <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <svg
                className="w-5 h-5 text-slate-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
