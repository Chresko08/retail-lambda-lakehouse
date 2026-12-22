import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, Scale, Sparkles, X } from 'lucide-react';
import { INTERVIEW_ADRS } from '../data/pipelineData';

interface InterviewModeDrawerProps {
  open: boolean;
  onClose: () => void;
}

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function InterviewModeDrawer({ open, onClose }: InterviewModeDrawerProps) {
  const [expandedId, setExpandedId] = useState<string>(INTERVIEW_ADRS[0].id);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
            className="apple-glass flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-[var(--border-glass)] bg-[var(--bg-surface-strong)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-glass)] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Interview Mode — Architecture Decisions (ADRs)
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Structured talking points &amp; trade-offs for system design walkthroughs
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="apple-btn-press rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close interview drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto p-6">
              {INTERVIEW_ADRS.map((adr) => {
                const isExpanded = expandedId === adr.id;
                return (
                  <div
                    key={adr.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)]"
                  >
                    <button
                      onClick={() => setExpandedId(isExpanded ? '' : adr.id)}
                      className="flex w-full items-start justify-between gap-3 p-4 text-left cursor-pointer"
                    >
                      <div>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-sky-400">
                          {adr.category}
                        </span>
                        <h4 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                          {adr.question}
                        </h4>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">{adr.tldr}</p>
                      </div>
                      <ChevronDown
                        className={`mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={SPRING}
                          className="overflow-hidden border-t border-[var(--border-glass)]"
                        >
                          <div className="space-y-3 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                            <div className="flex items-start gap-2">
                              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                              <div>
                                <strong className="text-[var(--text-primary)]">Deep Explanation: </strong>
                                {adr.deepAnswer}
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 p-3">
                              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                              <div>
                                <strong className="text-[var(--text-primary)]">Trade-off to mention: </strong>
                                {adr.tradeoff}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
