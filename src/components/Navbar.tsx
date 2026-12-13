import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Sparkles, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isDemoMode } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (isAuthenticated || isDemoMode) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark + wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20">
            <Sparkles className="w-4 h-4" />
          </span>
          <span>SkillSight AI</span>
        </Link>

        {/* Zone 2: 4-5 concise single-line text links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${isActive('/') ? 'text-slate-900 underline underline-offset-4 decoration-indigo-600' : ''}`}
          >
            Home
          </Link>
          <Link
            to="/how-it-works"
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${isActive('/how-it-works') ? 'text-slate-900 underline underline-offset-4 decoration-indigo-600' : ''}`}
          >
            How It Works
          </Link>
          <a
            href="/#features"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors"
          >
            Features
          </a>
          <a
            href="/#impact"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors"
          >
            About
          </a>
          <Link
            to="/login"
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${isActive('/login') ? 'text-slate-900 underline underline-offset-4 decoration-indigo-600' : ''}`}
          >
            {isAuthenticated ? 'Account' : 'Login'}
          </Link>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handlePrimaryAction}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            {isAuthenticated || isDemoMode ? 'Open Dashboard' : 'Get Started'}
          </button>

          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Home
          </Link>
          <Link
            to="/how-it-works"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            How It Works
          </Link>
          <a href="/#features" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Features
          </a>
          <a href="/#impact" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            About
          </a>
          <Link to="/login" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-700">
            Login
          </Link>
          <button
            onClick={handlePrimaryAction}
            className="w-full py-2.5 px-4 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700"
          >
            {isAuthenticated || isDemoMode ? 'Open Dashboard' : 'Get Started'}
          </button>
        </div>
      )}
    </header>
  );
}
