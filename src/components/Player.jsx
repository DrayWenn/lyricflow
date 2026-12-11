import React from 'react';
import { Play, Volume2 } from 'lucide-react';

/**
 * Plak kapağı gibi çerçevelenmiş video. Arkasından çalarken dönen bir plak çıkar.
 */
export function Player({
  song,
  activeSegment,
  lyricsStatus,
  onRetryLyrics,
  containerRef,
  isReady,
  isPlaying,
  hasStartedSession,
  segmentProgress,
  isFallbackMode,
  onPlaySegment,
  onPauseSegment,
  feedbackStatus,
  showVideo,
  isAdLikely,
}) {
  const progressColor =
    feedbackStatus === 'correct' ? 'bg-ok' : feedbackStatus === 'incorrect' ? 'bg-pencil' : 'bg-marker';

  const waitingForLyrics = lyricsStatus === 'loading';
  const lyricsMissing = lyricsStatus === 'empty';
  const lyricsFailed = lyricsStatus === 'error';
  const thumb = `https://img.youtube.com/vi/${song.videoId}/hqdefault.jpg`;

  return (
    <div className="relative">
      <figure className="relative m-0 overflow-hidden rounded-2xl border-[3px] border-ink bg-ink shadow-hard-lg">
        <div className="relative aspect-video w-full select-none">
          <div ref={containerRef} className={`h-full w-full ${isAdLikely ? '' : 'pointer-events-none'}`} />

          {isFallbackMode && hasStartedSession && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper text-center">
              <Volume2 className={`h-9 w-9 ${isPlaying ? 'text-pencil' : 'text-ink'}`} strokeWidth={2} />
              <p className="text-sm font-bold">Video açılamadı, satırı tarayıcının sesi okuyor</p>
            </div>
          )}

          {/* Söz videolarında cevap ekranda yazar: dikte sırasında görüntü gizlenir, yalnızca ses çalar */}
          {hasStartedSession && !showVideo && !isFallbackMode && !isAdLikely && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center gap-[6%] overflow-hidden"
              style={{ background: 'var(--accent)' }}
            >
              <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgb(0_0_0/0.5)_1px,transparent_1.5px)] [background-size:8px_8px]" />
              <div className={`vinyl relative aspect-square h-[72%] border-[3px] border-ink shadow-[6px_6px_0_0_var(--color-ink)] ${isPlaying ? 'is-spinning' : ''}`}>
                <span
                  className="absolute left-1/2 top-1/2 h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-marker"
                />
                <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-paper" />
              </div>
              <div className="relative hidden max-w-[40%] text-white sm:block">
                <p className="m-0 text-xs font-extrabold uppercase tracking-[0.2em] opacity-80">
                  {isPlaying ? 'Çalıyor' : 'Hazır'}
                </p>
                <p className="m-0 mt-1 text-[clamp(1.4rem,3.2vw,2.6rem)] font-extrabold leading-none [text-shadow:3px_3px_0_var(--color-ink)]">
                  {isPlaying ? 'Dinle…' : 'Tıkla, tekrar çal'}
                </p>
                <span className={`eq mt-4 inline-flex h-6 items-end gap-1 ${isPlaying ? '' : 'opacity-40 [&>span]:[animation-play-state:paused]'}`}>
                  <span /><span /><span /><span /><span />
                </span>
              </div>
            </div>
          )}

          {isAdLikely && hasStartedSession && !isFallbackMode && (
            <p
              role="status"
              className="pointer-events-none absolute left-3 top-3 z-10 m-0 max-w-[75%] rounded-full border-2 border-ink bg-marker px-3 py-1 text-xs font-bold text-ink shadow-hard-sm sm:text-sm"
            >
              Reklam oynuyor · “Atla” çıkınca bas, satır sonra kendiliğinden başlar
            </p>
          )}

          {hasStartedSession && !isAdLikely && (
            <button
              type="button"
              aria-label={isPlaying ? 'Duraklat' : 'Satırı tekrar dinle'}
              onClick={() => (isPlaying ? onPauseSegment() : onPlaySegment(activeSegment))}
              className="absolute inset-0"
            />
          )}

          {!hasStartedSession && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-cover bg-center p-4" style={{ backgroundImage: `linear-gradient(rgb(23 20 15 / 0.55), rgb(23 20 15 / 0.7)), url(${thumb})` }}>
              {lyricsFailed ? (
                <div className="max-w-xs rounded-2xl border-2 border-ink bg-paper p-5 text-center shadow-hard">
                  <p className="text-sm font-semibold text-pencil">Sözlere şu an ulaşılamadı. Bağlantını kontrol edip tekrar dene.</p>
                  <button type="button" onClick={onRetryLyrics} className="btn-pop mt-3 rounded-full bg-marker px-4 py-2 text-sm font-bold">
                    Tekrar dene
                  </button>
                </div>
              ) : lyricsMissing ? (
                <p className="max-w-xs rounded-2xl border-2 border-ink bg-paper p-5 text-center text-sm font-semibold text-pencil shadow-hard">
                  Bu şarkının senkron sözleri bulunamadı. Kütüphaneden başka bir şarkı seç.
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!isReady || waitingForLyrics || !activeSegment}
                    onClick={() => onPlaySegment(activeSegment)}
                    aria-label="Başlat ve dinle"
                    className="btn-pop grid h-20 w-20 place-items-center rounded-full bg-marker text-ink disabled:cursor-wait disabled:opacity-60 sm:h-24 sm:w-24"
                  >
                    <Play className="ml-1 h-9 w-9 fill-current" />
                  </button>
                  <span className="rounded-full border-2 border-ink bg-paper px-4 py-1.5 text-sm font-bold">
                    {waitingForLyrics ? 'Sözler indiriliyor…' : isReady ? 'Başlat ve dinle' : 'Video hazırlanıyor…'}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="h-2 w-full border-t-[3px] border-ink bg-ink" aria-hidden="true">
          <div className={`h-full ${progressColor} transition-[width] duration-75`} style={{ width: `${segmentProgress}%` }} />
        </div>
      </figure>
    </div>
  );
}
