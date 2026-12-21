// Monta o vídeo de anúncio com cenas reais do jogo.
// 1) grave as cenas (ver tests/ad_video.gd): uma ou mais pastas com clips.avi + clips.json
// 2) node montar.js <pasta1> [pasta2 ...]   -> ../video/anuncio_real_9x16.mp4 (+ 1x1 e 16x9)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUTDIR = path.join(__dirname, "..", "video");
const BEAT = 60 / 107.6;            // batida da música do menu
const BAR = BEAT * 4;               // cada corte dura 4 batidas
const FPS = 30;
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });

// ---- cenas gravadas ----
const clips = {};
for (const dir of process.argv.slice(2)) {
  for (const e of JSON.parse(fs.readFileSync(path.join(dir, "clips.json"), "utf8"))) clips[e.id + (e.clip === 13 ? "_res" : "")] = { ...e, avi: path.join(dir, "clips.avi") };
}
const sec = (f) => f / FPS;
// janela de cada cena: "stage" = índice da etapa; "back" = segundos antes do fim da etapa; "speed"
function win(id, stage, back, speed, len = BAR) {
  const c = clips[id]; if (!c) throw new Error("cena não gravada: " + id);
  const st = c.stages, endF = stage + 1 < st.length ? st[stage + 1][0] - 0.65 * FPS : c.solved;
  const src = len * speed, end = sec(endF) + 0.25;
  return { avi: c.avi, t0: Math.max(sec(st[stage][0]), end - back) , src, speed, len };
}

// ---- roteiro ----
const TOTAL = 9;
const PLAN = require("./roteiro.js")({ win, clips, BAR, TOTAL, FPS });

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "montar-"));
  // sobreposições (PNG transparentes)
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto("file://" + path.join(__dirname, "overlays.html"));
  await page.evaluate(() => document.fonts.load("40px Lilita"));
  async function png(o, name) { await page.evaluate((o) => show(o), o); await page.waitForTimeout(30); const f = path.join(tmp, name + ".png"); await page.screenshot({ path: f, omitBackground: true }); return f; }
  const blank = await png({ kind: "cap", y: 0, html: "" }, "blank");
  const segs = [];
  for (let i = 0; i < PLAN.length; i++) {
    const s = PLAN[i], out = path.join(tmp, `seg${String(i).padStart(2, "0")}.mkv`);
    if (s.kind === "end") {
      const fr = path.join(tmp, "end"); fs.mkdirSync(fr);
      const n = Math.round(s.len * FPS);
      for (let k = 0; k < n; k++) { await page.evaluate((o) => show(o), { kind: "end", t: k / FPS, tap: s.tap }); await page.screenshot({ path: path.join(fr, String(k).padStart(4, "0") + ".png") }); }
      ff(["-framerate", String(FPS), "-i", path.join(fr, "%04d.png"), "-f", "lavfi", "-t", String(s.len), "-i", "anullsrc=r=48000:cl=stereo",
        "-vf", "fade=in:st=0:d=0.12:color=white,format=yuv420p", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "pcm_s16le", "-shortest", out]);
      segs.push(out); continue;
    }
    const top = s.banner ? await png({ kind: "banner", total: TOTAL, ...s.banner }, `b${i}`) : s.hook ? await png({ kind: "hook", html: s.hook }, `h${i}`) : blank;
    const cap = s.cap ? await png({ kind: "cap", ...s.cap }, `c${i}`) : blank;
    const w = s.win, D = w.len.toFixed(3);
    const zoom = s.zoom ?? 0.08;
    const fc = [
      `[0:v]setpts=(PTS-STARTPTS)/${w.speed},fps=${FPS},scale=w='2*trunc(540*(1+${zoom}*t/${D}))':h=-2:eval=frame,crop=1080:1920,fade=in:st=0:d=0.12:color=white[v0]`,
      `[1:v]format=rgba[t]`, `[v0][t]overlay=y='if(lt(t,0.18),-320+320*t/0.18,0)':eof_action=repeat[v1]`,
      `[2:v]format=rgba,fade=in:st=${s.capAt ?? 0.15}:d=0.1:alpha=1[c]`, `[v1][c]overlay=y='if(lt(t,${(s.capAt ?? 0.15) + 0.25}),70*(1-min(1,(t-${s.capAt ?? 0.15})/0.25)),0)'[v]`,
      `[0:a]asetpts=PTS-STARTPTS,atempo=${w.speed},aresample=48000,volume=${s.sfx ?? 1.4}[a]`,
    ].join(";");
    ff(["-ss", w.t0.toFixed(3), "-t", (w.src + 0.1).toFixed(3), "-i", w.avi, "-loop", "1", "-i", top, "-loop", "1", "-i", cap,
      "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", D, "-r", String(FPS), "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", "-ac", "2", out]);
    segs.push(out);
    console.log("cena", i, s.name || s.kind || "");
  }
  await b.close();

  // junta tudo
  const list = path.join(tmp, "list.txt");
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join("\n"));
  const joined = path.join(tmp, "joined.mkv");
  ff(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", joined]);
  const dur = PLAN.reduce((a, s) => a + (s.win ? s.win.len : s.len), 0);
  // whoosh em cada corte
  const whoosh = path.join(tmp, "whoosh.wav");
  ff(["-f", "lavfi", "-i", "anoisesrc=d=0.35:c=pink:a=0.6", "-af", "highpass=f=600,lowpass=f=6000,afade=t=in:d=0.12,afade=t=out:st=0.12:d=0.22", whoosh]);
  let t = 0; const cuts = [];
  for (const s of PLAN) { if (t > 0) cuts.push(t); t += s.win ? s.win.len : s.len; }
  const inputs = ["-i", joined, "-ss", "0.46", "-i", path.join(ROOT, "assets/music/menu.ogg")];
  cuts.forEach(() => inputs.push("-i", whoosh));
  const mix = cuts.map((c, k) => `[${k + 2}:a]adelay=${Math.max(0, Math.round((c - 0.12) * 1000))}:all=1,volume=0.5[w${k}]`);
  const fc = [...mix, `[1:a]volume=0.5,afade=t=out:st=${(dur - 1.5).toFixed(2)}:d=1.5[m]`,
    `[0:a][m]${cuts.map((_, k) => `[w${k}]`).join("")}amix=inputs=${cuts.length + 2}:duration=first:normalize=0,alimiter=limit=0.8:level=false[a]`].join(";");
  fs.mkdirSync(OUTDIR, { recursive: true });
  const v916 = path.join(OUTDIR, "anuncio_real_9x16.mp4");
  ff([...inputs, "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", dur.toFixed(3), "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", v916]);
  for (const [name, W, H] of [["anuncio_real_1x1.mp4", 1080, 1080], ["anuncio_real_16x9.mp4", 1920, 1080]]) {
    ff(["-i", v916, "-filter_complex", `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=30[bg];[0:v]scale=-2:${H}[fg];[bg][fg]overlay=(W-w)/2:0`,
      "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", path.join(OUTDIR, name)]);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("ok", dur.toFixed(1) + "s");
})();
