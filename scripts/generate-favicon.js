const fs = require('fs');
const path = require('path');
const pngToIcoMod = require('png-to-ico');
const pngToIco = pngToIcoMod.default || pngToIcoMod;

(async () => {
  try {
    const input = path.resolve(__dirname, '..', 'public', 'favicon.png');
    const out = path.resolve(__dirname, '..', 'public', 'favicon.ico');
    if (!fs.existsSync(input)) {
      console.error('Source PNG not found:', input);
      process.exit(1);
    }
    const buffer = await pngToIco(input);
    fs.writeFileSync(out, buffer);
    console.log('Wrote', out);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
