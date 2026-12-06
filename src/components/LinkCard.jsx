import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Pin,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import IconResolver from './IconResolver';
import DriveImage from './DriveImage';
import { formatCompactNumber, getCardTheme } from '../utils/driveParser';

export default function LinkCard({
  link,
  isPublicMode,
  density = 'comfortable',
  showClickCounts = true,
  onCopy,
  onOpenLink,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleVisibility,
  onMoveStep,
  draggableProps = {},
  isFirst = false,
  isLast = false,
  index = 0,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedJustNow, setCopiedJustNow] = useState(false);
  const cardRef = useRef(null);
  const theme = getCardTheme(link.theme);
  const isCompact = density === 'compact';

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const rotY = (xPct - 0.5) * 4.5;
    const rotX = (0.5 - yPct) * 4.5;
    el.style.setProperty('--mx', `${(xPct * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(yPct * 100).toFixed(1)}%`);
    el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px) scale(1.006)`;
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = '';
  };

  const handleCopyClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onCopy(link);
    setCopiedJustNow(true);
    setTimeout(() => setCopiedJustNow(false), 1600);
  };

  const handleActionClick = (e, fn) => {
    e.preventDefault();
    e.stopPropagation();
    fn();
  };

  return (
    <div
      ref={cardRef}
      {...draggableProps}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
      className={`group relative flex items-center gap-3 sm:gap-4 rounded-2xl border backdrop-blur-xl card-3d-tilt card-3d-enter ${
        isCompact ? 'p-3 sm:px-4 sm:py-3' : 'p-3.5 sm:px-5 sm:py-4'
      } ${theme.lightBg} ${theme.darkBg} ${theme.border} ${
        !link.visible ? 'opacity-65 saturate-75' : ''
      }`}
    >
      <div className="card-3d-sheen" aria-hidden="true" />
      {/* Drag Handle (Admin Mode) */}
      {!isPublicMode && (
        <div
          className="hidden sm:flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
          title="Seret untuk mengurutkan"
        >
          <GripVertical className="w-4 h-4" />
        </div>
      )}

      {/* Left Thumbnail / Category Icon */}
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onOpenLink(link)}
        className={`shrink-0 overflow-hidden rounded-xl flex items-center justify-center shadow-md cursor-pointer ${
          isCompact ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-12 h-12 sm:w-16 sm:h-12'
        } ${!link.thumbnailUrl || imgFailed ? theme.iconBg : 'bg-slate-200 dark:bg-slate-800'}`}
        tabIndex={-1}
      >
        {link.thumbnailUrl && !imgFailed ? (
          <img
            src={link.thumbnailUrl}
            alt={link.title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <IconResolver name={link.iconName} className="w-6 h-6" />
        )}
      </a>

      {/* Center Content */}
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onOpenLink(link)}
        className="flex-1 min-w-0 cursor-pointer focus:outline-none"
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white truncate max-w-full group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">
            {link.title}
          </h3>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 shrink-0" />

          {link.customBadge && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${theme.badgeBg}`}
            >
              {link.customBadge}
            </span>
          )}

          {link.pinned && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100/90 text-amber-800 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30">
              <Pin className="w-2.5 h-2.5" />
              Disematkan
            </span>
          )}

          {!isPublicMode && !link.visible && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
              <EyeOff className="w-2.5 h-2.5" />
              Privat
            </span>
          )}
        </div>

        {link.subtitle && (
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
            {link.subtitle}
          </p>
        )}

        {isPublicMode ? (
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{link.category}</span>
            {link.ownerName && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                  {link.ownerAvatarUrl && (
                    <DriveImage
                      src={link.ownerAvatarUrl}
                      alt={link.ownerName}
                      className="w-4 h-4 rounded-full object-cover ring-1 ring-emerald-400/40 shrink-0"
                    />
                  )}
                  <span>Dibagikan oleh {link.ownerName}</span>
                </span>
              </>
            )}
          </div>
        ) : (
          showClickCounts && (
            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-400">
              <span>{link.category}</span>
              <span>•</span>
              <span className="font-semibold text-slate-500 dark:text-slate-300">
                {formatCompactNumber(link.clicks)} klik
              </span>
            </div>
          )
        )}
      </a>

      {/* Right Actions */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {!isPublicMode && (
          <div className="hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              disabled={isFirst}
              onClick={(e) => handleActionClick(e, () => onMoveStep(link.id, 'up'))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Naikkan urutan"
              aria-label="Naikkan urutan"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={(e) => handleActionClick(e, () => onMoveStep(link.id, 'down'))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Turunkan urutan"
              aria-label="Turunkan urutan"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onTogglePin(link.id))}
              className={`p-1.5 rounded-lg hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer ${
                link.pinned
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-amber-600'
              }`}
              title={link.pinned ? 'Lepas Pin' : 'Pin ke Atas'}
              aria-label={link.pinned ? 'Lepas Pin' : 'Pin ke Atas'}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onToggleVisibility(link.id))}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
              title={link.visible ? 'Sembunyikan (Arsip)' : 'Tampilkan ke Publik'}
              aria-label={link.visible ? 'Sembunyikan (Arsip)' : 'Tampilkan ke Publik'}
            >
              {link.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onEdit(link))}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
              title="Edit tautan"
              aria-label="Edit tautan"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onDelete(link))}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
              title="Hapus tautan"
              aria-label="Hapus tautan"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Quick Copy Button (Always accessible) */}
        <button
          type="button"
          onClick={handleCopyClick}
          className={`flex h-9 w-9 items-center justify-center rounded-full cursor-pointer ${
            copiedJustNow
              ? 'btn-3d-emerald'
              : 'btn-3d-glass text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-300'
          }`}
          title="Salin URL Tautan"
          aria-label={`Salin URL ${link.title}`}
        >
          {copiedJustNow ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>

        {/* Mobile quick edit button in admin */}
        {!isPublicMode && (
          <button
            type="button"
            onClick={(e) => handleActionClick(e, () => onEdit(link))}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-full btn-3d-glass text-slate-600 dark:text-slate-300 cursor-pointer"
            aria-label={`Edit ${link.title}`}
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}

        {/* Primary Circular Colored Arrow CTA */}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenLink(link)}
          aria-label={`Buka ${link.title}`}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 cursor-pointer ${theme.arrowBtn}`}
        >
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </a>
      </div>
    </div>
  );
}
