/**
 * Senkron şarkı sözlerini LRCLIB'den (https://lrclib.net, ücretsiz ve açık API) çeker
 * ve dikte segmentlerine dönüştürür.
 *
 * Sözler bu depoda saklanmaz; tarayıcı her şarkıyı ilk açtığında bir kez indirir
 * ve kullanıcının kendi localStorage'ında önbelleğe alır.
 */

const API = 'https://lrclib.net/api/search';
const GET_API = 'https://lrclib.net/api/get';
// v3: her hazır şarkı için doğrulanmış LRCLIB kaydı sabitlendi; diğerleri uzlaşmayla seçilir
const CACHE_KEY = 'lyricflow_lrc_cache_v3';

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

const median = (arr) => {
  const v = [...arr].sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length / 2)] : Infinity;
};

/** İki söz dosyasının satır başlangıçları arasındaki tipik (medyan) zaman farkı, saniye. */
export function timingDistance(a, b) {
  if (a.length === 0 || b.length === 0) return Infinity;
  const one = (x, y) => median(x.map((s) => Math.min(...y.map((t) => Math.abs(s.start - t.start)))));
  return Math.max(one(a, b), one(b, a));
}

/**
 * Aday listesinden sözü seçer. LRCLIB'e herkes söz yükleyebildiği için zamanlaması bozuk
 * kayıtlar da olur: albüm süresine uyan adaylar içinden diğerlerinin çoğuyla aynı
 * zamanlamayı paylaşan (uzlaşılan) kayıt seçilir. Tek aday varsa süreye en yakını döner.
 */
export function pickBestMatch(results, duration) {
  const synced = (Array.isArray(results) ? results : []).filter((r) => r && r.syncedLyrics);
  if (synced.length === 0) return null;
  const closest = duration
    ? synced.reduce((best, r) =>
        Math.abs(r.duration - duration) < Math.abs(best.duration - duration) ? r : best
      )
    : synced[0];
  if (!duration) return closest;

  const pool = synced.filter((r) => Math.abs(r.duration - duration) <= 2);
  if (pool.length < 3) return closest;

  const parsed = pool.map((r) => ({ r, segs: lrcToSegments(parseLrc(r.syncedLyrics)) }));
  let best = null;
  for (const cand of parsed) {
    if (cand.segs.length < 4) continue;
    const dists = parsed.filter((o) => o !== cand).map((o) => timingDistance(cand.segs, o.segs));
    const agree = dists.filter((d) => d <= 0.35).length;
    const spread = median(dists);
    if (!best || agree > best.agree || (agree === best.agree && spread < best.spread)) {
      best = { r: cand.r, agree, spread };
    }
  }
  return best ? best.r : closest;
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
  const key = song.lrclibId ? `${song.id}#${song.lrclibId}` : song.id;
  if (cache[key]) return lrcToSegments(parseLrc(cache[key]));

  // Hazır şarkılar: elle doğrulanmış kayıt doğrudan çekilir
  if (song.lrclibId) {
    const res = await fetch(`${GET_API}/${song.lrclibId}`, { signal });
    if (res.ok) {
      const rec = await res.json();
      if (rec?.syncedLyrics) {
        cache[key] = rec.syncedLyrics;
        writeCache(cache);
        return lrcToSegments(parseLrc(rec.syncedLyrics));
      }
    }
  }

  const params = new URLSearchParams({ track_name: song.title, artist_name: song.artist });
  const res = await fetch(`${API}?${params}`, { signal });
  if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
  const match = pickBestMatch(await res.json(), song.duration);
  if (!match) return [];

  cache[key] = match.syncedLyrics;
  writeCache(cache);
  return lrcToSegments(parseLrc(match.syncedLyrics));
}
