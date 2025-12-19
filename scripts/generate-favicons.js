const Jimp = require('jimp');
const pngToIco = require('png-to-ico');
const fs = require('fs');
const path = require('path');

async function generate() {
  const root = path.join(__dirname, '..', 'public');
  const src = path.join(root, 'favicon.png');

  if (!fs.existsSync(src)) {
    console.error('Source favicon.png not found at', src);
    process.exit(1);
  }

  const sizes = [16, 32, 48, 64, 192, 512];
  const written = [];

  const image = await Jimp.read(src);

  for (const s of sizes) {
    const outName = s <= 64 ? `favicon-${s}x${s}.png` : `favicon-${s}.png`;
    const outPath = path.join(root, outName);
    await image.clone().resize(s, s, Jimp.RESIZE_BICUBIC).writeAsync(outPath);
    console.log('Wrote', outPath);
    written.push(outPath);
  }

  // Build ICO from common small sizes
  const icoInputs = [16, 32, 48, 64].map((n) => path.join(root, `favicon-${n}x${n}.png`));
  try {
    const buf = await pngToIco(icoInputs);
    const icoPath = path.join(root, 'favicon.ico');
    fs.writeFileSync(icoPath, buf);
    console.log('Wrote', icoPath);
    written.push(icoPath);
  } catch (err) {
    console.error('Failed to create favicon.ico:', err);
  }

  console.log('Finished. Files written:', written.join(', '));
}

generate().catch((e) => {
  console.error(e);
  process.exit(1);
});
