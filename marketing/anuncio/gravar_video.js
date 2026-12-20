// Grava o vídeo do anúncio a partir de dist/index.html (modo demo) -> video/*.mp4
// Uso: node gravar_video.js   (precisa de playwright e ffmpeg)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), { execSync } = require("child_process");
const DUR = 16.5, FPS = 30, root = path.join(__dirname, "..", "..");
(async () => {
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), "frames-"));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  p.on("pageerror", e => console.log("ERRO", e.message));
  await p.route("**/exitapi.js", r => r.fulfill({ body: "" }));
  await p.goto("file://" + path.join(__dirname, "dist/index.html") + "?demo=1");
  await p.waitForFunction(() => window.__ready);
  const n = Math.round(DUR * FPS);
  for (let i = 0; i < n; i++) {
    const data = await p.evaluate(dt => { window.__frame(dt); return document.getElementById("c").toDataURL("image/jpeg", 0.93); }, 1 / FPS);
    fs.writeFileSync(path.join(frames, String(i).padStart(4, "0") + ".jpg"), Buffer.from(data.split(",")[1], "base64"));
  }
  fs.writeFileSync(path.join(frames, "sfx.wav"), Buffer.from(await p.evaluate(d => window.__renderSfx(d), DUR), "base64"));
  await b.close();
  const out = path.join(__dirname, "video"); fs.mkdirSync(out, { recursive: true });
  const mp4 = path.join(out, "anuncio_9x16.mp4");
  execSync(`ffmpeg -loglevel error -y -framerate ${FPS} -i "${frames}/%04d.jpg" -i "${frames}/sfx.wav" -i "${root}/assets/music/clinic.ogg" ` +
    `-filter_complex "[2:a]volume=0.45,afade=t=out:st=${DUR - 1.2}:d=1.2[m];[1:a]volume=1.0[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.7:level=false,aformat=channel_layouts=stereo[a]" ` +
    `-map 0:v -map "[a]" -t ${DUR} -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow -r ${FPS} -c:a aac -b:a 192k -movflags +faststart "${mp4}"`);
  // versão quadrada 1:1 (fundo desfocado) para outros espaços de anúncio
  execSync(`ffmpeg -loglevel error -y -i "${mp4}" -filter_complex "[0:v]scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080,boxblur=30[bg];[0:v]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0" -c:v libx264 -pix_fmt yuv420p -crf 19 -c:a copy -movflags +faststart "${path.join(out, "anuncio_1x1.mp4")}"`);
  execSync(`ffmpeg -loglevel error -y -i "${mp4}" -filter_complex "[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30[bg];[0:v]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0" -c:v libx264 -pix_fmt yuv420p -crf 19 -c:a copy -movflags +faststart "${path.join(out, "anuncio_16x9.mp4")}"`);
  fs.rmSync(frames, { recursive: true, force: true });
  console.log("ok", fs.readdirSync(out));
})();
