import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Code2, DollarSign, Shield, Sparkles } from 'lucide-react';
import { ARCH_NODES, type PathFilter } from '../data/pipelineData';

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function LambdaExplorer() {
  const [filter, setFilter] = useState<PathFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(ARCH_NODES[1].id);

  const visibleNodes = ARCH_NODES.filter(
    (node) => filter === 'all' || node.path === filter || node.path === 'shared'
  );
  const selectedNode = visibleNodes.find((n) => n.id === selectedId) ?? visibleNodes[0];

  const pathTabs: { id: PathFilter; label: string; desc: string }[] = [
    { id: 'all', label: 'Full Lambda + Medallion', desc: 'Speed + Batch unified' },
    { id: 'speed', label: 'Speed Layer (Streaming)', desc: 'Pub/Sub → Dataflow → Bronze' },
    { id: 'batch', label: 'Batch Layer (Spark + dbt)', desc: 'Silver → PySpark RFM → Gold' },
  ];

  return (
    <section id="architecture" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-400">
              Interactive System Blueprint
            </span>
            <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              Dual-Path Lambda meets Medallion Governance
            </h2>
            <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
              Filter by execution path and click any component to inspect its exact production code, FinOps cost
              controls, and IAM security boundary.
            </p>
          </div>

          {/* Apple-style Segmented Control */}
          <div className="inline-flex flex-wrap rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-1.5">
            {pathTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFilter(tab.id);
                    const nextVisible = ARCH_NODES.filter(
                      (n) => tab.id === 'all' || n.path === tab.id || n.path === 'shared'
                    );
                    if (!nextVisible.some((n) => n.id === selectedId)) {
                      setSelectedId(nextVisible[0].id);
                    }
                  }}
                  className={`apple-btn-press relative rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lambda-path-pill"
                      transition={SPRING}
                      className="absolute inset-0 rounded-xl bg-[var(--bg-surface-strong)] shadow-sm border border-[var(--border-glass)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Node Selector Grid + Deep Inspector */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {visibleNodes.map((node) => {
              const isSelected = node.id === selectedNode.id;
              const badgeColor =
                node.path === 'speed'
                  ? 'text-amber-400 bg-amber-500/12 border-amber-500/30'
                  : node.path === 'batch'
                    ? 'text-sky-400 bg-sky-500/12 border-sky-500/30'
                    : 'text-emerald-400 bg-emerald-500/12 border-emerald-500/30';

              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  className={`apple-btn-press group flex w-full flex-col rounded-2xl border p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? 'apple-glass border-sky-400/60 ring-1 ring-sky-400/30'
                      : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] hover:border-sky-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badgeColor}`}>
                      {node.layer}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">{node.metricsBadge}</span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-[var(--text-primary)]">{node.title}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">{node.service}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING}
                className="apple-glass sticky top-24 rounded-3xl p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-400">
                      {selectedNode.layer} • {selectedNode.service}
                    </span>
                    <h3 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                      {selectedNode.title}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    {selectedNode.metricsBadge}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {selectedNode.summary}
                </p>

                {/* Production Code Snippet */}
                <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-slate-950 text-slate-100">
                  <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-mono text-slate-300">
                      <Code2 className="h-3.5 w-3.5 text-sky-400" />
                      {selectedNode.codeTitle}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Production Code
                    </span>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-sky-100">
                    <code>{selectedNode.codeSnippet}</code>
                  </pre>
                </div>

                {/* FinOps & IAM Cards */}
                <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                      <DollarSign className="h-4 w-4" />
                      <span>FinOps &amp; Cost Governance</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {selectedNode.finopsNote}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                      <Shield className="h-4 w-4" />
                      <span>IAM &amp; Data Contract</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {selectedNode.iamNote}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
