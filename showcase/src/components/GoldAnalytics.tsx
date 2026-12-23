import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Users } from 'lucide-react';
import { OMNICHANNEL_FUNNEL, RFM_SEGMENTS, VERIFIED_METRICS } from '../data/pipelineData';

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function GoldAnalytics() {
  const [selectedSegment, setSelectedSegment] = useState(RFM_SEGMENTS[0].segment);
  const totalCustomers = RFM_SEGMENTS.reduce((sum, s) => sum + s.customers, 0);
  const activeSeg = RFM_SEGMENTS.find((s) => s.segment === selectedSegment) ?? RFM_SEGMENTS[0];
  const maxFunnelEvents = OMNICHANNEL_FUNNEL[0].events;

  return (
    <section id="analytics" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Gold Business Marts (IAM Isolated)
          </span>
          <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            PySpark Customer RFM &amp; Omnichannel Funnel
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
            Verified live outputs from{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
              ecommerce_gold.gld_customer_rfm
            </code>{' '}
            and{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
              ecommerce_silver.slv_clickstream
            </code>{' '}
            across 4,554 deduplicated events.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: RFM Customer Segments */}
          <div className="apple-glass rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-sky-500" />
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  Customer RFM Lifecycle Segments
                </h3>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                {totalCustomers} Scored Buyers • 5 Segments
              </span>
            </div>

            <div className="mt-6 space-y-3">
              {RFM_SEGMENTS.map((seg) => {
                const pct = totalCustomers > 0 ? Math.round((seg.customers / totalCustomers) * 100) : 0;
                const isSelected = seg.segment === activeSeg.segment;
                return (
                  <button
                    key={seg.segment}
                    onClick={() => setSelectedSegment(seg.segment)}
                    className={`apple-btn-press w-full rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-sky-500/60 bg-[var(--bg-surface-strong)]'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] hover:border-sky-500/35'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2 text-[var(--text-primary)]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.segment}
                      </span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {seg.customers} users ({pct}%) • Avg ${seg.avgMonetary.toFixed(0)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(pct, 6)}%` }}
                        viewport={{ once: true }}
                        transition={SPRING}
                        className="h-full rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Segment Actionable Playbook */}
            <div className="mt-5 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--text-primary)]">
                  Recommended CRM Playbook: {activeSeg.segment}
                </span>
                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                  Recency {activeSeg.avgRecencyDays}d • Freq {activeSeg.avgFrequency}x • LTV ${activeSeg.avgMonetary.toFixed(2)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{activeSeg.action}</p>
            </div>
          </div>

          {/* Right: True Verified Omnichannel Conversion Funnel */}
          <div className="apple-glass rounded-3xl p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="h-5 w-5 text-emerald-500" />
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    Omnichannel Conversion Funnel
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-3.5 w-3.5" /> 18.3% View→Buy
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {OMNICHANNEL_FUNNEL.map((stage) => {
                  const widthPct = Math.max(Math.round((stage.events / maxFunnelEvents) * 100), 14);
                  return (
                    <div key={stage.stage}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">{stage.label}</span>
                        <span className="font-mono text-[var(--text-secondary)]">
                          <strong className="text-[var(--text-primary)]">{stage.events.toLocaleString()}</strong> events •{' '}
                          {stage.uniqueUsers} users
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${widthPct}%` }}
                            viewport={{ once: true }}
                            transition={SPRING}
                            className="h-full rounded-full"
                            style={{ backgroundColor: stage.color }}
                          />
                        </div>
                        <span className="w-28 text-right font-mono text-[11px] text-[var(--text-muted)]">
                          {stage.stepRate}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border-glass)] pt-5">
              <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5">
                <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  ${VERIFIED_METRICS.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Verified Purchase Revenue</div>
              </div>
              <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5">
                <div className="font-mono text-lg font-bold text-[var(--text-primary)]">
                  {VERIFIED_METRICS.goldProductRows.toLocaleString()}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Partitioned Gold SKU-Days</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
