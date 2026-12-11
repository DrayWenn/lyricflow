import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { RotateCcw, SkipForward, ArrowRight } from 'lucide-react';

/**
 * Harf kutucukları (segmented letter-box) bileşeni.
 * - Yazarken harfler nötr kalır (anlık kırmızı/yeşil olmaz, sadece aktif kutu parlar).
 * - Kontrol yalnızca tüm harfler doldurulduğunda veya Enter'a basıldığında yapılır.
 * - Yanlışsa kutular topluca sallanır (shake) ve hatalı kutular kırmızı işaretlenir;
 *   doğru cevap yalnızca "Pas Geç / Doğrusunu Gör" butonuna basılırsa açılır.
 * - Doğruysa tüm kutular yeşile döner ve video otomatik devam eder.
 */
export const LyricInput = memo(function LyricInput({
  activeSegment,
  onCompleteSegment,
  onWrongAttempt,
  onNextSegment,
  onReplaySegment,
  onRevealAnswer,
  feedback,
  isPlaying,
  hasStartedSession,
  focusTrigger,
  shakeKey,
}) {
  const inputRefs = useRef([]);

  const isResolved =
    feedback?.status === 'correct' || feedback?.status === 'skipped';

  // Hedef cümleyi kelimelere ve düzenlenebilir harf yuvalarına (slots) ayır
  const { wordGroups, flatSlots } = useMemo(() => {
    const rawText = activeSegment?.text || '';
    const words = rawText.trim().split(/\s+/).filter(Boolean);
    const slots = [];
    const groups = [];

    words.forEach((word, wordIdx) => {
      const chars = [];
      for (let i = 0; i < word.length; i++) {
        const ch = word[i];
        if (/[a-zA-Z0-9]/.test(ch)) {
          const slotIndex = slots.length;
          const slotObj = {
            type: 'letter',
            slotIndex,
            expectedChar: ch.toUpperCase(),
            wordIdx,
          };
          slots.push(slotObj);
          chars.push(slotObj);
        } else {
          chars.push({
            type: 'punctuation',
            char: ch,
            wordIdx,
          });
        }
      }
      groups.push({ wordIdx, items: chars });
    });

    return { wordGroups: groups, flatSlots: slots };
  }, [activeSegment?.text]);

  const totalSlots = flatSlots.length;

  const [letters, setLetters] = useState(() => Array(totalSlots).fill(''));
  const [activeSlot, setActiveSlot] = useState(0);
  // Yalnızca toplu kontrol (tüm harfler bittiğinde veya Enter'a basıldığında) sonrası hatalı kutuları tutar
  const [wrongSlotMap, setWrongSlotMap] = useState({});

  // Yeni segmente geçildiğinde kutucukları sıfırla
  useEffect(() => {
    setLetters(Array(totalSlots).fill(''));
    setActiveSlot(0);
    setWrongSlotMap({});
    inputRefs.current = inputRefs.current.slice(0, totalSlots);
  }, [activeSegment?.id, totalSlots]);

  // "Pas Geç / Doğrusunu Gör" tıklandığında doğru harfleri göster
  useEffect(() => {
    if (feedback?.status === 'skipped' || feedback?.status === 'correct') {
      setLetters(flatSlots.map((s) => s.expectedChar));
      setWrongSlotMap({});
    }
  }, [feedback?.status, flatSlots]);

  // Belirli bir kutucuğa odaklanma yardımcısı
  const focusSlot = useCallback(
    (index) => {
      if (totalSlots === 0) return;
      const clamped = Math.max(0, Math.min(totalSlots - 1, index));
      setActiveSlot(clamped);
      requestAnimationFrame(() => {
        inputRefs.current[clamped]?.focus();
      });
    },
    [totalSlots]
  );

  // Video durduğunda veya segment değiştiğinde ilk boş kutucuğa otomatik odaklan
  useEffect(() => {
    if (!isPlaying && hasStartedSession && !isResolved && totalSlots > 0) {
      const timer = setTimeout(() => {
        const firstEmpty = letters.findIndex((ch) => ch === '');
        const targetIdx = firstEmpty !== -1 ? firstEmpty : 0;
        focusSlot(targetIdx);
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, hasStartedSession, isResolved, focusTrigger, activeSegment?.id, totalSlots]);

  // Çözüldükten sonra Enter tuşu ile sonraki cümleye geçiş
  useEffect(() => {
    if (!isResolved) return;
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onNextSegment();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isResolved, onNextSegment]);

  // Tüm cümleyi kontrol eden fonksiyon (yalnızca tüm kutular dolduğunda veya Enter'a basıldığında çağrılır)
  const evaluateAllSlots = useCallback(
    (currentLetters) => {
      if (totalSlots === 0 || isResolved) return;

      const isAllCorrect = currentLetters.every(
        (ch, idx) => ch === flatSlots[idx].expectedChar
      );

      if (isAllCorrect) {
        setWrongSlotMap({});
        onCompleteSegment();
      } else {
        const nextWrongMap = {};
        let firstWrongIdx = -1;

        currentLetters.forEach((ch, idx) => {
          if (ch !== flatSlots[idx].expectedChar) {
            nextWrongMap[idx] = true;
            if (firstWrongIdx === -1) {
              firstWrongIdx = idx;
            }
          }
        });

        setWrongSlotMap(nextWrongMap);
        onWrongAttempt();

        if (firstWrongIdx !== -1) {
          setTimeout(() => focusSlot(firstWrongIdx), 100);
        }
      }
    },
    [totalSlots, isResolved, flatSlots, onCompleteSegment, onWrongAttempt, focusSlot]
  );

  // Harf girişi: Yazarken nötr kalır, sadece tüm harfler dolduğunda kontrolü tetikler
  const applyCharAtSlot = useCallback(
    (slotIndex, rawChar) => {
      if (isResolved || !/^[a-zA-Z0-9]$/.test(rawChar)) return;

      const upperChar = rawChar.toUpperCase();
      const nextLetters = [...letters];
      nextLetters[slotIndex] = upperChar;
      setLetters(nextLetters);

      // Kullanıcı o kutuyu değiştirdiği an o kutunun önceki kırmızı işaretini kaldır (nötr yap)
      if (wrongSlotMap[slotIndex]) {
        setWrongSlotMap((prev) => {
          const copy = { ...prev };
          delete copy[slotIndex];
          return copy;
        });
      }

      // Bir sonraki kutucuğa otomatik odaklan
      if (slotIndex + 1 < totalSlots) {
        focusSlot(slotIndex + 1);
      }

      // Tüm harfler doldurulduysa kontrolü başlat
      const isAllFilled = nextLetters.every((ch) => ch !== '');
      if (isAllFilled) {
        evaluateAllSlots(nextLetters);
      }
    },
    [isResolved, letters, wrongSlotMap, totalSlots, focusSlot, evaluateAllSlots]
  );

  const handleKeyDown = (e, slotIndex) => {
    if (isResolved) {
      if (e.key === 'Enter') {
        e.preventDefault();
        onNextSegment();
      }
      return;
    }

    // Enter'a basıldığında mevcut durumu kontrol et
    if (e.key === 'Enter') {
      e.preventDefault();
      evaluateAllSlots(letters);
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
      e.preventDefault();
      onReplaySegment();
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (slotIndex > 0) focusSlot(slotIndex - 1);
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (slotIndex < totalSlots - 1) focusSlot(slotIndex + 1);
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      const nextLetters = [...letters];
      if (nextLetters[slotIndex] !== '') {
        nextLetters[slotIndex] = '';
        setLetters(nextLetters);
        if (wrongSlotMap[slotIndex]) {
          setWrongSlotMap((prev) => {
            const copy = { ...prev };
            delete copy[slotIndex];
            return copy;
          });
        }
      } else if (slotIndex > 0) {
        nextLetters[slotIndex - 1] = '';
        setLetters(nextLetters);
        if (wrongSlotMap[slotIndex - 1]) {
          setWrongSlotMap((prev) => {
            const copy = { ...prev };
            delete copy[slotIndex - 1];
            return copy;
          });
        }
        focusSlot(slotIndex - 1);
      }
      return;
    }

    if (e.key === 'Delete') {
      e.preventDefault();
      const nextLetters = [...letters];
      nextLetters[slotIndex] = '';
      setLetters(nextLetters);
      if (wrongSlotMap[slotIndex]) {
        setWrongSlotMap((prev) => {
          const copy = { ...prev };
          delete copy[slotIndex];
          return copy;
        });
      }
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (/^[a-zA-Z0-9]$/.test(e.key)) {
        e.preventDefault();
        applyCharAtSlot(slotIndex, e.key);
      } else {
        e.preventDefault();
      }
    }
  };

  const handleChange = (e, slotIndex) => {
    const val = e.target.value;
    if (!val) return;
    const lastChar = val.slice(-1);
    if (/^[a-zA-Z0-9]$/.test(lastChar)) {
      applyCharAtSlot(slotIndex, lastChar);
    }
  };

  const status = feedback?.status;
  const isIncorrect = status === 'incorrect' && shakeKey > 0;
  let slotCounter = 0;

  return (
    <div className="flex w-full flex-col items-center">
      <div
        key={shakeKey}
        className={`relative w-full rounded-3xl border-[3px] border-ink px-3 py-7 shadow-hard-lg transition-colors duration-300 sm:px-8 sm:py-9 ${
          status === 'correct' ? 'bg-ok-soft' : isIncorrect ? 'animate-shake bg-pencil-soft' : 'bg-paper'
        }`}
      >
        {status === 'correct' && <Burst />}

        <span className="absolute -top-4 left-6 rounded-full border-2 border-ink bg-marker px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider">
          Dinle · yaz
        </span>

        {totalSlots === 0 ? (
          <p className="py-3 text-center text-sm font-semibold text-ink-soft">Satır bekleniyor…</p>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-x-5 gap-y-5 sm:gap-x-7">
            {wordGroups.map((group) => (
              <div key={group.wordIdx} className="relative inline-flex items-end gap-1">
                {group.items.map((item, itemIdx) => {
                  if (item.type === 'punctuation') {
                    return (
                      <span key={`punct-${itemIdx}`} className="select-none self-end pb-1 text-2xl font-extrabold text-ink-soft">
                        {item.char}
                      </span>
                    );
                  }

                  const { slotIndex } = item;
                  const order = slotCounter++;
                  const char = letters[slotIndex] || '';
                  const isFocused = activeSlot === slotIndex && !isResolved;
                  const isMarkedWrong = Boolean(wrongSlotMap[slotIndex]) && !isResolved;

                  const stateClass =
                    status === 'correct'
                      ? 'cell-ok bg-ok text-white'
                      : status === 'skipped'
                      ? 'bg-paper-2 text-ink-soft'
                      : isMarkedWrong
                      ? 'bg-pencil text-white'
                      : isFocused
                      ? 'key-focus bg-marker text-ink'
                      : char
                      ? 'key-filled bg-card text-ink'
                      : 'bg-card text-ink hover:bg-paper-2';

                  return (
                    <input
                      key={`slot-${slotIndex}`}
                      ref={(el) => {
                        inputRefs.current[slotIndex] = el;
                      }}
                      type="text"
                      inputMode="text"
                      maxLength={1}
                      value={char}
                      readOnly={isResolved}
                      onFocus={() => setActiveSlot(slotIndex)}
                      onKeyDown={(e) => handleKeyDown(e, slotIndex)}
                      onChange={(e) => handleChange(e, slotIndex)}
                      aria-label={`Kelime ${group.wordIdx + 1}, harf ${slotIndex + 1}`}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck="false"
                      style={{ '--i': order }}
                      className={`key h-12 w-9 text-center text-xl font-extrabold uppercase caret-transparent select-none focus:outline-none sm:h-14 sm:w-11 sm:text-2xl ${stateClass}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <p
        className="mt-5 min-h-6 rounded-full bg-ink/25 px-4 py-1 text-center text-sm font-bold text-white"
        aria-live="polite"
      >
        {status === 'correct'
          ? 'Harika! Sıradaki satıra geçiliyor.'
          : isIncorrect
          ? 'Kırmızı harfleri düzelt, sonra Enter.'
          : status === 'skipped'
          ? 'Doğrusu bu. Enter ile devam et.'
          : 'Enter kontrol eder · Ctrl + Boşluk tekrar çalar'}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm font-bold">
        <button type="button" onClick={onReplaySegment} className="btn-pop inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5">
          <RotateCcw className={`h-4 w-4 ${isPlaying ? 'animate-spin [animation-duration:1.4s]' : ''}`} strokeWidth={2.5} />
          Tekrar dinle
        </button>

        {!isResolved ? (
          <button type="button" onClick={onRevealAnswer} className="btn-pop inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-paper">
            <SkipForward className="h-4 w-4" strokeWidth={2.5} />
            Pas geç
          </button>
        ) : (
          <button type="button" onClick={onNextSegment} className="btn-pop inline-flex items-center gap-2 rounded-full bg-marker px-6 py-2.5 text-ink">
            Sonraki satır
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
});

// Doğru satırda kartın ortasından fırlayan kâğıt konfeti
const CONFETTI_COLORS = ['#ffd23f', '#e2402b', '#2c4bd6', '#138a5c', '#ffffff', '#b8326a'];
const PIECES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
  const dist = 120 + ((i * 37) % 90);
  return {
    x: Math.round(Math.cos(angle) * dist * 1.6),
    y: Math.round(Math.sin(angle) * dist - 40),
    r: (i % 2 ? 1 : -1) * (180 + ((i * 53) % 360)),
    c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  };
});

function Burst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="confetti"
          style={{ '--x': `${p.x}px`, '--y': `${p.y}px`, '--r': `${p.r}deg`, background: p.c }}
        />
      ))}
    </div>
  );
}
