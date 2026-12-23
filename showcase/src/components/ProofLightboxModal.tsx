import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PROOF_SCREENSHOTS } from '../data/pipelineData';

interface ProofLightboxModalProps {
  open: boolean;
  initialIndex: number;
  onClose: () => void;
}

type ZoomLevel = 1 | 1.5 | 2;
const SPRING = { type: 'spring' as const, bounce: 0, duration: 0.35 };

export function ProofLightboxModal({ open, initialIndex, onClose }: ProofLightboxModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState<ZoomLevel>(1);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ dragging: false, moved: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  useEffect(() => {
    setActiveIndex(initialIndex);
    setZoom(1);
  }, [initialIndex, open]);

  const activeShot = PROOF_SCREENSHOTS[activeIndex] ?? PROOF_SCREENSHOTS[0];

  const handlePrev = () => {
    setZoom(1);
    setActiveIndex((prev) => (prev - 1 + PROOF_SCREENSHOTS.length) % PROOF_SCREENSHOTS.length);
  };

  const handleNext = () => {
    setZoom(1);
    setActiveIndex((prev) => (prev + 1) % PROOF_SCREENSHOTS.length);
  };

  const cycleZoom = () => {
    setZoom((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === '+' || e.key === '=') setZoom((z) => (z === 1 ? 1.5 : 2));
      if (e.key === '-') setZoom((z) => (z === 2 ? 1.5 : 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom === 1 || !stageRef.current) return;
    dragState.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: stageRef.current.scrollLeft,
      scrollTop: stageRef.current.scrollTop,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging || !stageRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragState.current.moved = true;
    stageRef.current.scrollLeft = dragState.current.scrollLeft - dx;
    stageRef.current.scrollTop = dragState.current.scrollTop - dy;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current.dragging) {
      dragState.current.dragging = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <AnimatePresence>
      {open && activeShot && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-2 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[94vh] w-full max-w-[96vw] xl:max-w-7xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-950 text-white shadow-2xl"
          >
            {/* Header Bar with Prev/Next & Zoom Controls (zero overlap over image stage) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/90 px-5 py-3.5 backdrop-blur-md">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-sky-400">
                  <span>{activeShot.category}</span>
                  <span>•</span>
                  <span>
                    Evidence {activeIndex + 1} of {PROOF_SCREENSHOTS.length}
                  </span>
                </div>
                <h3 className="mt-0.5 truncate text-base font-bold sm:text-lg">{activeShot.title}</h3>
                <p className="truncate text-xs text-slate-400">{activeShot.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 p-1">
                  <button
                    onClick={handlePrev}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    aria-label="Previous screenshot"
                    title="Previous (←)"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-mono text-xs text-slate-400">
                    {activeIndex + 1}/{PROOF_SCREENSHOTS.length}
                  </span>
                  <button
                    onClick={handleNext}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    aria-label="Next screenshot"
                    title="Next (→)"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 p-1">
                  <button
                    onClick={() => setZoom((z) => (z === 2 ? 1.5 : 1))}
                    disabled={zoom === 1}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 cursor-pointer"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    onClick={cycleZoom}
                    className="min-w-[54px] rounded-lg px-2 py-1 font-mono text-xs font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
                  >
                    {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                  </button>
                  <button
                    onClick={() => setZoom((z) => (z === 1 ? 1.5 : 2))}
                    disabled={zoom === 2}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 cursor-pointer"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>

                <a
                  href={activeShot.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/60 hover:text-white"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Open Raw PNG</span>
                </a>

                <button
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  aria-label="Close lightbox"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Unobstructed Full-Resolution Stage with Drag-to-Pan */}
            <div
              ref={stageRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className={`relative flex-1 overflow-auto bg-slate-950 p-3 sm:p-5 select-none ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              <div className="flex min-h-full w-full items-center justify-center">
                <motion.img
                  key={activeShot.id}
                  initial={{ opacity: 0.4, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={SPRING}
                  src={activeShot.path}
                  alt={activeShot.title}
                  draggable={false}
                  onClick={() => {
                    if (!dragState.current.moved) cycleZoom();
                  }}
                  style={{
                    width: zoom === 1 ? '100%' : `${zoom * 100}%`,
                    maxWidth: zoom === 1 ? '100%' : 'none',
                    maxHeight: zoom === 1 ? '68vh' : 'none',
                  }}
                  className={`rounded-xl border border-slate-800 object-contain shadow-2xl ${
                    zoom === 1 ? 'cursor-zoom-in' : ''
                  }`}
                />
              </div>
            </div>

            {/* Bottom Filmstrip */}
            <div className="border-t border-slate-800 bg-slate-900/90 px-5 py-3.5 backdrop-blur-md">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {activeShot.verifiedNote}{' '}
                    <span className="text-slate-400">
                      (Click to zoom Fit / 150% / 200%, drag to pan when zoomed, or use ← / → / Esc)
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {PROOF_SCREENSHOTS.map((shot, idx) => (
                    <button
                      key={shot.id}
                      onClick={() => {
                        setZoom(1);
                        setActiveIndex(idx);
                      }}
                      className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition cursor-pointer ${
                        idx === activeIndex
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <img
                        src={shot.path}
                        alt={shot.title}
                        className="h-9 w-14 shrink-0 rounded-md border border-slate-800 object-cover"
                      />
                      <span className="whitespace-nowrap text-xs font-medium">{shot.category}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
