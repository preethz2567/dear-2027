import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const INPUT_PATH = path.resolve("public/patterns/floral.jpg");
const OUTPUT_PATH = path.resolve("public/patterns/floral-tile.jpg");

async function main() {
  // Crop a 900x900 square from the upper-center of 1080x1920 (well away from any corner watermark)
  const quadrantSize = 320;
  const q1 = await sharp(INPUT_PATH)
    .extract({ left: 90, top: 80, width: 900, height: 900 })
    .resize(quadrantSize, quadrantSize, { kernel: sharp.kernel.lanczos3 })
    .toBuffer();

  const q2 = await sharp(q1).flop().toBuffer(); // horizontal mirror
  const q3 = await sharp(q1).flip().toBuffer(); // vertical mirror
  const q4 = await sharp(q1).flip().flop().toBuffer(); // both

  const tileSize = quadrantSize * 2; // 640x640 seamless tile

  // Composite 2x2 mirrored quadrants + subtle #F1E4CC wash so it stays gentle behind cards
  const wash = await sharp({
    create: {
      width: tileSize,
      height: tileSize,
      channels: 4,
      background: { r: 241, g: 228, b: 204, alpha: 0.32 },
    },
  })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: tileSize,
      height: tileSize,
      channels: 3,
      background: "#F1E4CC",
    },
  })
    .composite([
      { input: q1, left: 0, top: 0 },
      { input: q2, left: quadrantSize, top: 0 },
      { input: q3, left: 0, top: quadrantSize },
      { input: q4, left: quadrantSize, top: quadrantSize },
      { input: wash, left: 0, top: 0 },
    ])
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(OUTPUT_PATH);

  const stat = await fs.stat(OUTPUT_PATH);
  console.log(`floral-tile.jpg: ${tileSize}x${tileSize}, ${Math.round(stat.size / 1024)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
