/**
 * Sözleri çalışma anında LRCLIB'den çekilen şarkılar.
 * `duration`: şarkının albüm sürümünün süresi (sn). LRCLIB'deki senkron sözler
 * albüm sürümüne göre zamanlanır; bu yüzden videolar da girişi/ara sahnesi olan
 * klipler yerine albüm sürümüyle aynı uzunluktaki ses / söz videolarıdır
 * (süre farkı ≤ 2 sn). Klip kullanılırsa söz yokken satır istenir.
 */
export const ONLINE_SONGS = [
  { id: 'the-weeknd-blinding-lights', title: "Blinding Lights", artist: "The Weeknd", videoId: 'XwxLwG2_Sxk', duration: 200, difficulty: 'B1' },
  { id: 'post-malone-swae-lee-sunflower', title: "Sunflower", artist: "Post Malone, Swae Lee", videoId: '2xRfeHRVF1I', duration: 158, difficulty: 'A2' },
  { id: 'billie-eilish-bad-guy', title: "Bad Guy", artist: "Billie Eilish", videoId: '4-TbQnONe_w', duration: 194, difficulty: 'A2' },
  { id: 'harry-styles-as-it-was', title: "As It Was", artist: "Harry Styles", videoId: 'V1Z586zoeeE', duration: 167, difficulty: 'B1' },
  { id: 'dua-lipa-levitating', title: "Levitating", artist: "Dua Lipa", videoId: 'ovG2QwiObhk', duration: 204, difficulty: 'B1' },
  { id: 'imagine-dragons-believer', title: "Believer", artist: "Imagine Dragons", videoId: 'W0DM5lcj6mw', duration: 204, difficulty: 'B2' },
  { id: 'ed-sheeran-shape-of-you', title: "Shape of You", artist: "Ed Sheeran", videoId: '_dK2tDK9grQ', duration: 234, difficulty: 'B1' },
  { id: 'coldplay-viva-la-vida', title: "Viva La Vida", artist: "Coldplay", videoId: 'dvgZkm1xWPE', duration: 242, difficulty: 'B1' },
  { id: 'adele-someone-like-you', title: "Someone Like You", artist: "Adele", videoId: 'hLQl3WQQoQ0', duration: 285, difficulty: 'A2' },
  { id: 'rick-astley-never-gonna', title: "Never Gonna Give You Up", artist: "Rick Astley", videoId: 'dQw4w9WgXcQ', duration: 214, difficulty: 'A2' },
  { id: 'ed-sheeran-perfect', title: 'Perfect', artist: 'Ed Sheeran', videoId: '62hmXzRBafE', duration: 263, difficulty: 'A2' },
  { id: 'ed-sheeran-photograph', title: 'Photograph', artist: 'Ed Sheeran', videoId: 'KKQl-pIRQMY', duration: 259, difficulty: 'A2' },
  { id: 'coldplay-yellow', title: 'Yellow', artist: 'Coldplay', videoId: 'q7mlB-adMBc', duration: 267, difficulty: 'A2' },
  { id: 'coldplay-fix-you', title: 'Fix You', artist: 'Coldplay', videoId: 'k4V3Mo61fJM', duration: 296, difficulty: 'A2' },
  { id: 'passenger-let-her-go', title: 'Let Her Go', artist: 'Passenger', videoId: 'RBumgq5yVrA', duration: 253, difficulty: 'B1' },
  { id: 'onerepublic-counting-stars', title: 'Counting Stars', artist: 'OneRepublic', videoId: 'mgT0N3tMP74', duration: 257, difficulty: 'B2' },
  { id: 'the-beatles-let-it-be', title: 'Let It Be', artist: 'The Beatles', videoId: 'QDYfEBY9NM4', duration: 243, difficulty: 'A2' },
  { id: 'taylor-swift-shake-it-off', title: 'Shake It Off', artist: 'Taylor Swift', videoId: 'w9E7tRTkf5E', duration: 219, difficulty: 'B1' },
  { id: 'maroon-5-memories', title: 'Memories', artist: 'Maroon 5', videoId: 'QQ6VxXjmCdQ', duration: 189, difficulty: 'A2' },
  { id: 'katy-perry-roar', title: 'Roar', artist: 'Katy Perry', videoId: 'irv4SGSjzIU', duration: 224, difficulty: 'B1' },
  { id: 'vance-joy-riptide', title: 'Riptide', artist: 'Vance Joy', videoId: 'xBIW5IukSsI', duration: 202, difficulty: 'B2' },
  { id: 'sam-smith-stay-with-me', title: 'Stay With Me', artist: 'Sam Smith', videoId: 'bXDSR4GggUU', duration: 173, difficulty: 'A2' },
  { id: 'one-direction-story-of-my-life', title: 'Story of My Life', artist: 'One Direction', videoId: 'B6dZCMzCs5s', duration: 245, difficulty: 'B1' },
  { id: 'one-direction-night-changes', title: 'Night Changes', artist: 'One Direction', videoId: 'I3IcQsfC7jA', duration: 227, difficulty: 'A2' },
  { id: 'adele-rolling-in-the-deep', title: 'Rolling in the Deep', artist: 'Adele', videoId: 'bDtjO-R0QSo', duration: 228, difficulty: 'B2' },
  { id: 'imagine-dragons-demons', title: 'Demons', artist: 'Imagine Dragons', videoId: 'pvrkfb1C4tE', duration: 178, difficulty: 'B1' },
  { id: 'justin-bieber-love-yourself', title: 'Love Yourself', artist: 'Justin Bieber', videoId: 'eu6bAOVuxss', duration: 234, difficulty: 'B1' },
  { id: 'christina-perri-a-thousand-years', title: 'A Thousand Years', artist: 'Christina Perri', videoId: 'NZGHXy1IAHM', duration: 285, difficulty: 'A2' },
  { id: 'john-legend-all-of-me', title: 'All of Me', artist: 'John Legend', videoId: '4zXUHvfoEyQ', duration: 270, difficulty: 'B1' },
  { id: 'james-arthur-say-you-wont-let-go', title: "Say You Won't Let Go", artist: 'James Arthur', videoId: '0yW7w8F2TVA', duration: 211, difficulty: 'B1' },
];
