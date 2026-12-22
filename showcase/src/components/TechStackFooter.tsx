import { Github, Layers } from 'lucide-react';
import { REPO_URL } from '../data/pipelineData';

const STACK = [
  'Google Cloud Pub/Sub',
  'Cloud Dataflow (Apache Beam)',
  'BigQuery Storage Write API',
  'Ephemeral Cloud Dataproc',
  'PySpark RFM Engine',
  'dbt Core + BigQuery',
  'Apache Airflow 3',
  'GitHub Actions CI',
];

export function TechStackFooter() {
  return (
    <footer className="border-t border-[var(--border-glass)] py-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {STACK.map((item) => (
            <span
              key={item}
              className="rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              {item}
            </span>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[var(--border-glass)] pt-8 text-xs text-[var(--text-muted)] sm:flex-row">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-400" />
            <span>Retail Lambda Lakehouse — Built by Shubham Srivastava</span>
          </div>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Github className="h-4 w-4" />
            <span>github.com/Chresko08/retail-lambda-lakehouse</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
