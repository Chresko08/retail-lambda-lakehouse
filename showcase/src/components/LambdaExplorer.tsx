import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Code2, DollarSign, Shield, Sparkles, Workflow } from 'lucide-react';
import { ARCH_NODES, type PathFilter } from '../data/pipelineData';

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function LambdaExplorer() {
  const [filter, setFilter] = useState<PathFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('dataflow');

  const selectedNode = ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[1];

  const isHighlighted = (nodeId: string) => {
    if (filter === 'all') return true;
    const node = ARCH_NODES.find((n) => n.id === nodeId);
    return node ? node.path === filter || node.path === 'shared' : true;
  };

  const nodeCardClass = (nodeId: string, accentBorder: string) => {
    const active = selectedId === nodeId;
    const dimmed = !isHighlighted(nodeId);
    return `apple-btn-press relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer ${
      active
        ? `${accentBorder} bg-[var(--bg-surface-strong)] shadow-lg ring-2 ring-sky-500/35`
        : 'border-[var(--border-glass)] bg-[var(--bg-surface-strong)]/80 hover:border-sky-500/45'
    } ${dimmed ? 'opacity-35' : 'opacity-100'}`;
  };

  const pathTabs: { id: PathFilter; label: string }[] = [
    { id: 'all', label: 'Full Lambda + Medallion' },
    { id: 'speed', label: 'Speed Layer (Streaming)' },
    { id: 'batch', label: 'Batch Layer (Spark + dbt)' },
  ];

  return (
    <section id="architecture" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              Interactive Data Flow Diagram
            </span>
            <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              End-to-End Lambda &amp; Medallion Architecture
            </h2>
            <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
              Click any node in the live topology below to inspect its production code, BigQuery physical tuning,
              FinOps cost controls, and IAM security boundary.
            </p>
          </div>

          {/* High-Contrast Apple Segmented Control */}
          <div className="inline-flex flex-wrap rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-1.5">
            {pathTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`apple-btn-press relative rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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

        {/* Visual Interactive Data Flow Flowchart */}
        <div className="apple-glass mt-9 rounded-3xl p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-glass)] pb-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Speed Layer (Streaming)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Batch Layer (dbt + PySpark)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Gold IAM Boundary
              </span>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Click any node to inspect code ↓
            </span>
          </div>

          {/* 5-Stage Horizontal Pipeline Diagram with SVG Directional Connectors */}
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[920px] grid grid-cols-11 items-center gap-2">
              {/* Stage 1: Pub/Sub */}
              <div className="col-span-2">
                <button
                  onClick={() => setSelectedId('pubsub')}
                  className={nodeCardClass('pubsub', 'border-amber-500')}
                  style={{ width: '100%' }}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    1. Ingestion
                  </span>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">Cloud Pub/Sub</span>
                  <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">ecommerce-clickstream</span>
                  <span className="mt-2 inline-block rounded-md bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    250 chaos batch
                  </span>
                </button>
              </div>

              {/* Arrow 1 -> 2 */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="mb-1 font-mono text-[9px] text-[var(--text-muted)]">Pull Sub</span>
                <svg className="h-5 w-full text-amber-500" viewBox="0 0 64 20" fill="none">
                  <line x1="2" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="2" className="flow-edge" />
                  <polygon points="54,5 62,10 54,15" fill="currentColor" />
                </svg>
              </div>

              {/* Stage 2: Cloud Dataflow */}
              <div className="col-span-2">
                <button
                  onClick={() => setSelectedId('dataflow')}
                  className={nodeCardClass('dataflow', 'border-amber-500')}
                  style={{ width: '100%' }}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    2. Speed Layer
                  </span>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">Cloud Dataflow</span>
                  <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">Apache Beam 2.76</span>
                  <span className="mt-2 inline-block rounded-md bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    16m lateness + DLQ
                  </span>
                </button>
              </div>

              {/* Arrow 2 -> 3 */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="mb-1 font-mono text-[9px] text-[var(--text-muted)]">Write API</span>
                <svg className="h-12 w-full text-amber-500" viewBox="0 0 64 48" fill="none">
                  <path d="M2 24 H24 L54 10" stroke="currentColor" strokeWidth="1.8" className="flow-edge" />
                  <path d="M2 24 H54" stroke="currentColor" strokeWidth="1.8" className="flow-edge" />
                  <path d="M2 24 H24 L54 38" stroke="#f43f5e" strokeWidth="1.8" className="flow-edge" />
                  <polygon points="54,6 62,10 54,14" fill="currentColor" />
                  <polygon points="54,20 62,24 54,28" fill="currentColor" />
                  <polygon points="54,34 62,38 54,42" fill="#f43f5e" />
                </svg>
              </div>

              {/* Stage 3: Bronze + DLQ + Windows */}
              <div className="col-span-2">
                <button
                  onClick={() => setSelectedId('bronze')}
                  className={nodeCardClass('bronze', 'border-emerald-500')}
                  style={{ width: '100%' }}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    3. Bronze Layer
                  </span>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">BQ Bronze &amp; DLQ</span>
                  <div className="mt-2 space-y-1 font-mono text-[10px]">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>bronze_clickstream</span>
                      <span className="font-bold text-[var(--text-primary)]">4,571</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>realtime_counts</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">682</span>
                    </div>
                    <div className="flex justify-between text-rose-600 dark:text-rose-400">
                      <span>deadletter_dlq</span>
                      <span className="font-bold">13</span>
                    </div>
                  </div>
                </button>
              </div>

              {/* Arrow 3 -> 4 */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="mb-1 font-mono text-[9px] text-[var(--text-muted)]">QUALIFY</span>
                <svg className="h-5 w-full text-sky-500" viewBox="0 0 64 20" fill="none">
                  <line x1="2" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="2" className="flow-edge" />
                  <polygon points="54,5 62,10 54,15" fill="currentColor" />
                </svg>
              </div>

              {/* Stage 4: dbt Silver */}
              <div className="col-span-2">
                <button
                  onClick={() => setSelectedId('silver')}
                  className={nodeCardClass('silver', 'border-sky-500')}
                  style={{ width: '100%' }}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    4. Silver Layer
                  </span>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">dbt Core Silver</span>
                  <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">slv_clickstream</span>
                  <span className="mt-2 inline-block rounded-md bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    4,554 unique (-17)
                  </span>
                </button>
              </div>
            </div>

            {/* Downward Connector + Second Row: Parallel Batch Compute -> Gold Marts + Airflow Orchestration */}
            <div className="min-w-[920px] mt-4 grid grid-cols-11 items-center gap-2">
              {/* Airflow Orchestration Control Plane spanning left */}
              <div className="col-span-4">
                <button
                  onClick={() => setSelectedId('airflow')}
                  className={nodeCardClass('airflow', 'border-sky-500')}
                  style={{ width: '100%' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      <Workflow className="h-3.5 w-3.5" /> Orchestration Control Plane
                    </span>
                    <span className="rounded-md bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                      all_done FinOps
                    </span>
                  </div>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                    Apache Airflow 3 DAG
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    dbt_silver &gt;&gt; [dataproc_rfm, dbt_gold] &gt;&gt; test_gold
                  </span>
                </button>
              </div>

              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="mb-1 font-mono text-[9px] text-[var(--text-muted)]">Triggers</span>
                <svg className="h-5 w-full text-sky-500" viewBox="0 0 64 20" fill="none">
                  <line x1="2" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 4" />
                  <polygon points="54,5 62,10 54,15" fill="currentColor" />
                </svg>
              </div>

              {/* Ephemeral Dataproc PySpark */}
              <div className="col-span-2">
                <button
                  onClick={() => setSelectedId('dataproc')}
                  className={nodeCardClass('dataproc', 'border-sky-500')}
                  style={{ width: '100%' }}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    5A. Ephemeral Spark
                  </span>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">Dataproc PySpark</span>
                  <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">RFM ntile(5) Engine</span>
                  <span className="mt-2 inline-block rounded-md bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    Auto-deleted VM
                  </span>
                </button>
              </div>

              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="mb-1 font-mono text-[9px] text-[var(--text-muted)]">Gold Load</span>
                <svg className="h-5 w-full text-emerald-500" viewBox="0 0 64 20" fill="none">
                  <line x1="2" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="2" className="flow-edge" />
                  <polygon points="54,5 62,10 54,15" fill="currentColor" />
                </svg>
              </div>

              {/* Gold Business Marts (IAM Isolated) */}
              <div className="col-span-3">
                <button
                  onClick={() => setSelectedId('gold')}
                  className={nodeCardClass('gold', 'border-emerald-500')}
                  style={{ width: '100%' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      6. Gold Layer (BI IAM)
                    </span>
                    <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      15/15 Tests
                    </span>
                  </div>
                  <span className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                    BigQuery ecommerce_gold
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
                    <span>gld_customer_rfm (215)</span>
                    <span>•</span>
                    <span>gld_daily_product_metrics (2,389)</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Node Detailed Code & Governance Inspector */}
        <div className="mt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedNode.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING}
              className="apple-glass rounded-3xl p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
                        {selectedNode.layer} • {selectedNode.service}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                      {selectedNode.title}
                    </h3>
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      {selectedNode.metricsBadge}
                    </span>
                    <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {selectedNode.summary}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <DollarSign className="h-4 w-4" />
                        <span>FinOps &amp; Cost Governance</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {selectedNode.finopsNote}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <Shield className="h-4 w-4" />
                        <span>IAM &amp; Data Contract</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {selectedNode.iamNote}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Adaptive Light/Dark Production Code Block */}
                <div className="lg:col-span-7 flex flex-col overflow-hidden rounded-2xl border border-[var(--code-border)] bg-[var(--code-bg)]">
                  <div className="flex items-center justify-between border-b border-[var(--code-border)] bg-[var(--code-header-bg)] px-4 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-mono font-medium text-[var(--text-primary)]">
                      <Code2 className="h-3.5 w-3.5 text-sky-500" />
                      {selectedNode.codeTitle}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Production Implementation
                    </span>
                  </div>
                  <pre className="flex-1 overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[var(--code-text)]">
                    <code>{selectedNode.codeSnippet}</code>
                  </pre>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
