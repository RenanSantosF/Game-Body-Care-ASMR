// Roteiro do vídeo: ordem das cenas, textos e trecho de cada uma.
// "tool" escolhe a etapa (a primeira com essa ferramenta); "back" = quantos segundos
// (do jogo) antes do fim da etapa o trecho começa; "speed" = aceleração.
const RES_DELAY = 4.0; // segundos entre resolver tudo e a tela de antes/depois aparecer
module.exports = ({ win, clips, BAR, TOTAL, FPS }) => {
  const clipsJson = clips;
  const stageOf = (id, tools) => {
    const st = clipsJson[id].stages;
    for (const t of tools) { const i = st.findIndex((s) => s[1] === t); if (i >= 0) return i; }
    return 0;
  };
  const W = (id, tools, back, speed) => win(id, stageOf(id, tools), back, speed);
  const L = (level, id, name, tools, cap, opt = {}) => ({
    name, win: W(id, tools, opt.back ?? 3.0, opt.speed ?? 1.5),
    banner: { level, name, lvlText: level === TOTAL ? "NÍVEL MÁX" : undefined },
    cap: { y: opt.capY ?? 1130, html: cap, color: opt.color ?? "#fff", rot: opt.rot ?? (level % 2 ? -4 : 4) },
  });
  return [
    { name: "gancho", win: W("carbunculo", ["espremedor"], 3.0, 1.2), hook: "VOCÊ AGUENTA<b>ATÉ O FIM?</b>", zoom: 0.12 },
    L(1, "farpa", "FARPA", ["pinca"], "PUXA<br>DEVAGAR..."),
    L(2, "espinha", "ESPINHA", ["espremedor"], "ESPREME!", { color: "#fff36b" }),
    L(3, "carrapato", "CARRAPATO", ["pinca"], "ARRANCA<br>ESSE BICHO!"),
    L(4, "barba", "BARBA ENORME", ["lamina"], "QUE<br>SATISFATÓRIO!", { color: "#9ff3ff", back: 4.5 }),
    L(5, "calo", "CALO GROSSO", ["raspador"], "RASPA<br>ESSE CALO!"),
    L(6, "unha_encravada", "UNHA ENCRAVADA", ["alicate", "bisturi", "pinca"], "AI, A<br>UNHA!", { color: "#ffb3b3" }),
    L(7, "bicho_pe", "BICHO-DE-PÉ", ["pinca", "agulha"], "TEM BICHO<br>NO PÉ?!", { color: "#d6ff5a" }),
    L(8, "verme", "VERME NA PELE", ["pinca"], "PUXA O<br>VERME!", { color: "#d6ff5a" }),
    L(9, "abscesso", "PUS VERDE", ["espremedor"], "O MAIS<br>NOJENTO!", { color: "#b9ff3a", speed: 1.3 }),
    clips.abscesso_res && { name: "resultado", win: { avi: clips.abscesso_res.avi, t0: clips.abscesso_res.solved / FPS + RES_DELAY, src: BAR, speed: 1, len: BAR }, cap: { y: 1600, html: "DO NOJENTO<br>AO BRILHANTE!", color: "#ffe14d", rot: -3 }, capAt: 0.3, zoom: 0.04 },
    { kind: "end", len: BAR * 1.5, tap: 2.6 },
  ].filter(Boolean);
};
