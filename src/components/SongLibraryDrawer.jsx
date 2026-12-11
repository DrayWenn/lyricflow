import React, { memo, useEffect } from 'react';
import { X, Plus, Pencil, Trash2, RotateCcw } from 'lucide-react';
import { songAccent } from '../utils/accent.js';

const SongRow = memo(function SongRow({
  song,
  index,
  isSelected,
  canDelete,
  onSelectSong,
  onEditSong,
  onDeleteSong,
}) {
  const thumbUrl = `https://img.youtube.com/vi/${song.videoId}/mqdefault.jpg`;
  const accent = songAccent(song.id);

  return (
    <li
      className={`group relative overflow-hidden rounded-2xl border-2 border-ink bg-card transition-transform ${
        isSelected ? 'shadow-hard -translate-x-0.5 -translate-y-0.5' : 'shadow-hard-sm hover:-translate-y-0.5'
      }`}
    >
      <button type="button" onClick={() => onSelectSong(index)} className="block w-full text-left">
        <span className="relative block aspect-video border-b-2 border-ink" style={{ background: accent }}>
          <img src={thumbUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover mix-blend-luminosity opacity-80 transition-opacity group-hover:opacity-100 group-hover:mix-blend-normal" />
          {isSelected && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-marker px-2 py-0.5 text-[11px] font-extrabold">
              <span className="eq inline-flex h-3 items-end gap-[2px]"><span /><span /><span /></span>
              Çalıyor
            </span>
          )}
          {song.difficulty && (
            <span className="absolute bottom-2 right-2 rounded-full border-2 border-ink bg-paper px-2 text-[11px] font-extrabold">
              {song.difficulty}
            </span>
          )}
        </span>
        <span className="block px-3 pb-3 pt-2">
          <span className="block truncate text-[15px] font-extrabold leading-tight">{song.title}</span>
          <span className="block truncate text-xs font-semibold text-ink-soft">{song.artist}</span>
        </span>
      </button>

      <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEditSong(song)}
          title="Satırları düzenle"
          aria-label={`${song.title} düzenle`}
          className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-paper"
        >
          <Pencil className="h-3 w-3" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          disabled={!canDelete}
          onClick={() => onDeleteSong(song.id)}
          title={canDelete ? 'Şarkıyı sil' : 'Son şarkı silinemez'}
          aria-label={`${song.title} sil`}
          className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-paper hover:bg-pencil hover:text-white disabled:hidden"
        >
          <Trash2 className="h-3 w-3" strokeWidth={2.5} />
        </button>
      </div>
    </li>
  );
});

export const SongLibraryDrawer = memo(function SongLibraryDrawer({
  isOpen,
  onClose,
  songs,
  selectedSongId,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onCreateNewSong,
  onResetLibrary,
}) {
  const canDelete = songs.length > 1;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 flex justify-end ${isOpen ? 'visible' : 'invisible pointer-events-none'}`}
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-ink/60 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      <aside
        role="dialog"
        aria-label="Şarkı kütüphanesi"
        className={`relative z-10 flex h-full w-full max-w-xl flex-col border-l-[3px] border-ink bg-paper transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between px-5 pb-4 pt-6">
          <div>
            <h2 className="text-4xl font-extrabold leading-none tracking-tight">Kütüphane</h2>
            <p className="mt-2 text-sm font-semibold text-ink-soft">{songs.length} şarkı. Çalışmak için birini seç.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat" className="btn-pop grid h-10 w-10 place-items-center rounded-full bg-paper">
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-5 pb-4">
          <button
            type="button"
            onClick={onCreateNewSong}
            className="btn-pop inline-flex w-full items-center justify-center gap-2 rounded-full bg-marker px-4 py-2.5 text-sm font-extrabold"
          >
            <Plus className="h-4 w-4" />
            Kendi şarkını ekle
          </button>
        </div>

        <ol className="custom-scrollbar m-0 grid flex-1 list-none auto-rows-min grid-cols-2 gap-4 overflow-y-auto px-5 pb-6 pt-1 sm:grid-cols-3">
          {isOpen &&
            songs.map((song, idx) => (
              <SongRow
                key={song.id}
                song={song}
                index={idx}
                isSelected={song.id === selectedSongId}
                canDelete={canDelete}
                onSelectSong={onSelectSong}
                onEditSong={onEditSong}
                onDeleteSong={onDeleteSong}
              />
            ))}
        </ol>

        <div className="flex items-center justify-between border-t-2 border-ink px-5 py-3 text-xs font-semibold text-ink-soft">
          <span>Değişiklikler bu tarayıcıda saklanır.</span>
          <button type="button" onClick={onResetLibrary} className="inline-flex items-center gap-1 hover:text-ink">
            <RotateCcw className="h-3 w-3" />
            Varsayılan listeye dön
          </button>
        </div>
      </aside>
    </div>
  );
});
