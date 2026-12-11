import { describe, it, expect } from 'vitest';
import { parseLrc, cleanLine, lrcToSegments, pickBestMatch } from './lrclib.js';

// Testlerde gerçek şarkı sözü yerine uydurma satırlar kullanılır.
const SAMPLE = `[00:10.00] The first line is here
[00:13.00] (echo) a second line
[00:16.00] Short
[00:16.80] and joined
[00:20.00] ♪
[00:31.00] After a long break`;

describe('parseLrc', () => {
  it('zaman damgalarını saniyeye çevirir', () => {
    const lines = parseLrc(SAMPLE);
    expect(lines[0]).toEqual({ time: 10, text: 'The first line is here' });
    expect(lines[1].time).toBeCloseTo(13);
  });

  it('aynı satırdaki birden çok damgayı ayrı satır yapar', () => {
    const lines = parseLrc('[00:01.00][00:05.00] Repeat');
    expect(lines.map((l) => l.time)).toEqual([1, 5]);
  });
});

describe('cleanLine', () => {
  it('parantez içi geri vokali atar', () => {
    expect(cleanLine('(echo) a second line')).toBe('a second line');
  });
});

describe('lrcToSegments', () => {
  const segs = lrcToSegments(parseLrc(SAMPLE));

  it('harfsiz satırları atlar', () => {
    expect(segs.some((s) => s.text.includes('♪'))).toBe(false);
  });

  it('çok kısa satırları birleştirir', () => {
    expect(segs.map((s) => s.text)).toContain('Short and joined');
  });

  it('segmenti bir sonraki satırdan önce bitirir', () => {
    const first = segs[0];
    expect(first.end).toBeLessThanOrEqual(12.9);
  });

  it('satırdan sonraki enstrümantal kısmı çalmaz (süre kelime sayısıyla sınırlı)', () => {
    const last = segs[segs.length - 1];
    // 4 kelime × 0.45 + 1.3 = 3.1 sn; bir sonraki satır yokken bile 9 sn sürmez
    expect(last.end - last.start).toBeCloseTo(3.1);
    const joined = segs.find((s) => s.text === 'Short and joined');
    expect(joined.end).toBeLessThan(19.9);
  });

  it('yalnızca "oh / yeah / la la" gibi seslerden oluşan satırları sormaz', () => {
    const v = lrcToSegments(parseLrc('[00:01.00] Oh, oh, oh\n[00:03.00] Na na na na\n[00:06.00] A real line here'));
    expect(v.map((s) => s.text)).toEqual(['A real line here']);
  });

  it('idleri sıralı verir', () => {
    expect(segs.map((s) => s.id)).toEqual(segs.map((_, i) => i + 1));
  });
});

describe('pickBestMatch', () => {
  const results = [
    { duration: 200, syncedLyrics: 'a' },
    { duration: 241, syncedLyrics: 'b' },
    { duration: 240, syncedLyrics: null },
  ];
  it('videonun süresine en yakın senkron sözü seçer', () => {
    expect(pickBestMatch(results, 242).syncedLyrics).toBe('b');
  });
  it('zamanlaması diğerlerinden ayrışan kaydı değil, uzlaşılan kaydı seçer', () => {
    const good = '[00:10.00] We are walking home\n[00:14.00] under the quiet moon\n[00:18.00] nobody waits outside\n[00:22.00] the bus is late again';
    const shifted = '[00:13.00] We are walking home\n[00:17.00] under the quiet moon\n[00:21.00] nobody waits outside\n[00:25.00] the bus is late again';
    const pool = [
      { id: 1, duration: 200, syncedLyrics: shifted },
      { id: 2, duration: 201, syncedLyrics: good },
      { id: 3, duration: 199, syncedLyrics: good },
      { id: 4, duration: 200, syncedLyrics: good.replace('10.00', '10.10') },
    ];
    expect(pickBestMatch(pool, 200).id).not.toBe(1);
  });
  it('senkron söz yoksa null döner', () => {
    expect(pickBestMatch([{ duration: 1, syncedLyrics: null }], 1)).toBeNull();
  });
});
