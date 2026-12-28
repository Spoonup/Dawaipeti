// Is a photo too blurred to read? Pure, so `node --test` can run it.

// ponytail: set by reasoning, not yet measured on real strips. Raise it if blurred photos get
// through, lower it if sharp ones are stopped; the 200-photo accuracy test should settle it.
export const BLUR_BELOW = 60;

/**
 * How much fine detail the sharpest parts of an RGBA picture have (variance of the Laplacian per
 * 32px square, 90th percentile), so a plain background around a sharp strip does not count against it.
 */
export function sharpness(data: ArrayLike<number>, width: number, height: number) {
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  const size = 32;
  const scores: number[] = [];
  for (let top = 1; top + size < height; top += size) {
    for (let left = 1; left + size < width; left += size) {
      let sum = 0;
      let squares = 0;
      for (let y = top; y < top + size; y++) {
        for (let i = y * width + left; i < y * width + left + size; i++) {
          const edge = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width];
          sum += edge;
          squares += edge * edge;
        }
      }
      scores.push(squares / (size * size) - (sum / (size * size)) ** 2);
    }
  }
  scores.sort((a, b) => a - b);
  return scores[Math.floor(scores.length * 0.9)] ?? 0;
}
