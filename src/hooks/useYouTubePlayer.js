import { useEffect, useRef, useState, useCallback } from 'react';

let ytApiPromise = null;

/**
 * YouTube IFrame API scriptini güvenli ve tekil (singleton) olarak yükler.
 * React 18 StrictMode çift-mount veya yarış durumlarında (race condition)
 * mükerrer script eklenmesini ve callback ezilmesini önler.
 */
function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window nesnesi bulunamadı'));
  }

  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }

  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') {
        previousCallback();
      }
      resolve(window.YT);
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API yüklenemedi.'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

/**
 * YouTube IFrame Player API yönetimini ve milisaniye hassasiyetli segment takibini
 * üstlenen custom React hook'u.
 *
 * @param {Object} options
 * @param {string} options.videoId - YouTube Video ID
 * @param {Object} options.activeSegment - Aktif segment ({ id, start, end, text })
 * @param {Function} options.onSegmentEnd - Segmentin `end` saniyesine ulaşıldığında tetiklenir
 */
// Şarkıcının son heceyi yutmaması için eklenen ses kuyruk payı (saniye)
const AUDIO_TAIL_BUFFER = 0.38;
// Seek işleminde ilk harfin yutulmaması için erken başlama payı (saniye)
const AUDIO_LEAD_IN = 0.12;

