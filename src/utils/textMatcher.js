/**
 * Gelişmiş İngilizce şarkı sözü dikte eşleştirme ve tolerans motoru.
 * Noktalama işaretleri, büyük/küçük harf, çift boşluklar, kesme işaretleri
 * ve yaygın konuşma dili kısaltmalarını ("gonna" <-> "going to", "wanna" <-> "want to",
 * "don't" <-> "dont" <-> "do not" vb.) tolere eder.
 */

// Kesme işareti olmadan da doğrudan dönüştürülebilen güvenli kısaltmalar
const UNAMBIGUOUS_CONTRACTIONS = [
  [/\bgonna\b/g, 'going to'],
  [/\bwanna\b/g, 'want to'],
  [/\bgotta\b/g, 'got to'],
  [/\bkinda\b/g, 'kind of'],
  [/\bsorta\b/g, 'sort of'],
  [/\boutta\b/g, 'out of'],
  [/\blemme\b/g, 'let me'],
  [/\bgimme\b/g, 'give me'],
  [/\bdunno\b/g, 'do not know'],
  [/\bc'mon\b/g, 'come on'],
  [/\bcmon\b/g, 'come on'],
  [/\b'cause\b/g, 'because'],
  [/\bcause\b/g, 'because'],
  [/\bcos\b/g, 'because'],
  [/\bcuz\b/g, 'because'],
  [/\bain't\b/g, 'is not'],
  [/\baint\b/g, 'is not'],
  [/\bdon't\b/g, 'do not'],
  [/\bdont\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdoesnt\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bdidnt\b/g, 'did not'],
  [/\bwon't\b/g, 'will not'],
  [/\bwont\b/g, 'will not'],
  [/\bcan't\b/g, 'can not'],
  [/\bcant\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bcouldnt\b/g, 'could not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bwouldnt\b/g, 'would not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bshouldnt\b/g, 'should not'],
  [/\bisn't\b/g, 'is not'],
  [/\bisnt\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\barent\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bwasnt\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bwerent\b/g, 'were not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhavent\b/g, 'have not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhasnt\b/g, 'has not'],
  [/\bhadn't\b/g, 'had not'],
  [/\bhadnt\b/g, 'had not'],
  [/\bi'm\b/g, 'i am'],
  [/\bim\b/g, 'i am'],
  [/\byou're\b/g, 'you are'],
  [/\byoure\b/g, 'you are'],
  [/\bthey're\b/g, 'they are'],
  [/\btheyre\b/g, 'they are'],
  [/\bi've\b/g, 'i have'],
  [/\bive\b/g, 'i have'],
  [/\byou've\b/g, 'you have'],
  [/\byouve\b/g, 'you have'],
  [/\bwe've\b/g, 'we have'],
  [/\bweve\b/g, 'we have'],
  [/\bthey've\b/g, 'they have'],
  [/\btheyve\b/g, 'they have'],
  [/\byou'll\b/g, 'you will'],
  [/\byoull\b/g, 'you will'],
  [/\bthey'll\b/g, 'they will'],
  [/\btheyll\b/g, 'they will'],
  [/\byou'd\b/g, 'you would'],
  [/\byoud\b/g, 'you would'],
  [/\bthey'd\b/g, 'they would'],
  [/\btheyd\b/g, 'they would'],
  [/\blet's\b/g, 'let us'],
  [/\blets\b/g, 'let us'],
  [/\bthat's\b/g, 'that is'],
  [/\bthats\b/g, 'that is'],
  [/\bthere's\b/g, 'there is'],
  [/\btheres\b/g, 'there is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bwhats\b/g, 'what is'],
  [/\bwho's\b/g, 'who is'],
  [/\bwhos\b/g, 'who is'],
  [/\bwhere's\b/g, 'where is'],
  [/\bwheres\b/g, 'where is'],
  [/\bhow's\b/g, 'how is'],
  [/\bhows\b/g, 'how is'],
  [/\bhe's\b/g, 'he is'],
  [/\bhes\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bshes\b/g, 'she is'],
];

// Kesme işaretiyle yazıldığında net olan, ancak kesmesiz hali başka bir İngilizce kelime olan yapılar
const CONTEXTUAL_APOSTROPHE_CONTRACTIONS = [
  { withApostrophe: /\bwe're\b/g, withoutApostrophe: /\bwere\b/g, expanded: 'we are' },
  { withApostrophe: /\bi'll\b/g, withoutApostrophe: /\bill\b/g, expanded: 'i will' },
  { withApostrophe: /\bwe'll\b/g, withoutApostrophe: /\bwell\b/g, expanded: 'we will' },
  { withApostrophe: /\bhe'll\b/g, withoutApostrophe: /\bhell\b/g, expanded: 'he will' },
  { withApostrophe: /\bshe'll\b/g, withoutApostrophe: /\bshell\b/g, expanded: 'she will' },
  { withApostrophe: /\bi'd\b/g, withoutApostrophe: /\bid\b/g, expanded: 'i would' },
  { withApostrophe: /\bwe'd\b/g, withoutApostrophe: /\bwed\b/g, expanded: 'we would' },
  { withApostrophe: /\bhe'd\b/g, withoutApostrophe: /\bhed\b/g, expanded: 'he would' },
  { withApostrophe: /\bit's\b/g, withoutApostrophe: /\bits\b/g, expanded: 'it is' },
];

/**
 * Akıllı tırnakları standart tek tırnağa çevirir ve temel temizliği yapar.
 */
function preClean(raw = '') {
  return String(raw)
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B\u2032`´]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033"]/g, ' ')
    .replace(/\bin'\b/g, 'ing'); // örn: "runnin'" -> "running", "lovin'" -> "loving"
}

/**
 * Metni kanonik (standartlaştırılmış) forma dönüştürür.
 * @param {string} text - Dönüştürülecek metin
 * @param {string} [referenceText] - Bağlamsal kısaltmalar için referans hedef/kullanıcı metni
 */
export function normalizeLyricText(text = '', referenceText = '') {
  let cleaned = preClean(text);
  const refCleaned = preClean(referenceText);

  // Bağlamsal kesme işaretli yapılar (hedefte veya girdide kesmeli hali varsa kesmesiz halini de eşleştir)
  for (const item of CONTEXTUAL_APOSTROPHE_CONTRACTIONS) {
    const presentInSelf = item.withApostrophe.test(cleaned);
    item.withApostrophe.lastIndex = 0;
    const presentInRef = item.withApostrophe.test(refCleaned);
    item.withApostrophe.lastIndex = 0;

    cleaned = cleaned.replace(item.withApostrophe, item.expanded);
    if (presentInSelf || presentInRef) {
      cleaned = cleaned.replace(item.withoutApostrophe, item.expanded);
    }
  }

  // Standart kısaltmaları genişlet
  for (const [pattern, replacement] of UNAMBIGUOUS_CONTRACTIONS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  // Kalan noktalama işaretlerini ve kesme işaretlerini temizle, fazla boşlukları tek boşluğa indir
  return cleaned
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * İki metin arasındaki Levenshtein düzenleme mesafesini (edit distance) hesaplar.
 */
export function calculateLevenshteinDistance(a = '', b = '') {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // silme
        matrix[i][j - 1] + 1,      // ekleme
        matrix[i - 1][j - 1] + cost // değiştirme
      );
    }
  }

  return matrix[a.length][b.length];
}

/**
 * Hedef cümledeki kelimelerle kullanıcının yazdığı kelimeleri karşılaştırarak
 * kelime bazlı eşleşme ve harf ipucu üretir.
 */
export function buildWordComparison(userInput = '', targetText = '') {
  const targetDisplayWords = targetText.trim().split(/\s+/).filter(Boolean);
  const userRawWords = userInput.trim().split(/\s+/).filter(Boolean);
  const fullNormalizedUser = normalizeLyricText(userInput, targetText);

  const usedUserIndices = new Set();

  return targetDisplayWords.map((targetWord, idx) => {
    const cleanTargetWord = normalizeLyricText(targetWord, targetText);

    let matchedType = 'missing'; // 'exact' | 'close' | 'missing'
    let matchedUserWord = userRawWords[idx] || '';

    const candidateIndices = [idx, idx - 1, idx + 1, idx - 2, idx + 2].filter(
      (i) => i >= 0 && i < userRawWords.length && !usedUserIndices.has(i)
    );

    for (const cIdx of candidateIndices) {
      const cleanUserWord = normalizeLyricText(userRawWords[cIdx], targetText);
      if (!cleanUserWord) continue;

      if (cleanUserWord === cleanTargetWord) {
        matchedType = 'exact';
        matchedUserWord = userRawWords[cIdx];
        usedUserIndices.add(cIdx);
        break;
      }

      const dist = calculateLevenshteinDistance(cleanUserWord, cleanTargetWord);
      const maxLen = Math.max(cleanUserWord.length, cleanTargetWord.length, 1);
      if (dist <= 1 || (maxLen >= 5 && dist <= 2)) {
        matchedType = 'close';
        matchedUserWord = userRawWords[cIdx];
        usedUserIndices.add(cIdx);
        break;
      }
    }

    // Çok kelimeli kısaltma genişlemeleri için (örn: "gonna" <-> "going to") tam metin kontrolü
    if (matchedType === 'missing' && cleanTargetWord) {
      const escaped = cleanTargetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const phraseRegex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (phraseRegex.test(fullNormalizedUser)) {
        matchedType = 'exact';
      }
    }

    // Harf ipucu oluştur (İlk harf ve uzun kelimelerde son harf açık, kalanı '_')
    const strippedWord = targetWord.replace(/[^a-zA-Z0-9']/g, '');
    let masked = '';
    if (strippedWord.length <= 2) {
      masked = strippedWord[0] + (strippedWord.length === 2 ? '_' : '');
    } else {
      const chars = strippedWord.split('').map((ch, cIdx) => {
        if (cIdx === 0) return ch;
        if (ch === "'") return "'";
        if (strippedWord.length >= 6 && cIdx === strippedWord.length - 1) return ch;
        return '_';
      });
      masked = chars.join('');
    }

    return {
      targetWord,
      matchedUserWord,
      status: matchedType,
      maskedHint: masked,
    };
  });
}

/**
 * Kullanıcının cevabını değerlendirir:
 * - 'correct': Tam eşleşme (kısaltma ve noktalama toleranslı)
 * - 'almost': Levenshtein mesafesi çok yakın ("Neredeyse bildin!")
 * - 'incorrect': Hatalı cevap, ipucu ve eksik kelime geri bildirimi döner
 */
export function evaluateAnswer(userInput = '', targetText = '') {
  const trimmedInput = String(userInput).trim();
  if (!trimmedInput) {
    return {
      status: 'empty',
      similarity: 0,
      distance: targetText.length,
      wordComparison: buildWordComparison('', targetText),
      message: 'Lütfen duyduğun cümleyi yaz.',
    };
  }

  const normalizedUser = normalizeLyricText(trimmedInput, targetText);
  const normalizedTarget = normalizeLyricText(targetText, trimmedInput);

  // 1. Kanonik tam eşleşme kontrolü
  if (normalizedUser === normalizedTarget) {
    return {
      status: 'correct',
      similarity: 1,
      distance: 0,
      wordComparison: buildWordComparison(trimmedInput, targetText).map((w) => ({
        ...w,
        status: 'exact',
      })),
      message: 'Mükemmel! Doğru duydun.',
    };
  }

  // 2. Yüzeysel (sadece noktalama/kesme işareti atılmış) eşleşme kontrolü
  const surfaceUser = preClean(trimmedInput).replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  const surfaceTarget = preClean(targetText).replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

  if (surfaceUser === surfaceTarget) {
    return {
      status: 'correct',
      similarity: 1,
      distance: 0,
      wordComparison: buildWordComparison(trimmedInput, targetText).map((w) => ({
        ...w,
        status: 'exact',
      })),
      message: 'Mükemmel! Doğru duydun.',
    };
  }

  // 3. Levenshtein mesafesi ve benzerlik oranı hesaplama (hem kanonik hem yüzeysel için en iyisini al)
  const canonicalDist = calculateLevenshteinDistance(normalizedUser, normalizedTarget);
  const canonicalMaxLen = Math.max(normalizedUser.length, normalizedTarget.length, 1);
  const canonicalSimilarity = Math.max(0, 1 - canonicalDist / canonicalMaxLen);

  const surfaceDist = calculateLevenshteinDistance(surfaceUser, surfaceTarget);
  const surfaceMaxLen = Math.max(surfaceUser.length, surfaceTarget.length, 1);
  const surfaceSimilarity = Math.max(0, 1 - surfaceDist / surfaceMaxLen);

  const bestSimilarity = Math.max(canonicalSimilarity, surfaceSimilarity);
  const bestDistance = Math.min(canonicalDist, surfaceDist);
  const wordComparison = buildWordComparison(trimmedInput, targetText);

  // "Neredeyse bildin!" eşiği: benzerlik >= %76 veya <= 3 karakter farkı
  const isAlmost =
    bestSimilarity >= 0.76 ||
    (normalizedTarget.length >= 10 && bestDistance <= 3) ||
    (normalizedTarget.length < 10 && bestDistance <= 2);

  if (isAlmost) {
    return {
      status: 'almost',
      similarity: Math.round(bestSimilarity * 100),
      distance: bestDistance,
      wordComparison,
      message: 'Neredeyse bildin! Çok küçük bir harf veya kelime eksiğin var.',
    };
  }

  return {
    status: 'incorrect',
    similarity: Math.round(bestSimilarity * 100),
    distance: bestDistance,
    wordComparison,
    message: 'Tam eşleşmedi. Aşağıdaki kelime ipuçlarına göz atıp tekrar dinleyebilirsin.',
  };
}
