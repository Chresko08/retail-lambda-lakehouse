import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Scale, Sparkles } from 'lucide-react';
import { DESIGN_DECISIONS } from '../data/pipelineData';

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.32 };

export function DesignDecisionsSection() {
  const [expandedId, setExpandedId] = useState<string>(DESIGN_DECISIONS[0].id);

  return (
    <section id="decisions" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Architecture Decision Records
          </span>
          <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            Key Engineering Design Decisions &amp; Trade-Offs
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
            Documented rationale behind the streaming SLA, two-stage deduplication strategy, and cloud FinOps
            architecture.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {DESIGN_DECISIONS.map((adr) => {
            const isExpanded = expandedId === adr.id;
            return (
              <div
                key={adr.id}
                className="apple-glass overflow-hidden rounded-2xl transition hover:border-sky-500/40"
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? '' : adr.id)}
                  className="flex w-full items-start justify-between gap-3 p-5 text-left cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      <span>{adr.code}</span>
                      <span>•</span>
                      <span>{adr.category}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[var(--text-primary)]">{adr.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{adr.decision}</p>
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
                      <div className="space-y-3 p-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <div className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <div>
                            <strong className="text-[var(--text-primary)]">Engineering Rationale: </strong>
                            {adr.rationale}
                          </div>
                        </div>
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
                          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <div>
                            <strong className="text-[var(--text-primary)]">Trade-off &amp; Mitigation: </strong>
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
      </div>
    </section>
  );
}
