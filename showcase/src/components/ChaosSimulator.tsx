import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Clock, Copy, RotateCcw, Send } from 'lucide-react';

type EventScenario = 'valid' | 'late' | 'duplicate' | 'malformed';

interface SimLog {
  id: string;
  scenario: EventScenario;
  eventId: string;
  route: string;
  outcome: string;
}

const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.32 };

export function ChaosSimulator() {
  const [counts, setCounts] = useState({
    bronze: 220,
    dlq: 13,
    lateUpdated: 19,
    silverUnique: 220,
    dupesDropped: 17,
  });

  const [logs, setLogs] = useState<SimLog[]>([
    {
      id: 'init-1',
      scenario: 'valid',
      eventId: 'evt-9f2a1c',
      route: 'Pub/Sub → Dataflow → Bronze → Silver',
      outcome: 'Partitioned write + 1-min window incremented',
    },
    {
      id: 'init-2',
      scenario: 'late',
      eventId: 'evt-4b8e7d',
      route: 'Pub/Sub → Dataflow (12m late ≤ 16m SLA)',
      outcome: 'Late-firing pane updated realtime_event_counts',
    },
    {
      id: 'init-3',
      scenario: 'malformed',
      eventId: 'price: -49.99',
      route: 'Pub/Sub → Beam TaggedOutput("dead_letter")',
      outcome: 'Quarantined in deadletter_clickstream — zero worker crash',
    },
  ]);

  const inject = (scenario: EventScenario) => {
    const shortId = `evt-${Math.random().toString(16).slice(2, 8)}`;
    let entry: SimLog;

    if (scenario === 'valid') {
      setCounts((c) => ({ ...c, bronze: c.bronze + 1, silverUnique: c.silverUnique + 1 }));
      entry = {
        id: crypto.randomUUID(),
        scenario,
        eventId: shortId,
        route: 'Pub/Sub → Dataflow → Bronze → Silver',
        outcome: 'Valid purchase landed via Storage Write API & merged to Silver',
      };
    } else if (scenario === 'late') {
      setCounts((c) => ({
        ...c,
        bronze: c.bronze + 1,
        lateUpdated: c.lateUpdated + 1,
        silverUnique: c.silverUnique + 1,
      }));
      entry = {
        id: crypto.randomUUID(),
        scenario,
        eventId: `${shortId} (-11m)`,
        route: 'Dataflow AfterWatermark(late=AfterCount(1))',
        outcome: 'Accepted inside 16-min allowed lateness; updated 1-min window pane',
      };
    } else if (scenario === 'duplicate') {
      setCounts((c) => ({ ...c, bronze: c.bronze + 1, dupesDropped: c.dupesDropped + 1 }));
      entry = {
        id: crypto.randomUUID(),
        scenario,
        eventId: `${shortId} (replay)`,
        route: 'Bronze (raw audit) → dbt QUALIFY ROW_NUMBER() = 1',
        outcome: 'Duplicate event_id collapsed by Silver incremental MERGE',
      };
    } else {
      setCounts((c) => ({ ...c, dlq: c.dlq + 1 }));
      entry = {
        id: crypto.randomUUID(),
        scenario,
        eventId: 'corrupt / negative price',
        route: 'Dataflow ValidateAndParseEvents → dead_letter',
        outcome: 'Isolated into ecommerce_bronze.deadletter_clickstream',
      };
    }

    setLogs((prev) => [entry, ...prev.slice(0, 5)]);
  };

  const reset = () => {
    setCounts({ bronze: 220, dlq: 13, lateUpdated: 19, silverUnique: 220, dupesDropped: 17 });
  };

  return (
    <section id="simulator" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="apple-glass rounded-3xl p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-400">
                Interactive Resilience Lab
              </span>
              <h2 className="section-heading mt-2 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                Chaos, Watermarking &amp; Dead-Letter Queue Simulator
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Inject real-world production faults to see how Beam event-time watermarking, side-output DLQ, and dbt{' '}
                <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                  QUALIFY
                </code>{' '}
                protect Gold analytics.
              </p>
            </div>
            <button
              onClick={reset}
              className="apple-btn-press inline-flex items-center gap-1.5 self-start rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Batch</span>
            </button>
          </div>

          {/* Injection Controls */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              onClick={() => inject('valid')}
              className="apple-btn-press flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/18 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>+ Valid Event</span>
            </button>
            <button
              onClick={() => inject('late')}
              className="apple-btn-press flex items-center justify-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-400 hover:bg-amber-500/18 cursor-pointer"
            >
              <Clock className="h-4 w-4" />
              <span>+ Late (5–15m)</span>
            </button>
            <button
              onClick={() => inject('duplicate')}
              className="apple-btn-press flex items-center justify-center gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-xs font-semibold text-sky-400 hover:bg-sky-500/18 cursor-pointer"
            >
              <Copy className="h-4 w-4" />
              <span>+ Duplicate Replay</span>
            </button>
            <button
              onClick={() => inject('malformed')}
              className="apple-btn-press flex items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-400 hover:bg-rose-500/18 cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>+ Malformed JSON</span>
            </button>
          </div>

          {/* Live Counters */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Bronze Raw', val: counts.bronze, tone: 'text-[var(--text-primary)]' },
              { label: 'Late Panes Updated', val: counts.lateUpdated, tone: 'text-amber-400' },
              { label: 'DLQ Quarantined', val: counts.dlq, tone: 'text-rose-400' },
              { label: 'Duplicates Collapsed', val: counts.dupesDropped, tone: 'text-sky-400' },
              { label: 'Silver Clean Unique', val: counts.silverUnique, tone: 'text-emerald-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-center"
              >
                <motion.div
                  key={item.val}
                  initial={{ scale: 0.92, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING}
                  className={`font-mono text-2xl font-bold ${item.tone}`}
                >
                  {item.val}
                </motion.div>
                <div className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Routing Trace Feed */}
          <div className="mt-6 space-y-2.5">
            {logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      log.scenario === 'malformed'
                        ? 'text-rose-400'
                        : log.scenario === 'late'
                          ? 'text-amber-400'
                          : log.scenario === 'duplicate'
                            ? 'text-sky-400'
                            : 'text-emerald-400'
                    }`}
                  />
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{log.eventId}</span>
                  <span className="text-[var(--text-muted)]">{log.route}</span>
                </div>
                <span className="font-medium text-[var(--text-secondary)]">{log.outcome}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
