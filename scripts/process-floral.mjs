import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const INPUT_PATH = path.resolve("public/patterns/floral.png");
const OUTPUT_PATH = path.resolve("public/patterns/floral-tile.jpg");

async function main() {
  const tileSize = 700;
  const half = tileSize / 2;
  const feather = 72;

  // Crop 1720x1720 from 2048x2048, excluding the bottom-right Gemini sparkle
  const { data: baseBuf } = await sharp(INPUT_PATH)
    .extract({ left: 80, top: 80, width: 1720, height: 1720 })
    .resize(tileSize, tileSize, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Create a toroidal (half-shifted) copy so outer tile edges are continuous
  const shifted = Buffer.alloc(tileSize * tileSize * 4);
  for (let y = 0; y < tileSize; y++) {
    const sy = (y + half) % tileSize;
    for (let x = 0; x < tileSize; x++) {
      const sx = (x + half) % tileSize;
      const srcIdx = (sy * tileSize + sx) * 4;
      const dstIdx = (y * tileSize + x) * 4;
      shifted[dstIdx] = baseBuf[srcIdx];
      shifted[dstIdx + 1] = baseBuf[srcIdx + 1];
      shifted[dstIdx + 2] = baseBuf[srcIdx + 2];
      shifted[dstIdx + 3] = 255;
    }
  }

  // Smoothly feather the outer border of baseBuf and blend over the shifted copy
  // so outer edges (alpha=0) are 100% seamless without mirroring
  const out = Buffer.alloc(tileSize * tileSize * 4);
  for (let y = 0; y < tileSize; y++) {
    const dy = Math.min(y, tileSize - 1 - y);
    const ay = dy >= feather ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * dy) / feather);

    for (let x = 0; x < tileSize; x++) {
      const dx = Math.min(x, tileSize - 1 - x);
      const ax = dx >= feather ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * dx) / feather);
      const alpha = ax * ay;

      const idx = (y * tileSize + x) * 4;
      const rawR = baseBuf[idx] * alpha + shifted[idx] * (1 - alpha);
      const rawG = baseBuf[idx + 1] * alpha + shifted[idx + 1] * (1 - alpha);
      const rawB = baseBuf[idx + 2] * alpha + shifted[idx + 2] * (1 - alpha);

      // Push the warm paper background to pure white while keeping dark blue lines strong
      const lum = 0.299 * rawR + 0.587 * rawG + 0.114 * rawB;
      const whitePoint = 228;
      const scale = lum >= whitePoint ? 1 : lum / whitePoint;

      const r = lum >= whitePoint ? 255 : Math.min(255, Math.round(rawR * (0.75 + 0.25 * scale)));
      const g = lum >= whitePoint ? 255 : Math.min(255, Math.round(rawG * (0.75 + 0.25 * scale)));
      const b = lum >= whitePoint ? 255 : Math.min(255, Math.round(rawB * (0.85 + 0.15 * scale)));

      // Slightly lighter navy visibility on white (fade = 0.36)
      const fade = 0.36;
      out[idx] = Math.round(255 * (1 - fade) + r * fade);
      out[idx + 1] = Math.round(255 * (1 - fade) + g * fade);
      out[idx + 2] = Math.round(255 * (1 - fade) + b * fade);
      out[idx + 3] = 255;
    }
  }

  await sharp(out, { raw: { width: tileSize, height: tileSize, channels: 4 } })
    .removeAlpha()
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(OUTPUT_PATH);

  const stat = await fs.stat(OUTPUT_PATH);
  console.log(
    `floral-tile.jpg: ${tileSize}x${tileSize}, ${Math.round(stat.size / 1024)} KB`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
