import sharp from "sharp";
import { readdirSync, statSync } from "node:fs";
import { join, basename, extname } from "node:path";

const DIR = join(process.cwd(), "public", "assets", "images");

// Per-asset max width — portrait product shots need less width than wide
// cinematic plates.
const WIDE = new Set(["bg-noir-room", "product-banner"]);

const files = readdirSync(DIR).filter((f) => extname(f).toLowerCase() === ".png");

for (const file of files) {
  const name = basename(file, ".png");
  const src = join(DIR, file);
  const maxWidth = WIDE.has(name) ? 2400 : 1600;

  const pipeline = sharp(src).resize({ width: maxWidth, withoutEnlargement: true });

  const webpPath = join(DIR, `${name}.webp`);
  const jpgPath = join(DIR, `${name}.jpg`);

  await pipeline.clone().webp({ quality: 82 }).toFile(webpPath);
  await pipeline.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(jpgPath);

  const before = statSync(src).size;
  const afterWebp = statSync(webpPath).size;
  console.log(
    `${file}: ${(before / 1e6).toFixed(1)}MB -> webp ${(afterWebp / 1e6).toFixed(2)}MB (w=${maxWidth})`
  );
}

console.log("Done.");
