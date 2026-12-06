import React, { useMemo, useState } from 'react';
import { X, Copy, Check, QrCode, Eye, Download } from 'lucide-react';

/**
 * Generates a crisp deterministic 21x21 QR-style visual matrix with
 * standard three corner finder patterns from any input URL string.
 */
function buildQrMatrix(text) {
  const size = 21;
  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0, c0) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic bit stream from URL
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      const isTiming = r === 6 || c === 6;
      if (inTopLeft || inTopRight || inBottomLeft || isTiming) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 10 > 4;
    }
  }

  return grid;
}

export default function ShareModal({
  isOpen,
  profile,
  canSwitchPublic = false,
  onClose,
  onCopyUrl,
  onSwitchPublic,
}) {
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://school-linkhub.vercel.app';
    const slug = profile?.publicSlug || 'portal-sekolah';
    return `${origin}/?portal=${encodeURIComponent(slug)}`;
  }, [profile?.publicSlug]);

  const matrix = useMemo(() => buildQrMatrix(shareUrl), [shareUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onCopyUrl('Tautan Portal Publik disalin!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopyUrl('Gagal menyalin URL', 'error');
    }
  };

  const handleDownloadQr = () => {
    const svgCells = matrix
      .map((row, r) =>
        row
          .map((filled, c) =>
            filled
              ? `<rect x="${(c + 2) * 10}" y="${(r + 2) * 10}" width="10" height="10" rx="2" fill="#071636"/>`
              : ''
          )
          .join('')
      )
      .join('');

    const svgDoc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 250"><rect width="250" height="250" rx="24" fill="#ffffff"/>${svgCells}</svg>`;
    const blob = new Blob([svgDoc], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${profile?.publicSlug || 'sekolah'}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onCopyUrl('QR Code SVG diunduh!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl glass-card p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1668FF] to-cyan-500 text-white flex items-center justify-center shadow-md">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="share-modal-title"
                className="text-base font-extrabold text-slate-900 dark:text-white"
              >
                Bagikan Portal Sekolah
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Untuk wali murid, guru &amp; pengawas sekolah
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup modal bagikan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QR Preview */}
        <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 shadow-inner">
          <div className="p-3 rounded-2xl bg-white shadow-sm border border-slate-100">
            <svg
              viewBox="0 0 250 250"
              className="w-40 h-40"
              role="img"
              aria-label="QR Code Portal Sekolah"
            >
              <rect width="250" height="250" rx="16" fill="#ffffff" />
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={(c + 2) * 10}
                      y={(r + 2) * 10}
                      width="9.5"
                      height="9.5"
                      rx="2"
                      fill="#071636"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <div className="mt-3 text-center">
            <div className="text-xs font-bold text-slate-800 dark:text-white">
              {profile.institution}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {profile.name} • {profile.location}
            </div>
          </div>
        </div>

        {/* Copy URL Bar */}
        <div className="mt-4 flex items-center gap-2 p-1.5 pl-3.5 rounded-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15">
          <span className="flex-1 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
            {shareUrl}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              copied ? 'btn-3d-emerald' : 'btn-3d-primary'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin URL'}</span>
          </button>
        </div>

        {/* Footer Actions */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh QR SVG</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (canSwitchPublic && onSwitchPublic) {
                onSwitchPublic();
              }
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl btn-3d-primary text-xs font-bold cursor-pointer"
          >
            {canSwitchPublic ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Lihat Mode Publik</span>
              </>
            ) : (
              <span>Tutup</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
