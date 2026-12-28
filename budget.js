// What things cost on the slowest screen we support, a first generation Chromecast, in microseconds of frame time.
// Measured there with "node bench/run.js costs". Rotation, movement, opacity and
// colour are free. What costs is pixels, and above all starting sounds and changing text.
export const PRICE = {
  sprite: [[0, 1], [24, 2], [60, 11], [120, 45], [200, 52], [330, 120]], // by size in game pixels, in between is in proportion
  bar: 2, name: 13, bolt: 2, ring: 40, spark: 15, kb: 65, // bolt: for each 38 pixels of lightning
  flake: .1, parallax: 100, sound: 65, text: 700, // sound and text: for each one a second. Snow and parallax were too cheap to weigh, so these are guesses on the high side
};
// The TV can show 30 pictures a second. LIMIT is how much a game can add to an empty scene before that starts to drop.
export const LIMIT = 5000, HEAVY = 12000;
export function sprite(size) { const l = PRICE.sprite, s = Math.abs(size); for (let i = 1; i < l.length; i++) if (s <= l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return p + (q - p) * (s - a) / (b - a); } return l[l.length - 1][1] * (s / l[l.length - 1][0]) ** 2; }
