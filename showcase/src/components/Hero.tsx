import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Cloud, Eye, Github, ShieldCheck, Zap } from 'lucide-react';
import { REPO_URL, VERIFIED_METRICS } from '../data/pipelineData';

interface HeroProps {
  onOpenProof: () => void;
}

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.45 };

export function Hero({ onOpenProof }: HeroProps) {
  const kpis = [
    {
      label: 'Bronze Events Landed',
      value: VERIFIED_METRICS.bronzeEvents.toLocaleString(),
      sub: 'Partitioned BigQuery Storage Write API',
    },
    {
      label: 'Malformed Quarantined',
      value: VERIFIED_METRICS.dlqQuarantined.toLocaleString(),
      sub: 'Zero pipeline crashes via Beam DLQ',
    },
    {
      label: 'Silver Deduplicated',
      value: VERIFIED_METRICS.silverDeduplicated.toLocaleString(),
      sub: `${VERIFIED_METRICS.duplicatesRemoved} dupes removed via QUALIFY`,
    },
    {
      label: 'Gold RFM Customers',
      value: VERIFIED_METRICS.goldRfmCustomers.toLocaleString(),
      sub: '5 active RFM segments (1–5 quintiles)',
    },
    {
      label: 'Automated Tests Passed',
      value: `${VERIFIED_METRICS.dbtTestsPassed + VERIFIED_METRICS.pytestTestsPassed} / ${VERIFIED_METRICS.dbtTestsPassed + VERIFIED_METRICS.pytestTestsPassed}`,
      sub: `${VERIFIED_METRICS.dbtTestsPassed} dbt + ${VERIFIED_METRICS.pytestTestsPassed} pytest CI checks`,
    },
  ];

  return (
    <section id="top" className="hero-mesh relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING}
          className="mx-auto max-w-4xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-4 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Verified Live on Google Cloud Platform • Dataflow + Dataproc + BigQuery + dbt</span>
          </div>

          <h1 className="display-heading mt-6 text-4xl font-bold text-[var(--text-primary)] sm:text-6xl lg:text-[64px]">
            Retail Lambda Lakehouse.{' '}
            <span className="bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500 dark:from-sky-400 dark:via-cyan-300 dark:to-emerald-400 bg-clip-text text-transparent">
              Built for real-world chaos.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            A dual-path <strong className="text-[var(--text-primary)]">Lambda + Medallion</strong> data engineering
            platform on GCP that absorbs late-arriving clickstreams, quarantines malformed JSON, enforces exactly-once
            Silver deduplication, and scores Customer Lifetime Value (RFM) on ephemeral Spark clusters.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="#architecture"
              className="apple-btn-press inline-flex items-center gap-2 rounded-full bg-[var(--accent-blue)] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 hover:brightness-110"
            >
              <span>Explore Data Flow</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            <button
              onClick={onOpenProof}
              className="apple-btn-press inline-flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-emerald-500/50 cursor-pointer"
            >
              <Eye className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              <span>Inspect Live GCP Proof</span>
            </button>

            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="apple-btn-press inline-flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--bg-surface-strong)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-sky-500/50"
            >
              <Github className="h-4 w-4" />
              <span>View Source Code</span>
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" /> 16-Min Late-Data Watermarking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" /> Gold-Only IAM Isolation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" /> FinOps Ephemeral Dataproc (all_done)
            </span>
          </div>
        </motion.div>

        {/* Verified Live KPI Strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.08 }}
          className="mt-14 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="apple-glass rounded-2xl p-5 text-left transition hover:border-sky-500/40"
            >
              <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">{kpi.label}</div>
              <div className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">{kpi.sub}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
