import { CheckCircle2, ZoomIn } from 'lucide-react';
import { PROOF_SCREENSHOTS } from '../data/pipelineData';

interface ProofGallerySectionProps {
  onSelectProof: (index: number) => void;
}

export function ProofGallerySection({ onSelectProof }: ProofGallerySectionProps) {
  return (
    <section id="proof" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-400">
            Live Cloud Execution Evidence
          </span>
          <h2 className="section-heading mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            Full-Resolution GCP Proof Gallery
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
            Every screenshot is displayed uncropped at generous scale — click any card to launch the full-screen
            zoomable lightbox (up to 200%) to inspect every BigQuery row, Dataflow metric, and dbt test.
          </p>
        </div>

        {/* Large 2-column uncropped cards — never cramped 3-column thumbnails */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {PROOF_SCREENSHOTS.map((shot, idx) => (
            <div
              key={shot.id}
              onClick={() => onSelectProof(idx)}
              className="apple-glass apple-btn-press group flex flex-col overflow-hidden rounded-3xl transition hover:border-sky-400/60 cursor-pointer"
            >
              <div className="relative overflow-hidden border-b border-[var(--border-glass)] bg-slate-950 p-3">
                <img
                  src={shot.path}
                  alt={shot.title}
                  className="h-auto max-h-[340px] w-full rounded-xl object-contain transition duration-300 group-hover:scale-[1.015]"
                />
                <div className="absolute right-5 bottom-5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
                  <ZoomIn className="h-3.5 w-3.5 text-sky-400" />
                  <span>Inspect Full Size</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sky-400">
                    {shot.category}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">{shot.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{shot.subtitle}</p>
                </div>

                <div className="mt-4 flex items-start gap-2 text-xs text-emerald-400">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{shot.verifiedNote}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
