# LyricFlow

Sevdiğin şarkıları dinleyerek İngilizce dikte çalıştığın bir web uygulaması. Şarkı satır satır çalar, sen duyduğunu harf kutularına yazarsın.

**Canlı demo:** https://draywenn.github.io/portfolyo/lyricflow/

![Başlangıç ekranı](docs/01-baslangic.jpg)

## Nasıl çalışır

1. Kütüphaneden bir şarkı seç (30 hazır şarkı var, kendi şarkını da ekleyebilirsin).
2. **Başlat ve dinle**'ye bas. Sadece o satır çalar.
3. Duyduğun cümleyi harf kutularına yaz. **Enter** kontrol eder, **Ctrl + Boşluk** satırı tekrar çalar.
4. Yanlış harfler kırmızıya döner. Doğru satırda kutular yeşile döner ve sıradaki satıra geçilir.

![Dikte ekranı](docs/02-dikte.jpg)

## Özellikler

- **Satır satır oynatma:** YouTube IFrame API ile her satır kendi başlangıç ve bitiş zamanında çalar.
- **Esnek kontrol:** `gonna` / `going to`, `don't` / `do not` gibi yazımlar doğru sayılır. Küçük yazım hatalarında Levenshtein mesafesiyle "neredeyse" geri bildirimi verilir.
- **Yavaş dinleme (0.75×)** ve şarkı başına **senkron ayarı** (±0.25 sn).
- **Videoyu gizleme:** söz videolarında cevap ekranda yazdığı için dikte sırasında yalnızca ses çalar, ekranda dönen bir plak görünür.
- **Şarkı başına renk:** her şarkının kendi afiş rengi var, şarkı değişince bütün sayfa renk değiştirir.
- **Seri sayacı**, ilerleme çubuğu, satır editörü (tablo ya da JSON) ve kütüphane. Hepsi tarayıcıda `localStorage`'da saklanır.

![Kütüphane](docs/03-kutuphane.jpg)

## Şarkı sözleri nereden geliyor?

Bu depoda **hiçbir şarkı sözü yok.** Uygulama zamanlanmış sözleri çalışma anında açık [LRCLIB](https://lrclib.net) API'sinden indirir ve yalnızca kullanıcının tarayıcısında önbelleğe alır (`src/utils/lrclib.js`).

Sözlerin videoyla örtüşmesi için:

- LRCLIB'deki adaylardan şarkının albüm süresine en yakın olanı seçilir.
- Videolar, girişi ve ara sahnesi olan klipler yerine albüm sürümüyle aynı uzunluktaki ses ya da söz videolarıdır (süre farkı ≤ 2 sn).
- Satır süresi kelime sayısına göre sınırlanır, böylece söz bittikten sonraki enstrümantal kısım çalmaz.
- Yalnızca "oh / yeah / la la" gibi seslerden oluşan satırlar sorulmaz.

## Teknolojiler

React 19 · Vite 6 · Tailwind CSS v4 · YouTube IFrame API · LRCLIB · Vitest

## Kurulum

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # birim testleri
npm run build    # dist/ klasörüne derler
```

Windows'ta `baslat.bat` dosyasına çift tıklayarak da geliştirme sunucusunu açabilirsin.

## Proje yapısı

```
src/
  App.jsx                    uygulama durumu, şarkı seçimi, akış
  components/
    Player.jsx               video çerçevesi, plak, başlatma ekranı
    LyricInput.jsx           harf kutuları, kontrol, konfeti
    SongLibraryDrawer.jsx    kütüphane
    SegmentEditorModal.jsx   satır / zaman editörü
    HeaderStats.jsx          üst çubuk ve seri sayacı
  hooks/useYouTubePlayer.js  satır bazlı oynatma
  utils/
    lrclib.js                söz indirme, LRC ayrıştırma, segmentlere bölme
    textMatcher.js           cevap karşılaştırma
    accent.js                şarkı başına renk
  data/onlineSongs.js        şarkı listesi (yalnızca başlık, sanatçı, video ve süre)
```

---

Umut Yazıcı · [Portfolyo](https://draywenn.github.io/portfolyo/)
