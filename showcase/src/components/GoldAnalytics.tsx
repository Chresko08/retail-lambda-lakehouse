import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Users } from 'lucide-react';
import { RFM_SEGMENTS, TOP_PRODUCTS } from '../data/pipelineData';

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function GoldAnalytics() {
  const [selectedSegment, setSelectedSegment] = useState(RFM_SEGMENTS[0].segment);
  const totalCustomers = RFM_SEGMENTS.reduce((sum, s) => sum + s.customers, 0);
  const activeSeg = RFM_SEGMENTS.find((s) => s.segment === selectedSegment) ?? RFM_SEGMENTS[0];

  return (
    <section id="analytics" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Gold Business Marts (IAM Isolated)
          </span>
          <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            PySpark Customer RFM &amp; Product Funnel Intelligence
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
            Interactive breakdown of <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs">ecommerce_gold.gld_customer_rfm</code>{' '}
            and <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs">gld_daily_product_metrics</code>{' '}
            verified from live GCP runs.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: RFM Customer Segments */}
          <div className="apple-glass rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-sky-400" />
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  Customer RFM Lifecycle Segments
                </h3>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                {totalCustomers} Scored Buyers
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
                        ? 'border-sky-400/60 bg-[var(--bg-surface-strong)]'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] hover:border-sky-400/35'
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
            <div className="mt-5 rounded-2xl border border-sky-500/30 bg-sky-500/8 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--text-primary)]">
                  Recommended CRM Playbook: {activeSeg.segment}
                </span>
                <span className="font-mono text-sky-400">
                  Recency {activeSeg.avgRecencyDays}d • Freq {activeSeg.avgFrequency}x • LTV ${activeSeg.avgMonetary.toFixed(2)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{activeSeg.action}</p>
            </div>
          </div>

          {/* Right: Daily Product Funnel Conversion */}
          <div className="apple-glass rounded-3xl p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="h-5 w-5 text-emerald-400" />
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    Top SKU Funnel Metrics
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                  <TrendingUp className="h-3.5 w-3.5" /> SAFE_DIVIDE
                </span>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-glass)] font-mono text-[11px] text-[var(--text-muted)]">
                      <th className="pb-2.5">Product</th>
                      <th className="pb-2.5 text-right">Views</th>
                      <th className="pb-2.5 text-right">Buys</th>
                      <th className="pb-2.5 text-right">Conv.</th>
                      <th className="pb-2.5 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-glass)]">
                    {TOP_PRODUCTS.map((row) => {
                      const conv = row.views > 0 ? ((row.purchases / row.views) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={row.productId} className="hover:bg-[var(--bg-subtle)]">
                          <td className="py-3 font-mono font-semibold text-[var(--text-primary)]">
                            {row.productId}
                          </td>
                          <td className="py-3 text-right text-[var(--text-secondary)]">{row.views}</td>
                          <td className="py-3 text-right text-[var(--text-secondary)]">{row.purchases}</td>
                          <td className="py-3 text-right font-mono text-emerald-400">{conv}%</td>
                          <td className="py-3 text-right font-mono font-semibold text-[var(--text-primary)]">
                            ${row.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">BigQuery Physical Optimization:</strong>{' '}
              Partitioned by <code className="font-mono">event_date</code> (DAY) and clustered by{' '}
              <code className="font-mono">(event_date, product_id)</code> to guarantee sub-second BI dashboard queries
              with zero divide-by-zero runtime exceptions.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
