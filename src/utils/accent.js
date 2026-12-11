// Her şarkıya sabit, doygun ama neon olmayan bir afiş rengi verir.
// Hepsi beyaz yazıyla okunur (kontrast ≥ 4.5).
const PALETTE = [
  '#2c4bd6', // kobalt
  '#c8341f', // domates
  '#0f7a55', // zümrüt
  '#7b2d8f', // erik
  '#0c6779', // petrol
  '#b8326a', // fuşya
  '#a14d0f', // tarçın
  '#3d4a8f', // çivit
];

export function songAccent(id = '') {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
