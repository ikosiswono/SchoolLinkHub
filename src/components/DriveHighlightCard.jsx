import React from 'react';
import { ArrowRight, Copy, FolderKey, Sparkles } from 'lucide-react';
import { useLinksStore } from '../store/useLinksStore';

export default function DriveHighlightCard() {
  const { appState, copyLinkUrl, recordLinkAction } = useLinksStore();
  const { links, appearance } = appState;

  const highlightLink =
    links.find((l) => l.id === appearance.highlightLinkId) ||
    links.find((l) => l.pinned) ||
    links[0];

  if (!highlightLink) return null;

  return (
    <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#0d3b9e] via-[#09286e] to-[#061844] text-white p-5 card-3d-surface card-3d-enter border border-blue-400/25">
      {/* Decorative glows */}
      <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-cyan-400/20 blur-2xl pointer-events-none" />
      <div className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-blue-500/25 blur-2xl pointer-events-none" />

      <div className="relative flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-[0_4px_0_#b45309,0_8px_18px_rgba(245,158,11,0.35),inset_0_1.5px_0_rgba(255,255,255,0.75)] shrink-0">
          <FolderKey className="w-6 h-6" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider text-cyan-200 mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>Drive Prioritas</span>
          </div>
          <h3 className="text-base font-extrabold leading-snug text-white">
            {highlightLink.title}
          </h3>
          <p className="text-xs text-blue-100/80 mt-1 line-clamp-2 leading-relaxed">
            {highlightLink.subtitle ||
              'Akses cepat direktori penting sekolah untuk operator, guru, dan pengawas.'}
          </p>
        </div>
      </div>

      <div className="relative flex items-center gap-2.5 mt-4">
        <a
          href={highlightLink.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => recordLinkAction(highlightLink.id, 'Drive Highlight')}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer"
        >
          <span>Buka Tautan Prioritas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          onClick={() => copyLinkUrl(highlightLink)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full btn-3d-glass-navy text-white cursor-pointer"
          title="Salin URL Tautan Prioritas"
          aria-label="Salin URL Tautan Prioritas"
        >
          <Copy className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