export function useYouTubePlayer({
  videoId,
  activeSegment,
  nextSegmentStart,
  onSegmentEnd,
}) {
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const rafIdRef = useRef(null);
  const fallbackTimerRef = useRef(null);
  // Reklam / uzun takılma bekçisi: oynatma istendiği hâlde videonun süresi ilerlemiyorsa
  const stallTimerRef = useRef(null);

  // Stale closure sorunlarını önlemek için güncel değerleri ref'lerde tutuyoruz
  const activeSegmentRef = useRef(activeSegment);
  const nextSegmentStartRef = useRef(nextSegmentStart);
  const onSegmentEndRef = useRef(onSegmentEnd);
  const hasEndedSegmentRef = useRef(false);
  const lastStateUpdateRef = useRef(0);
  const liveTimeRef = useRef(activeSegment?.start ?? 0);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedSession, setHasStartedSession] = useState(false);
  const [currentTime, setCurrentTime] = useState(activeSegment?.start ?? 0);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [playerError, setPlayerError] = useState(null);
  const [isFallbackMode, setIsFallbackMode] = useState(false);
  // YouTube reklam gösteriyor (ya da video uzun süre takıldı): kullanıcı "Atla"ya basabilsin diye görüntü açılır
  const [isAdLikely, setIsAdLikely] = useState(false);

  useEffect(() => {
    activeSegmentRef.current = activeSegment;
    nextSegmentStartRef.current = nextSegmentStart;
    hasEndedSegmentRef.current = false;
    if (activeSegment && !isPlaying) {
      setCurrentTime(activeSegment.start);
    }
  }, [activeSegment, nextSegmentStart]);

  useEffect(() => {
    onSegmentEndRef.current = onSegmentEnd;
  }, [onSegmentEnd]);

  const stopStallWatch = useCallback(() => {
    if (stallTimerRef.current !== null) {
      clearInterval(stallTimerRef.current);
      stallTimerRef.current = null;
    }
    setIsAdLikely(false);
  }, []);

  /**
   * Oynatma istendikten sonra video süresi 1,5 sn boyunca ilerlemezse reklam (veya takılma) var sayılır.
   * Süre yeniden ilerlemeye başlayınca bayrak kalkar; reklam sonrası video yanlış yerdeyse satırın başına sarılır.
   */
  const startStallWatch = useCallback((seg) => {
    if (stallTimerRef.current !== null) clearInterval(stallTimerRef.current);
    setIsAdLikely(false);
    let lastTime = null;
    let stalledSince = performance.now();
    let flagged = false;

    stallTimerRef.current = setInterval(() => {
      const player = playerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      if (hasEndedSegmentRef.current) {
        clearInterval(stallTimerRef.current);
        stallTimerRef.current = null;
        setIsAdLikely(false);
        return;
      }
      const now = player.getCurrentTime();
      if (typeof now !== 'number' || Number.isNaN(now)) return;

      const advanced = lastTime !== null && Math.abs(now - lastTime) > 0.04;
      lastTime = now;

      if (!advanced) {
        if (!flagged && performance.now() - stalledSince > 1500) {
          flagged = true;
          setIsAdLikely(true);
        }
        return;
      }

      stalledSince = performance.now();
      if (flagged) {
        flagged = false;
        setIsAdLikely(false);
        // Reklamdan sonra video baştan ya da başka yerden başlamış olabilir
        const current = activeSegmentRef.current || seg;
        if (current && (now < current.start - 1.5 || now > current.end + 1.5)) {
          try {
            player.seekTo(Math.max(0, current.start - AUDIO_LEAD_IN), true);
          } catch {
            // Yoksay
          }
        }
      }
    }, 250);
  }, []);

  const stopTrackingLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      cancelAnimationFrame(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  /**
   * requestAnimationFrame ile aktif segmentin zamanını hassas takip eder.
   * `end` saniyesine ulaşıldığı an videoyu duraklatır (`pauseVideo`) ve
   * `onSegmentEnd` callback'ini çağırır.
   */
  const startTrackingLoop = useCallback(() => {
    stopTrackingLoop();

    const tick = () => {
      const player = playerRef.current;
      const seg = activeSegmentRef.current;

      if (!player || typeof player.getCurrentTime !== 'function' || !seg) {
        return;
      }

      const now = player.getCurrentTime();
      if (typeof now === 'number' && !Number.isNaN(now)) {
        liveTimeRef.current = now;

        // Son kelimenin yutulmaması için kuyruk payı (tail buffer) ekle,
        // ancak bir sonraki cümlenin başlangıcına taşmasını engelle (smart clamp).
        const nextStart = nextSegmentStartRef.current;
        const paddedEnd = seg.end + AUDIO_TAIL_BUFFER;
        const effectiveEnd =
          typeof nextStart === 'number' && nextStart > seg.end
            ? Math.min(paddedEnd, Math.max(seg.end, nextStart - 0.05))
            : paddedEnd;

        if (now >= effectiveEnd && !hasEndedSegmentRef.current) {
          hasEndedSegmentRef.current = true;
          stopTrackingLoop();
          stopStallWatch();
          try {
            player.pauseVideo();
          } catch {
            // Player hazır değilse sessizce geç
          }
          setIsPlaying(false);
          setCurrentTime(seg.end);
          onSegmentEndRef.current?.(seg);
          return;
        }

        // React state güncellemesini ~100ms'de bir sınırla (60 FPS rAF döngüsünde gereksiz re-render fırtınasını önler)
        const perfNow = performance.now();
        if (perfNow - lastStateUpdateRef.current >= 100) {
          lastStateUpdateRef.current = perfNow;
          setCurrentTime(now);
        }
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [stopTrackingLoop, stopStallWatch]);

  // YouTube Player kurulumu ve temizliği (Memory leak & StrictMode korumalı)
  useEffect(() => {
    let isMounted = true;
    setPlayerError(null);
    setIsReady(false);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!isMounted || !containerRef.current) return;

        // Container içinde YouTube'un kendi oluşturacağı iframe için alt bir mount node oluşturuyoruz
        // Böylece React DOM reconciliation ile YouTube'un DOM manipülasyonu çakışmaz.
        containerRef.current.innerHTML = '';
        const mountElement = document.createElement('div');
        containerRef.current.appendChild(mountElement);

        const initialStart = Math.floor(activeSegmentRef.current?.start ?? 0);

        const playerInstance = new YT.Player(mountElement, {
          width: '100%',
          height: '100%',
          videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            cc_load_policy: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: initialStart,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (!isMounted) return;
              playerRef.current = event.target;
              setIsReady(true);
              try {
                event.target.unloadModule?.('captions');
                event.target.unloadModule?.('cc');
              } catch {
                // Altyazı modülü yoksa yoksay
              }
              const seg = activeSegmentRef.current;
              if (seg) {
                try {
                  event.target.seekTo(seg.start, true);
                  event.target.pauseVideo();
                } catch {
                  // İlk yüklemede seek hatası olursa yoksay
                }
              }
            },
            onStateChange: (event) => {
              if (!isMounted) return;
              const YTState = window.YT?.PlayerState;
              if (!YTState) return;

              if (event.data === YTState.PLAYING) {
                try {
                  event.target.unloadModule?.('captions');
                  event.target.unloadModule?.('cc');
                } catch {
                  // Yoksay
                }
                setIsPlaying(true);
                startTrackingLoop();
              } else if (
                event.data === YTState.PAUSED ||
                event.data === YTState.ENDED ||
                event.data === YTState.CUED
              ) {
                setIsPlaying(false);
                stopTrackingLoop();
              }
            },
            onError: (event) => {
              if (!isMounted) return;
              stopTrackingLoop();
              setIsPlaying(false);
              setIsFallbackMode(true);
              setIsReady(true);
              setPlayerError(
                `YouTube gömülü oynatıcı kısıtlaması (Kod: ${event.data}). Dahili sesli dikte motoru devreye alındı.`
              );
            },
          },
        });
      })
      .catch(() => {
        if (!isMounted) return;
        // Çevrimdışı veya reklam engelleyici durumunda yedek sesli motoru hazırla
        setIsFallbackMode(true);
        setIsReady(true);
        setPlayerError(
          'YouTube API erişimi engellendi. Dahili sesli dikte simülasyonu aktif.'
        );
      });

    return () => {
      isMounted = false;
      stopTrackingLoop();
      if (stallTimerRef.current !== null) {
        clearInterval(stallTimerRef.current);
        stallTimerRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Unmount sırasında güvenli temizlik
        }
        playerRef.current = null;
      }
    };
  }, [videoId, startTrackingLoop, stopTrackingLoop]);

  /**
   * Yedek (Fallback) Mod: YouTube embed kısıtlaması yaşanırsa
   * segmentin süresini gerçek zamanlı simüle eder ve Web Speech API ile cümleyi okur.
   */
  const playFallbackSegment = useCallback(
    (seg) => {
      stopTrackingLoop();
      setIsPlaying(true);
      hasEndedSegmentRef.current = false;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(seg.text);
        utterance.lang = 'en-US';
        utterance.rate = playbackRate === 0.75 ? 0.75 : 0.95;
        window.speechSynthesis.speak(utterance);
      }

      const durationMs = ((seg.end - seg.start) / playbackRate) * 1000;
      const startPerf = performance.now();

      const step = (nowPerf) => {
        const elapsed = nowPerf - startPerf;
        const ratio = Math.min(1, elapsed / Math.max(durationMs, 300));
        const simulatedTime = seg.start + ratio * (seg.end - seg.start);
        setCurrentTime(simulatedTime);

        if (ratio >= 1 && !hasEndedSegmentRef.current) {
          hasEndedSegmentRef.current = true;
          stopTrackingLoop();
          setIsPlaying(false);
          setCurrentTime(seg.end);
          onSegmentEndRef.current?.(seg);
          return;
        }

        fallbackTimerRef.current = requestAnimationFrame(step);
      };

      fallbackTimerRef.current = requestAnimationFrame(step);
    },
    [playbackRate, stopTrackingLoop]
  );

  /**
   * Belirtilen (veya aktif olan) segmenti `start` saniyesine sarıp oynatır.
   * Segmentin `end` saniyesine gelindiğinde otomatik durur.
   */
  const playSegment = useCallback(
    (customSegment) => {
      const seg = customSegment || activeSegmentRef.current;
      if (!seg) return;

      activeSegmentRef.current = seg;
      hasEndedSegmentRef.current = false;
      setHasStartedSession(true);
      setCurrentTime(seg.start);

      if (isFallbackMode || !playerRef.current) {
        playFallbackSegment(seg);
        return;
      }

      try {
        const seekTarget = Math.max(0, seg.start - AUDIO_LEAD_IN);
        playerRef.current.seekTo(seekTarget, true);
        playerRef.current.playVideo();
        startStallWatch(seg);
      } catch {
        playFallbackSegment(seg);
      }
    },
    [isFallbackMode, playFallbackSegment, startStallWatch]
  );

  /**
   * Videoyu duraklatır.
   */
  const pauseSegment = useCallback(() => {
    stopTrackingLoop();
    stopStallWatch();
    setIsPlaying(false);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (playerRef.current && typeof playerRef.current.pauseVideo === 'function') {
      try {
        playerRef.current.pauseVideo();
      } catch {
        // Yoksay
      }
    }
  }, [stopTrackingLoop, stopStallWatch]);

  /**
   * Oynatma hızını (örn. 1x veya 0.75x yavaş dinleme) günceller.
   */
  const changePlaybackRate = useCallback((rate) => {
    setPlaybackRateState(rate);
    if (
      playerRef.current &&
      typeof playerRef.current.setPlaybackRate === 'function'
    ) {
      try {
        playerRef.current.setPlaybackRate(rate);
      } catch {
        // Yoksay
      }
    }
  }, []);

  // Aktif segment içindeki yüzdelik ilerleme (0 - 100)
  const segmentDuration = activeSegment
    ? Math.max(0.1, activeSegment.end - activeSegment.start)
    : 1;
  const rawProgress = activeSegment
    ? ((currentTime - activeSegment.start) / segmentDuration) * 100
    : 0;
  const segmentProgress = Math.max(0, Math.min(100, rawProgress));

  return {
    containerRef,
    isReady,
    isPlaying,
    hasStartedSession,
    currentTime,
    segmentProgress,
    playbackRate,
    playerError,
    isFallbackMode,
    setIsFallbackMode,
    isAdLikely,
    playSegment,
    pauseSegment,
    changePlaybackRate,
  };
}

