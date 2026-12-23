import { useState } from 'react';
import { Eye, Github, Layers, Menu, Moon, Sun, X } from 'lucide-react';
import { REPO_URL } from '../data/pipelineData';

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenProof: () => void;
}

const NAV_LINKS = [
  { href: '#architecture', label: 'Data Flow' },
  { href: '#simulator', label: 'Chaos Simulator' },
  { href: '#analytics', label: 'RFM & Funnel' },
  { href: '#decisions', label: 'Design Decisions' },
  { href: '#proof', label: 'Live Proof' },
];

export function Navbar({ isDark, onToggleTheme, onOpenProof }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="apple-glass-nav sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 text-left">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500 dark:text-sky-400 border border-sky-500/30">
            <Layers className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Retail Lambda Lakehouse
            </span>
            <span className="hidden sm:block text-[11px] text-[var(--text-muted)]">
              GCP Streaming + Batch Medallion
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-6 text-[13px] font-medium text-[var(--text-secondary)] md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition hover:text-[var(--text-primary)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenProof}
            className="apple-btn-press hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-500/50 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Proof Gallery</span>
          </button>

          <button
            onClick={onToggleTheme}
            className="apple-btn-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="apple-btn-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Open GitHub repository"
            title="View Source on GitHub"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="apple-btn-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] text-[var(--text-primary)] md:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-[var(--border-glass)] bg-[var(--bg-surface-strong)] px-5 py-3 md:hidden">
          <div className="flex flex-col gap-1.5 text-sm font-medium text-[var(--text-primary)]">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-[var(--bg-subtle)]"
              >
                {link.label}
              </a>
            ))}
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenProof();
              }}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-emerald-500 dark:text-emerald-400 hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>Open Proof Gallery</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
