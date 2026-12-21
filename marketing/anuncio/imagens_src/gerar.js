// Gera as imagens do anúncio: node gerar.js  -> ../imagens/*.png
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
(async () => {
  const out = path.join(__dirname, "..", "imagens"); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 1500 } });
  await p.goto("file://" + path.join(__dirname, "imagens.html"));
  await p.evaluate(() => document.fonts.load("40px Lilita"));
  for (const k of await p.evaluate(() => KEYS)) {
    const [w, h] = await p.evaluate((k) => render(k), k);
    await p.setViewportSize({ width: w, height: h });
    const f = path.join(out, `${k}_${w}x${h}.jpg`);
    await p.screenshot({ path: f, type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: w, height: h } });
    console.log(path.basename(f), (fs.statSync(f).size / 1024).toFixed(0) + " KB");
  }
  await b.close();
})();
