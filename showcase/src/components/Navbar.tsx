import { BookOpen, Eye, Github, Layers, Moon, Sun } from 'lucide-react';
import { REPO_URL } from '../data/pipelineData';

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenProof: () => void;
  onOpenInterview: () => void;
}

export function Navbar({ isDark, onToggleTheme, onOpenProof, onOpenInterview }: NavbarProps) {
  return (
    <header className="apple-glass-nav sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 text-left">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-400/30">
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
          <a href="#architecture" className="transition hover:text-[var(--text-primary)]">
            Architecture
          </a>
          <a href="#simulator" className="transition hover:text-[var(--text-primary)]">
            Chaos Simulator
          </a>
          <a href="#analytics" className="transition hover:text-[var(--text-primary)]">
            RFM &amp; Funnel
          </a>
          <a href="#proof" className="transition hover:text-[var(--text-primary)]">
            Live Proof
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenInterview}
            className="apple-btn-press inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/12 px-3.5 py-1.5 text-xs font-semibold text-sky-400 hover:bg-sky-500/20 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Interview Mode</span>
            <span className="sm:hidden">Q&amp;A</span>
          </button>

          <button
            onClick={onOpenProof}
            className="apple-btn-press hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-400/50 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-emerald-400" />
            <span>Proof Gallery</span>
          </button>

          <button
            onClick={onToggleTheme}
            className="apple-btn-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to Light Glass' : 'Switch to Pro Dark Glass'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="apple-btn-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Open GitHub repository"
            title="View Source on GitHub"
          >
            <Github className="h-4 w-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
