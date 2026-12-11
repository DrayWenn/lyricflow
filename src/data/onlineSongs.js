/**
 * Sözleri çalışma anında LRCLIB'den çekilen şarkılar.
 * `duration`: şarkının albüm sürümünün süresi (sn). LRCLIB'deki senkron sözler
 * albüm sürümüne göre zamanlanır; bu yüzden videolar da girişi/ara sahnesi olan
 * klipler yerine albüm sürümüyle aynı uzunluktaki ses / söz videolarıdır
 * (süre farkı ≤ 2 sn). Klip kullanılırsa söz yokken satır istenir.
 * `lrclibId`: LRCLIB'deki adaylar içinden zamanlaması diğerlerinin çoğuyla uyuşan kayıt
 * (kullanıcıların yüklediği bazı kayıtlar saniyelerce kayık).
 * `lyricsOffset`: videonun başında albümde olmayan sessizlik varsa ölçülen kayma (sn).
 */
export const ONLINE_SONGS = [
  { id: 'the-weeknd-blinding-lights', title: "Blinding Lights", artist: "The Weeknd", videoId: 'XwxLwG2_Sxk', duration: 200, lrclibId: 8131965, difficulty: 'B1' },
  { id: 'post-malone-swae-lee-sunflower', title: "Sunflower", artist: "Post Malone, Swae Lee", videoId: '2xRfeHRVF1I', duration: 158, lrclibId: 5491866, lyricsOffset: 1.7, difficulty: 'A2' },
  { id: 'billie-eilish-bad-guy', title: "Bad Guy", artist: "Billie Eilish", videoId: '4-TbQnONe_w', duration: 194, lrclibId: 7372620, difficulty: 'A2' },
  { id: 'harry-styles-as-it-was', title: "As It Was", artist: "Harry Styles", videoId: 'V1Z586zoeeE', duration: 167, lrclibId: 5821873, difficulty: 'B1' },
  { id: 'dua-lipa-levitating', title: "Levitating", artist: "Dua Lipa", videoId: 'ovG2QwiObhk', duration: 204, lrclibId: 8329864, difficulty: 'B1' },
  { id: 'imagine-dragons-believer', title: "Believer", artist: "Imagine Dragons", videoId: 'W0DM5lcj6mw', duration: 204, lrclibId: 7802554, difficulty: 'B2' },
  { id: 'ed-sheeran-shape-of-you', title: "Shape of You", artist: "Ed Sheeran", videoId: '_dK2tDK9grQ', duration: 234, lrclibId: 8352991, difficulty: 'B1' },
  { id: 'coldplay-viva-la-vida', title: "Viva La Vida", artist: "Coldplay", videoId: 'dvgZkm1xWPE', duration: 242, lrclibId: 7893281, difficulty: 'B1' },
  { id: 'adele-someone-like-you', title: "Someone Like You", artist: "Adele", videoId: 'hLQl3WQQoQ0', duration: 285, lrclibId: 3205011, difficulty: 'A2' },
  { id: 'rick-astley-never-gonna', title: "Never Gonna Give You Up", artist: "Rick Astley", videoId: 'dQw4w9WgXcQ', duration: 214, lrclibId: 7295391, difficulty: 'A2' },
  { id: 'ed-sheeran-perfect', title: 'Perfect', artist: 'Ed Sheeran', videoId: '62hmXzRBafE', duration: 263, lrclibId: 4670463, difficulty: 'A2' },
  { id: 'ed-sheeran-photograph', title: 'Photograph', artist: 'Ed Sheeran', videoId: 'KKQl-pIRQMY', duration: 259, lrclibId: 2490071, difficulty: 'A2' },
  { id: 'coldplay-yellow', title: 'Yellow', artist: 'Coldplay', videoId: 'q7mlB-adMBc', duration: 267, lrclibId: 7831633, difficulty: 'A2' },
  { id: 'coldplay-fix-you', title: 'Fix You', artist: 'Coldplay', videoId: 'k4V3Mo61fJM', duration: 296, lrclibId: 7227050, difficulty: 'A2' },
  { id: 'passenger-let-her-go', title: 'Let Her Go', artist: 'Passenger', videoId: 'RBumgq5yVrA', duration: 253, lrclibId: 5177193, difficulty: 'B1' },
  { id: 'onerepublic-counting-stars', title: 'Counting Stars', artist: 'OneRepublic', videoId: 'mgT0N3tMP74', duration: 257, lrclibId: 5113296, difficulty: 'B2' },
  { id: 'the-beatles-let-it-be', title: 'Let It Be', artist: 'The Beatles', videoId: 'QDYfEBY9NM4', duration: 243, lrclibId: 8111925, difficulty: 'A2' },
  { id: 'taylor-swift-shake-it-off', title: 'Shake It Off', artist: 'Taylor Swift', videoId: 'w9E7tRTkf5E', duration: 219, lrclibId: 3961547, difficulty: 'B1' },
  { id: 'maroon-5-memories', title: 'Memories', artist: 'Maroon 5', videoId: 'QQ6VxXjmCdQ', duration: 189, lrclibId: 3581413, difficulty: 'A2' },
  { id: 'katy-perry-roar', title: 'Roar', artist: 'Katy Perry', videoId: 'irv4SGSjzIU', duration: 224, lrclibId: 12900438, difficulty: 'B1' },
  { id: 'vance-joy-riptide', title: 'Riptide', artist: 'Vance Joy', videoId: 'xBIW5IukSsI', duration: 202, lrclibId: 5720186, difficulty: 'B2' },
  { id: 'sam-smith-stay-with-me', title: 'Stay With Me', artist: 'Sam Smith', videoId: 'bXDSR4GggUU', duration: 173, lrclibId: 8278531, difficulty: 'A2' },
  { id: 'one-direction-story-of-my-life', title: 'Story of My Life', artist: 'One Direction', videoId: 'B6dZCMzCs5s', duration: 245, lrclibId: 4423852, difficulty: 'B1' },
  { id: 'one-direction-night-changes', title: 'Night Changes', artist: 'One Direction', videoId: 'I3IcQsfC7jA', duration: 227, lrclibId: 6607421, difficulty: 'A2' },
  { id: 'adele-rolling-in-the-deep', title: 'Rolling in the Deep', artist: 'Adele', videoId: 'bDtjO-R0QSo', duration: 228, lrclibId: 7137377, difficulty: 'B2' },
  { id: 'imagine-dragons-demons', title: 'Demons', artist: 'Imagine Dragons', videoId: 'pvrkfb1C4tE', duration: 178, lrclibId: 5394076, difficulty: 'B1' },
  { id: 'justin-bieber-love-yourself', title: 'Love Yourself', artist: 'Justin Bieber', videoId: 'eu6bAOVuxss', duration: 234, lrclibId: 8184585, difficulty: 'B1' },
  { id: 'christina-perri-a-thousand-years', title: 'A Thousand Years', artist: 'Christina Perri', videoId: 'NZGHXy1IAHM', duration: 285, lrclibId: 8314045, difficulty: 'A2' },
  { id: 'john-legend-all-of-me', title: 'All of Me', artist: 'John Legend', videoId: '4zXUHvfoEyQ', duration: 270, lrclibId: 5727809, difficulty: 'B1' },
  { id: 'james-arthur-say-you-wont-let-go', title: "Say You Won't Let Go", artist: 'James Arthur', videoId: '0yW7w8F2TVA', duration: 211, lrclibId: 4490789, difficulty: 'B1' },
];
