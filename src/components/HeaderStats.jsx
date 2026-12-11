import React, { memo } from 'react';
import { Library, SlidersHorizontal, Flame } from 'lucide-react';

export const HeaderStats = memo(function HeaderStats({
  streak,
  totalSongs,
  onOpenLibrary,
  onEditCurrentSong,
}) {
  return (
    <header className="relative z-30">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <a href="./" className="flex items-center gap-2.5 text-white no-underline">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-ink shadow-[3px_3px_0_0_rgb(0_0_0/0.35)]"
          >
            <span className="h-3 w-3 rounded-full border-2 border-ink bg-marker" />
          </span>
          <span className="text-2xl font-extrabold tracking-tight">LyricFlow</span>
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            title="Üst üste doğru yazılan satır"
            className={`btn-pop inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${
              streak > 0 ? 'bg-marker text-ink' : 'bg-paper text-ink-soft'
            }`}
          >
            <Flame className={`h-4 w-4 ${streak > 0 ? 'fill-pencil text-pencil' : ''}`} strokeWidth={2.25} />
            <span key={streak} className={`tabular-nums ${streak > 0 ? 'bump' : ''}`}>{streak}</span>
          </span>

          <button
            type="button"
            onClick={onEditCurrentSong}
            title="Bu şarkının satırlarını ve zamanlarını düzenle"
            aria-label="Satırları düzenle"
            className="btn-pop grid h-9 w-9 place-items-center rounded-full bg-paper text-ink"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={2.25} />
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            className="btn-pop inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper"
          >
            <Library className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Kütüphane</span>
            <span className="rounded-full bg-marker px-1.5 text-xs text-ink tabular-nums">{totalSongs}</span>
          </button>
        </div>
      </div>
    </header>
  );
});
