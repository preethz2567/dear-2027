import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const RAW_DIR = path.resolve("raw-stickers");
const OUT_DIR = path.resolve("public/stickers");

const TARGET_MAX_SIZES = {
  "hero-cat.png": 720,
  "hero-bunny.png": 720,
  "envelope-flowers.png": 520,
  "envelope.png": 420,
  "stamp.png": 420,
  "star.png": 420,
  "tape.png": 420,
};

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Samples median background RGB from the outer 12px border (excluding bottom-right watermark).
 */
function sampleBackgroundColor(data, width, height) {
  const samples = [];
  const step = Math.max(1, Math.floor(Math.min(width, height) / 100));

  for (let x = 0; x < width; x += step) {
    for (const y of [4, 8, height - 8]) {
      if (x > width * 0.85 && y > height * 0.85) continue;
      const idx = (y * width + x) * 4;
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }

  const rs = samples.map((s) => s[0]).sort((a, b) => a - b);
  const gs = samples.map((s) => s[1]).sort((a, b) => a - b);
  const bs = samples.map((s) => s[2]).sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);

  return [rs[mid], gs[mid], bs[mid]];
}

async function processSticker(fileName) {
  const inputPath = path.join(RAW_DIR, fileName);
  const outputPath = path.join(OUT_DIR, fileName);

  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const pixels = new Uint8Array(data);
  const [bgR, bgG, bgB] = sampleBackgroundColor(pixels, width, height);

  // Clear the Gemini sparkle watermark in the bottom-right corner
  const wmStartX = Math.floor(width * 0.9);
  const wmStartY = Math.floor(height * 0.9);
  for (let y = wmStartY; y < height; y++) {
    for (let x = wmStartX; x < width; x++) {
      const idx = (y * width + x) * 4;
      pixels[idx] = bgR;
      pixels[idx + 1] = bgG;
      pixels[idx + 2] = bgB;
    }
  }

  // BFS flood fill from all 4 image edges to mark background-connected pixels
  const total = width * height;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const hardBgThreshold = fileName === "hero-cat.png" ? 48 : 70;
  const softEdgeThreshold = fileName === "hero-cat.png" ? 85 : 135;

  function tryEnqueue(x, y) {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    visited[p] = 1;

    const idx = p * 4;
    const dist = colorDist(
      pixels[idx],
      pixels[idx + 1],
      pixels[idx + 2],
      bgR,
      bgG,
      bgB
    );
    if (dist <= hardBgThreshold) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  }

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;

    tryEnqueue(x + 1, y);
    tryEnqueue(x - 1, y);
    tryEnqueue(x, y + 1);
    tryEnqueue(x, y - 1);
  }

  // Apply transparency to background pixels
  for (let p = 0; p < total; p++) {
    if (isBg[p]) {
      pixels[p * 4 + 3] = 0;
    }
  }

  // Anti-alias & de-fringe pass on pixels within 3px of background
  const distToBg = new Uint8Array(total);
  distToBg.fill(255);
  let eHead = 0;
  let eTail = 0;
  for (let p = 0; p < total; p++) {
    if (isBg[p]) {
      distToBg[p] = 0;
      queue[eTail++] = p;
    }
  }

  while (eHead < eTail) {
    const p = queue[eHead++];
    const d = distToBg[p];
    if (d >= 3) continue;
    const x = p % width;
    const y = (p - x) / width;
    const neighbors = [
      x > 0 ? p - 1 : -1,
      x < width - 1 ? p + 1 : -1,
      y > 0 ? p - width : -1,
      y < height - 1 ? p + width : -1,
    ];
    for (const np of neighbors) {
      if (np >= 0 && distToBg[np] > d + 1) {
        distToBg[np] = d + 1;
        queue[eTail++] = np;
      }
    }
  }

  const isGreenBg = bgG > bgR + 30 && bgG > bgB + 30;

  for (let p = 0; p < total; p++) {
    const d = distToBg[p];
    if (d === 0 || d > 3) continue;

    const idx = p * 4;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    const bgDist = colorDist(r, g, b, bgR, bgG, bgB);

    if (bgDist <= hardBgThreshold) {
      pixels[idx + 3] = 0;
      continue;
    }

    if (bgDist < softEdgeThreshold) {
      const alphaNorm = Math.min(
        1,
        Math.max(0, (bgDist - hardBgThreshold) / (softEdgeThreshold - hardBgThreshold))
      );
      // Un-premultiply against background color to remove colored fringe
      if (alphaNorm > 0.05) {
        pixels[idx] = clampByte((r - (1 - alphaNorm) * bgR) / alphaNorm);
        pixels[idx + 1] = clampByte((g - (1 - alphaNorm) * bgG) / alphaNorm);
        pixels[idx + 2] = clampByte((b - (1 - alphaNorm) * bgB) / alphaNorm);
        pixels[idx + 3] = clampByte(alphaNorm * 255);
      } else {
        pixels[idx + 3] = 0;
      }
    } else if (isGreenBg && d <= 2) {
      // Suppress any residual green spill on white sticker border edges
      const maxRB = Math.max(r, b);
      if (g > maxRB) {
        pixels[idx + 1] = maxRB;
      }
    }
  }

  const maxSize = TARGET_MAX_SIZES[fileName] ?? 420;

  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .trim({ threshold: 5 })
    .resize({
      width: maxSize,
      height: maxSize,
      fit: "inside",
      withoutEnlargement: true,
      kernel: sharp.kernel.lanczos3,
    })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outputPath);

  const meta = await sharp(outputPath).metadata();
  const stat = await fs.stat(outputPath);
  console.log(
    `${fileName}: ${meta.width}x${meta.height}, ${Math.round(stat.size / 1024)} KB`
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const files = (await fs.readdir(RAW_DIR)).filter((f) => f.endsWith(".png"));
  for (const file of files) {
    await processSticker(file);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
