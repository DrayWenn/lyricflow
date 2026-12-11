import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { ONLINE_SONGS } from './data/onlineSongs.js';
import { fetchSegments } from './utils/lrclib.js';
import { songAccent } from './utils/accent.js';
import { useYouTubePlayer } from './hooks/useYouTubePlayer.js';
import { HeaderStats } from './components/HeaderStats.jsx';
import { Player } from './components/Player.jsx';
import { LyricInput } from './components/LyricInput.jsx';
import { SongLibraryDrawer } from './components/SongLibraryDrawer.jsx';
import { SegmentEditorModal } from './components/SegmentEditorModal.jsx';

const LIBRARY_STORAGE_KEY = 'lyricflow_library_v2';
const LEGACY_CUSTOM_KEY = 'lyricflow_custom_songs_v1';
const OFFSET_STORAGE_KEY = 'lyricflow_offsets_v1';

// Varsayılan şarkılar: sözler çalışma anında LRCLIB'den gelir
const DEFAULT_SONGS = ONLINE_SONGS;
const NO_SEGMENTS = [];

function loadOffsets() {
  try {
    return JSON.parse(window.localStorage.getItem(OFFSET_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

/**
 * Tüm şarkı kütüphanesini (düzenlenmiş varsayılan şarkılar + yeni eklenen şarkılar)
 * localStorage'dan yükler.
 */
function loadInitialLibrary() {
  if (typeof window === 'undefined') return DEFAULT_SONGS;
  try {
    const savedLibrary = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (savedLibrary) {
      const parsed = JSON.parse(savedLibrary);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // onlineSongs.js içine sonradan eklenen şarkıları da mevcut kütüphaneye dahil et
        // Çevrimiçi şarkıların video/süre bilgisi koddan güncellenir (eski klip
        // kayıtları sözlerle senkron değildi); kullanıcının kendi segmentleri korunur.
        const onlineById = new Map(ONLINE_SONGS.map((s) => [s.id, s]));
        for (let k = 0; k < parsed.length; k++) {
          const fresh = onlineById.get(parsed[k].id);
          // Kullanıcı düzenlemediyse eski (elle zamanlanmış) segmentler atılır
          if (fresh && !parsed[k].customized) parsed[k] = { ...fresh };
        }
        const existingIds = new Set(parsed.map((s) => s.id));
        const missingMockSongs = DEFAULT_SONGS.filter((s) => !existingIds.has(s.id));
        if (missingMockSongs.length > 0) {
          const merged = [...parsed, ...missingMockSongs];
          window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(merged));
          return merged;
        }
        window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    }

    const legacyCustom = window.localStorage.getItem(LEGACY_CUSTOM_KEY);
    if (legacyCustom) {
      const parsedCustom = JSON.parse(legacyCustom);
      if (Array.isArray(parsedCustom) && parsedCustom.length > 0) {
        const merged = [...DEFAULT_SONGS, ...parsedCustom];
        window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  } catch {
    // localStorage okuma hatası olursa varsayılan listeyi dön
  }
  return DEFAULT_SONGS;
}

function saveLibraryToStorage(songList) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(songList));
  } catch {
    // Kota hatası olursa sessizce geç
  }
}

export default function App() {
  const [songs, setSongs] = useState(loadInitialLibrary);
  const [songIndex, setSongIndex] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [streak, setStreak] = useState(0);
  const [solvedIds, setSolvedIds] = useState({});

  // Kütüphane Çekmecesi (Drawer) ve Segment Editörü Modal State'leri
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSong, setEditingSong] = useState(null);

  const [focusTrigger, setFocusTrigger] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const autoAdvanceTimerRef = useRef(null);

  const selectedSong = songs[songIndex] || songs[0];

  // Sözleri depoda olmayan şarkılar için LRCLIB'den segment çek
  const hasLocalSegments = Boolean(selectedSong?.segments?.length);
  const [remote, setRemote] = useState({ id: null, segments: [], status: 'idle' });
  const [lyricsAttempt, setLyricsAttempt] = useState(0);
  useEffect(() => {
    if (hasLocalSegments) return undefined;
    const controller = new AbortController();
    const id = selectedSong.id;
    setRemote({ id, segments: [], status: 'loading' });
    fetchSegments(selectedSong, { signal: controller.signal })
      .then((segs) => setRemote({ id, segments: segs, status: segs.length ? 'ready' : 'empty' }))
      .catch((err) => {
        if (err.name !== 'AbortError') setRemote({ id, segments: [], status: 'error' });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSong.id, hasLocalSegments, lyricsAttempt]);

  const rawSegments = hasLocalSegments
    ? selectedSong.segments
    : remote.id === selectedSong.id
    ? remote.segments
    : NO_SEGMENTS;
  const lyricsStatus = hasLocalSegments
    ? 'ready'
    : remote.id === selectedSong.id
    ? remote.status
    : 'loading';

  // Videoyla sözler arasında kayma varsa şarkı başına senkron ayarı
  const [offsets, setOffsets] = useState(loadOffsets);
  const offset = offsets[selectedSong.id] || 0;
  // Videonun başındaki sessizlik gibi ölçülmüş kayma şarkı verisinde gelir, kullanıcı ayarı onun üstüne eklenir
  const totalOffset = (selectedSong.lyricsOffset || 0) + offset;
  const segments = useMemo(
    () =>
      totalOffset
        ? rawSegments.map((seg) => ({
            ...seg,
            start: Math.max(0, seg.start + totalOffset),
            end: Math.max(0.5, seg.end + totalOffset),
          }))
        : rawSegments,
    [rawSegments, totalOffset]
  );
  const nudgeOffset = useCallback(
    (delta) => {
      setOffsets((prev) => {
        const nextVal = Math.round(((prev[selectedSong.id] || 0) + delta) * 100) / 100;
        const next = { ...prev, [selectedSong.id]: nextVal };
        try {
          window.localStorage.setItem(OFFSET_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Yoksay
        }
        return next;
      });
    },
    [selectedSong.id]
  );
  const activeSegment = segments[currentIndex] || segments[0];
  const nextSegment = segments[currentIndex + 1] || null;

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAutoAdvanceTimer();
  }, [clearAutoAdvanceTimer]);

  const handleSegmentEnd = useCallback(() => {
    setFocusTrigger((prev) => prev + 1);
  }, []);

  const {
    containerRef,
    isReady,
    isPlaying,
    hasStartedSession,
    currentTime,
    segmentProgress,
    isFallbackMode,
    isAdLikely,
    playSegment,
    pauseSegment,
    playbackRate,
    changePlaybackRate,
  } = useYouTubePlayer({
    videoId: selectedSong.videoId,
    activeSegment,
    nextSegmentStart: nextSegment?.start,
    onSegmentEnd: handleSegmentEnd,
  });

  // Sonraki Cümleye (veya Şarkı Bitince Otomatik Sıradaki Şarkıya) Geçiş
  const handleNextSegment = useCallback(() => {
    clearAutoAdvanceTimer();

    if (currentIndex + 1 < segments.length) {
      const nextIdx = currentIndex + 1;
      const nextSeg = segments[nextIdx];
      setCurrentIndex(nextIdx);
      setFeedback(null);
      playSegment(nextSeg);
    } else {
      pauseSegment();
      const nextSongIdx = (songIndex + 1) % songs.length;
      setSongIndex(nextSongIdx);
      setCurrentIndex(0);
      setFeedback(null);
    }
  }, [
    clearAutoAdvanceTimer,
    currentIndex,
    segments,
    songIndex,
    songs.length,
    playSegment,
    pauseSegment,
  ]);

  // Aktif cümleyi baştan (`start` saniyesinden) tekrar oynat
  const handleReplaySegment = useCallback(() => {
    clearAutoAdvanceTimer();
    playSegment(activeSegment);
    setFocusTrigger((prev) => prev + 1);
  }, [clearAutoAdvanceTimer, playSegment, activeSegment]);

  // Tüm harf kutucukları doğru doldurulduğunda kutular yeşile döner ve video otomatik devam eder
  const handleCompleteSegment = useCallback(() => {
    if (!activeSegment) return;
    pauseSegment();

    const uniqueKey = `${selectedSong.id}-${activeSegment.id}`;
    if (!solvedIds[uniqueKey]) {
      setStreak((prev) => prev + 1);
      setSolvedIds((prev) => ({ ...prev, [uniqueKey]: true }));
    }

    setFeedback({
      status: 'correct',
    });

    clearAutoAdvanceTimer();
    autoAdvanceTimerRef.current = setTimeout(() => {
      handleNextSegment();
    }, 850);
  }, [
    activeSegment,
    selectedSong.id,
    pauseSegment,
    solvedIds,
    clearAutoAdvanceTimer,
    handleNextSegment,
  ]);

  // Tüm harf kutucukları dolduğunda veya Enter'a basıldığında hatalıysa
  const handleWrongAttempt = useCallback(() => {
    setShakeKey((prev) => prev + 1);
    setStreak(0);
    setFeedback({
      status: 'incorrect',
    });
  }, []);

  // Pas Geç / Doğrusunu Gör
  const handleRevealAnswer = useCallback(() => {
    if (!activeSegment) return;
    clearAutoAdvanceTimer();
    pauseSegment();
    setStreak(0);
    setFeedback({
      status: 'skipped',
    });
  }, [activeSegment, clearAutoAdvanceTimer, pauseSegment]);

  // Kütüphane Aç / Kapat (Sabit referanslı useCallback)
  const handleOpenLibrary = useCallback(() => {
    setIsLibraryOpen(true);
  }, []);

  const handleCloseLibrary = useCallback(() => {
    setIsLibraryOpen(false);
  }, []);

  // Kütüphaneden şarkı seçildiğinde anında yükle ve çekmeceyi kapat
  const handleSelectSongIndex = useCallback(
    (idx) => {
      clearAutoAdvanceTimer();
      pauseSegment();
      setSongIndex(idx);
      setCurrentIndex(0);
      setFeedback(null);
      setIsLibraryOpen(false);
    },
    [clearAutoAdvanceTimer, pauseSegment]
  );

  // Şarkı Düzenleme veya Yeni Şarkı Kaydetme (localStorage kalıcılığı ile)
  const handleSaveSong = useCallback(
    (savedSong, isNew) => {
      clearAutoAdvanceTimer();
      pauseSegment();

      setSongs((prev) => {
        let updatedList;
        savedSong = { ...savedSong, customized: true };
        if (isNew) {
          updatedList = [...prev, savedSong];
          setSongIndex(prev.length);
        } else {
          updatedList = prev.map((s) =>
            s.id === savedSong.id ? savedSong : s
          );
        }
        saveLibraryToStorage(updatedList);
        return updatedList;
      });

      if (isNew) {
        setCurrentIndex(0);
        setFeedback(null);
      } else if (savedSong.id === selectedSong.id) {
        setCurrentIndex((prevIdx) =>
          Math.min(prevIdx, Math.max(0, savedSong.segments.length - 1))
        );
        setFeedback(null);
      }
    },
    [clearAutoAdvanceTimer, pauseSegment, selectedSong.id]
  );

  // Kütüphaneden Şarkı Silme (useCallback ile sarmalanmış)
  const handleDeleteSong = useCallback(
    (songIdToDelete) => {
      clearAutoAdvanceTimer();
      pauseSegment();

      setSongs((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((s) => s.id !== songIdToDelete);
        saveLibraryToStorage(filtered);
        setSongIndex((prevIdx) =>
          Math.max(0, Math.min(prevIdx, filtered.length - 1))
        );
        return filtered;
      });

      setCurrentIndex(0);
      setFeedback(null);
    },
    [clearAutoAdvanceTimer, pauseSegment]
  );

  // Varsayılan Kütüphaneyi Geri Yükleme
  const handleResetLibrary = useCallback(() => {
    clearAutoAdvanceTimer();
    pauseSegment();
    saveLibraryToStorage(DEFAULT_SONGS);
    setSongs(DEFAULT_SONGS);
    setSongIndex(0);
    setCurrentIndex(0);
    setFeedback(null);
  }, [clearAutoAdvanceTimer, pauseSegment]);

  // Çekmeceden bir şarkının "Düzenle" butonuna basıldığında
  const handleOpenEditSong = useCallback((songToEdit) => {
    setEditingSong(songToEdit);
    setIsLibraryOpen(false);
    setIsEditorOpen(true);
  }, []);

  // Aktif şarkıyı üst bardan düzenleme
  const handleEditCurrentSong = useCallback(() => {
    setEditingSong({ ...selectedSong, segments: rawSegments });
    setIsEditorOpen(true);
  }, [selectedSong, rawSegments]);

  // Çekmeceden "+ Yeni Şarkı Ekle" butonuna basıldığında
  const handleOpenCreateNewSong = useCallback(() => {
    setEditingSong(null);
    setIsLibraryOpen(false);
    setIsEditorOpen(true);
  }, []);

  const handleCloseEditor = useCallback(() => {
    setIsEditorOpen(false);
  }, []);

  const isSlow = playbackRate < 1;
  const [showVideo, setShowVideo] = useState(false);
  const accent = songAccent(selectedSong.id);
  const progressPct = segments.length ? ((currentIndex + 1) / segments.length) * 100 : 0;

  // Şarkının rengi tüm sayfanın zemini olur
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', accent);
  }, [accent]);

  return (
    <div className="flex min-h-screen flex-col">
      <HeaderStats
        streak={streak}
        totalSongs={songs.length}
        onOpenLibrary={handleOpenLibrary}
        onEditCurrentSong={handleEditCurrentSong}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6">
        <section className="grid items-end gap-6 pb-8 pt-2 md:grid-cols-[1fr_auto] md:pt-6">
          <div className="min-w-0 text-white">
            <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold">
              <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-ink">{selectedSong.artist}</span>
              {selectedSong.difficulty && (
                <span className="rounded-full border-2 border-ink bg-marker px-3 py-0.5 text-ink">{selectedSong.difficulty}</span>
              )}
            </p>
            <h1 className="m-0 text-[clamp(2.6rem,1.2rem+6vw,5.75rem)] font-extrabold leading-[0.92] tracking-[-0.035em] [text-wrap:balance] [text-shadow:4px_4px_0_var(--color-ink)]">
              {selectedSong.title}
            </h1>
          </div>

          <div className="min-w-[11rem] text-white md:text-right">
            <p className="m-0 text-sm font-semibold opacity-85">
              {segments.length > 0 ? 'Satır' : lyricsStatus === 'loading' ? 'Sözler indiriliyor' : 'Söz yok'}
            </p>
            <p className="m-0 text-4xl font-extrabold tabular-nums leading-none">
              {segments.length > 0 ? (
                <>
                  {currentIndex + 1}
                  <span className="text-xl opacity-70"> / {segments.length}</span>
                </>
              ) : (
                '…'
              )}
            </p>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-ink/30 md:ml-auto md:w-44">
              <div className="h-full rounded-full bg-marker transition-[width] duration-500" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </section>

        <div>
          <Player
            song={selectedSong}
            activeSegment={activeSegment}
            lyricsStatus={lyricsStatus}
            onRetryLyrics={() => setLyricsAttempt((n) => n + 1)}
            containerRef={containerRef}
            isReady={isReady}
            isPlaying={isPlaying}
            hasStartedSession={hasStartedSession}
            segmentProgress={segmentProgress}
            isFallbackMode={isFallbackMode}
            onPlaySegment={playSegment}
            onPauseSegment={pauseSegment}
            feedbackStatus={feedback?.status}
            showVideo={showVideo}
            isAdLikely={isAdLikely}
          />
        </div>

        <div className="mb-7 mt-6 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
          <button
            type="button"
            onClick={() => changePlaybackRate(isSlow ? 1 : 0.75)}
            aria-pressed={isSlow}
            className={`btn-pop rounded-full px-4 py-2 ${isSlow ? 'bg-marker text-ink' : 'bg-paper text-ink'}`}
          >
            🐢 Yavaş dinle {isSlow ? 'açık' : '0.75×'}
          </button>

          <button
            type="button"
            onClick={() => setShowVideo((v) => !v)}
            aria-pressed={showVideo}
            title="Söz videolarında cevap ekranda görünür"
            className={`btn-pop mr-auto rounded-full px-4 py-2 ${showVideo ? 'bg-marker text-ink' : 'bg-paper text-ink'}`}
          >
            {showVideo ? '🙈 Videoyu gizle' : '👀 Videoyu göster (ipucu)'}
          </button>

          <div
            className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-paper p-1 shadow-hard-sm"
            title="Sözler videodan önce ya da sonra geliyorsa kaydır"
          >
            <span className="px-2 text-ink-soft">Senkron</span>
            <button type="button" onClick={() => nudgeOffset(-0.25)} className="grid h-7 w-7 place-items-center rounded-full bg-ink text-paper hover:bg-ink-soft" aria-label="Sözleri 0.25 saniye erkene al">
              −
            </button>
            <span className="w-16 text-center tabular-nums">
              {offset > 0 ? '+' : ''}
              {offset.toFixed(2)} sn
            </span>
            <button type="button" onClick={() => nudgeOffset(0.25)} className="grid h-7 w-7 place-items-center rounded-full bg-ink text-paper hover:bg-ink-soft" aria-label="Sözleri 0.25 saniye geciktir">
              +
            </button>
          </div>
        </div>

        <LyricInput
          activeSegment={activeSegment}
          onCompleteSegment={handleCompleteSegment}
          onWrongAttempt={handleWrongAttempt}
          onNextSegment={handleNextSegment}
          onReplaySegment={handleReplaySegment}
          onRevealAnswer={handleRevealAnswer}
          feedback={feedback}
          isPlaying={isPlaying}
          hasStartedSession={hasStartedSession}
          focusTrigger={focusTrigger}
          shakeKey={shakeKey}
        />
      </main>

      <footer className="px-4 py-6 text-center text-xs font-semibold text-white/80">
        Senkron sözler <a href="https://lrclib.net" target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-2">LRCLIB</a>'den alınır ve depoda saklanmaz. Videolar YouTube'a aittir.
      </footer>

      {/* Sağ Taraf Şarkı Kütüphanesi Çekmecesi (React.memo & GPU translate-x ile 60 FPS) */}
      <SongLibraryDrawer
        isOpen={isLibraryOpen}
        onClose={handleCloseLibrary}
        songs={songs}
        selectedSongId={selectedSong.id}
        onSelectSong={handleSelectSongIndex}
        onEditSong={handleOpenEditSong}
        onDeleteSong={handleDeleteSong}
        onCreateNewSong={handleOpenCreateNewSong}
        onResetLibrary={handleResetLibrary}
      />

      {/* Şarkı & Segment Editörü Modalı (Yalnızca açıkken currentTime alır) */}
      <SegmentEditorModal
        isOpen={isEditorOpen}
        onClose={handleCloseEditor}
        initialSong={editingSong}
        currentTime={isEditorOpen ? currentTime : 0}
        onSaveSong={handleSaveSong}
        onPreviewSegment={playSegment}
      />
    </div>
  );
}
