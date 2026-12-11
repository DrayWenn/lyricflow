/**
 * Senkron şarkı sözlerini LRCLIB'den (https://lrclib.net, ücretsiz ve açık API) çeker
 * ve dikte segmentlerine dönüştürür.
 *
 * Sözler bu depoda saklanmaz; tarayıcı her şarkıyı ilk açtığında bir kez indirir
 * ve kullanıcının kendi localStorage'ında önbelleğe alır.
 */

const API = 'https://lrclib.net/api/search';
// v2: albüm sürümüne göre seçilen sözler (v1 klip süresine göre seçmişti)
const CACHE_KEY = 'lyricflow_lrc_cache_v2';

const MAX_SEGMENT = 8.5; // saniye
// Bir kelimeyi söylemek ortalama ~0.45 sn sürer; satırdan sonra enstrümantal
// kısmı çalmamak için segment, kelime sayısına göre kısaltılır.
const SEC_PER_WORD = 0.45;
const TAIL = 1.3;
// Yazdırılmaya değmeyen, yalnızca ses taklidi olan satırlar
const VOCABLE = /^(oh|ooh|oooh|ah|ahh|aah|uh|eh|hey|yeah|yea|ya|yo|la|na|da|mm|mmm|hmm|whoa|woah|wo|ooh-ooh|oh-oh|na-na|la-la|ay|ayy|ho|huh|ha)$/i;
const MIN_SEGMENT = 1.6;
const MAX_MERGED_WORDS = 12;

/** "[01:23.45] metin" satırlarını { time, text } dizisine çevirir. */
export function parseLrc(lrc = '') {
  const out = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (stamps.length === 0) continue;
    const text = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of stamps) {
      const frac = m[3] ? Number(`0.${m[3].padStart(2, '0')}`) : 0;
      out.push({ time: Number(m[1]) * 60 + Number(m[2]) + frac, text });
    }
  }
  return out.sort((a, b) => a.time - b.time);
}

/** Parantez içi geri vokalleri atar, boşlukları toparlar. */
export function cleanLine(text = '') {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const wordCount = (t) => (t ? t.split(' ').length : 0);

/**
 * Zaman damgalı satırları dikte segmentlerine çevirir.
 * - Harf içermeyen satırlar (müzik arası, "♪") atlanır, ama bitiş süresini belirler.
 * - Çok kısa satırlar kelime sınırı aşılmıyorsa bir sonrakiyle birleştirilir.
 */
const isVocableLine = (text) => {
  const words = text.toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).filter(Boolean);
  return words.length === 0 || words.every((w) => VOCABLE.test(w));
};

export function lrcToSegments(lines) {
  const timed = lines.map((l) => ({ time: l.time, text: cleanLine(l.text) }));
  const segments = [];

  for (let i = 0; i < timed.length; i++) {
    const cur = timed[i];
    if (!/[a-z]/i.test(cur.text) || isVocableLine(cur.text)) continue;

    let text = cur.text;
    let j = i;
    // Kısa satırları birleştir
    while (
      j + 1 < timed.length &&
      /[a-z]/i.test(timed[j + 1].text) &&
      !isVocableLine(timed[j + 1].text) &&
      timed[j + 1].time - cur.time < MIN_SEGMENT &&
      wordCount(text) + wordCount(timed[j + 1].text) <= MAX_MERGED_WORDS
    ) {
      j += 1;
      text = `${text} ${timed[j].text}`;
    }

    const nextTime = timed[j + 1]?.time;
    const start = cur.time;
    const sung = Math.min(MAX_SEGMENT, wordCount(text) * SEC_PER_WORD + TAIL);
    const end =
      typeof nextTime === 'number'
        ? Math.min(nextTime - 0.1, start + Math.max(sung, 2.2))
        : start + Math.max(sung, 2.2);

    segments.push({
      id: segments.length + 1,
      start: Number(start.toFixed(2)),
      end: Number(Math.max(start + 0.8, end).toFixed(2)),
      text,
    });
    i = j;
  }
  return segments;
}

/** Aday listesinden videonun süresine en yakın senkron sözü seçer. */
export function pickBestMatch(results, duration) {
  const synced = (Array.isArray(results) ? results : []).filter((r) => r && r.syncedLyrics);
  if (synced.length === 0) return null;
  if (!duration) return synced[0];
  return synced.reduce((best, r) =>
    Math.abs(r.duration - duration) < Math.abs(best.duration - duration) ? r : best
  );
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Kota dolarsa önbelleksiz devam et
  }
}

/** Şarkının segmentlerini döndürür: önce önbellek, yoksa LRCLIB. */
export async function fetchSegments(song, { signal } = {}) {
  const cache = readCache();
  if (cache[song.id]) return lrcToSegments(parseLrc(cache[song.id]));

  const params = new URLSearchParams({ track_name: song.title, artist_name: song.artist });
  const res = await fetch(`${API}?${params}`, { signal });
  if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
  const match = pickBestMatch(await res.json(), song.duration);
  if (!match) return [];

  cache[song.id] = match.syncedLyrics;
  writeCache(cache);
  return lrcToSegments(parseLrc(match.syncedLyrics));
}
