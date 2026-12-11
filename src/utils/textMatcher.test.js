import { describe, it, expect } from 'vitest';
import {
  normalizeLyricText,
  calculateLevenshteinDistance,
  evaluateAnswer,
} from './textMatcher.js';

// Testlerde gerçek şarkı sözü yerine uydurma cümleler kullanılır.
describe('textMatcher - Gelişmiş Dikte Eşleştirme Motoru', () => {
  it('noktalama işaretleri, tırnaklar, büyük/küçük harf ve çift boşlukları tolere eder', () => {
    const target = `"We are ready,   to go!"`;
    const input = `  we are   ready, to go `;
    const res = evaluateAnswer(input, target);
    expect(res.status).toBe('correct');
    expect(res.distance).toBe(0);
  });

  it('yaygın konuşma dili kısaltmalarını ("gonna" <-> "going to", "wanna" <-> "want to") çift yönlü eşleştirir', () => {
    expect(evaluateAnswer('We are going to paint the fence', 'We are gonna paint the fence').status).toBe('correct');
    expect(evaluateAnswer('We are gonna paint the fence', 'We are going to paint the fence').status).toBe('correct');
    expect(evaluateAnswer('I want to learn this song', 'I wanna learn this song').status).toBe('correct');
  });

  it('kesme işareti eksik veya açık yazılmış kısaltmaları ("don\'t" vs "dont" vs "do not") kabul eder', () => {
    expect(evaluateAnswer('I dont like rainy days', "I don't like rainy days").status).toBe('correct');
    expect(evaluateAnswer('I do not like rainy days', "I don't like rainy days").status).toBe('correct');
    expect(evaluateAnswer("I don't like rainy days", 'I do not like rainy days').status).toBe('correct');
  });

  it('küçük yazım hatalarında Levenshtein toleransı ile "almost" ("Neredeyse bildin!") döner', () => {
    const target = 'the morning bus is late agains';
    const userWithTypo = 'the morning bus is late again'; // 1 harf eksik ('s')
    const res = evaluateAnswer(userWithTypo, target);

    expect(res.status).toBe('almost');
    expect(res.similarity).toBeGreaterThanOrEqual(80);
    expect(res.message).toContain('Neredeyse');
  });

  it('tamamen farklı cevaplarda "incorrect" döner ve kelime bazlı harf ipucu üretir', () => {
    const target = 'Nobody waits for the train';
    const wrongInput = 'green apples fall slowly here';
    const res = evaluateAnswer(wrongInput, target);

    expect(res.status).toBe('incorrect');
    expect(res.wordComparison).toHaveLength(5);
    expect(res.wordComparison[0].maskedHint).toBe('N____y');
  });

  it('calculateLevenshteinDistance doğru mesafe hesaplar', () => {
    expect(calculateLevenshteinDistance('kitten', 'sitting')).toBe(3);
    expect(calculateLevenshteinDistance('same', 'same')).toBe(0);
  });

  it('normalizeLyricText kanonik metin üretir', () => {
    expect(normalizeLyricText("I don't wanna go!")).toBe('i do not want to go');
  });
});
