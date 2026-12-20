// Gera dist/index.html (tudo embutido) a partir de src/game.html.
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const root = path.join(__dirname, "..", "..");
const b64 = f => fs.readFileSync(f).toString("base64");
const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "ad-"));
execSync(`ffmpeg -loglevel error -y -i "${root}/assets/ui/logo.png" -vf scale=480:-1 "${tmp}/logo.png"`);
execSync(`ffmpeg -loglevel error -y -i "${root}/assets/ui/icon512.png" -vf scale=192:192 "${tmp}/icon.png"`);
let html = fs.readFileSync(path.join(__dirname, "src/game.html"), "utf8")
  .replace("__FONT__", b64(`${root}/assets/fonts/LilitaOne-Regular.ttf`))
  .replace("__LOGO__", b64(`${tmp}/logo.png`))
  .replace("__ICON__", b64(`${tmp}/icon.png`));
fs.mkdirSync(path.join(__dirname, "dist"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "dist/index.html"), html);
console.log("dist/index.html", (html.length / 1024).toFixed(0) + " KB");
// ZIP para o Google Ads (HTML5 / anúncio jogável): até 5 MB, index.html na raiz.
const zipPath = path.join(__dirname, "dist/anuncio_jogavel_google_ads.zip");
execSync(`python3 -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED); z.write(sys.argv[2],'index.html'); z.close()" "${zipPath}" "${path.join(__dirname, "dist/index.html")}"`);
console.log(path.basename(zipPath), (fs.statSync(zipPath).size / 1024).toFixed(0) + " KB");
