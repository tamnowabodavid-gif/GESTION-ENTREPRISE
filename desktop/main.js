/* GESTION D'ENTREPRISE — application Windows : une fenêtre qui affiche l'application (dossier www).
   Mise à jour à chaud : la nouvelle version de l'application (fichier « -www.zip » de la dernière version GitHub) est téléchargée
   en arrière-plan dans le dossier de l'utilisateur, puis utilisée au redémarrage. Les données (cloud de l'entreprise, réglages de l'appareil) ne changent pas.
   Une version qui demande de réinstaller le programme (NATIF plus grand) n'est pas appliquée à chaud. */
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL, fileURLToPath } = require('url');
const AdmZip = require('adm-zip');
const REPO = 'tamnowabodavid-gif/GESTION-ENTREPRISE';
const NATIF = 3;
if (!app.requestSingleInstanceLock()) app.quit();
let win, dossier;
const base = () => path.join(app.getPath('userData'), 'versions');
const embarque = () => path.join(__dirname, 'www');
function versionDe(d) { try { const s = fs.readFileSync(path.join(d, 'native.js'), 'utf8'); return (s.match(/APP_VERSION='([^']+)'/) || [])[1] || '0'; } catch (e) { return '0'; } }
function cmp(a, b) { const A = String(a).replace(/^v/, '').split(/[.\-]/).map(Number), B = String(b).replace(/^v/, '').split(/[.\-]/).map(Number); for (let i = 0; i < Math.max(A.length, B.length); i++) { const d = (A[i] || 0) - (B[i] || 0); if (d) return d; } return 0; }
/* la version la plus récente disponible : celle du programme installé ou une version téléchargée */
function meilleurDossier() {
  let best = embarque(), bv = versionDe(best);
  try { for (const n of fs.readdirSync(base())) { const d = path.join(base(), n); if (!n.endsWith('.tmp') && fs.existsSync(path.join(d, 'index.html')) && cmp(versionDe(d), bv) > 0) { best = d; bv = versionDe(d); } } } catch (e) {}
  return best;
}
function creer() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 500,
    title: "GESTION D'ENTREPRISE", backgroundColor: '#f4f1ec', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: true }
  });
  Menu.setApplicationMenu(null);
  // liens externes (WhatsApp, GitHub, mises à jour) : ouverts dans le navigateur de l'ordinateur
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto|tel):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  // une version téléchargée qui ne s'ouvre pas : retour à la version du programme
  win.webContents.on('did-fail-load', () => { if (dossier !== embarque()) { dossier = embarque(); win.loadFile(path.join(dossier, 'index.html')); } });
  win.webContents.on('did-navigate', (e, url) => { if (url.startsWith('file:')) try { dossier = path.dirname(fileURLToPath(url)); } catch (x) {} });
  dossier = meilleurDossier();
  win.loadFile(path.join(dossier, 'index.html'));
  win.webContents.once('did-finish-load', () => { setTimeout(majChaud, 8000); });
  setInterval(majChaud, 6 * 3600 * 1000);
}
function pret(d, tag) { if (!win) return; const url = pathToFileURL(path.join(d, 'index.html')).href; win.webContents.executeJavaScript(`window.__hotDesk&&window.__hotDesk(${JSON.stringify(tag)},${JSON.stringify(url)})`).catch(() => {}); }
let enCours = false;
async function majChaud() {
  if (enCours) return; enCours = true;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'gestion-entreprise' } });
    if (!r.ok) return;
    const j = await r.json(), tag = String(j.tag_name || '').replace(/^v/, ''), z = (j.assets || []).find(a => /-www\.zip$/i.test(a.name));
    const natif = +(((j.body || '').match(/natif:(\d+)/) || [])[1] || 1);
    if (!z || natif > NATIF || cmp(tag, versionDe(dossier)) <= 0) return;
    const dest = path.join(base(), tag);
    if (fs.existsSync(path.join(dest, 'index.html'))) { pret(dest, tag); return; }
    const rep = await fetch(z.browser_download_url, { headers: { 'User-Agent': 'gestion-entreprise' } });
    if (!rep.ok) return;
    const buf = Buffer.from(await rep.arrayBuffer()), tmp = dest + '.tmp';
    fs.mkdirSync(base(), { recursive: true });
    fs.rmSync(tmp, { recursive: true, force: true });
    new AdmZip(buf).extractAllTo(tmp, true);
    if (!fs.existsSync(path.join(tmp, 'index.html')) || cmp(versionDe(tmp), tag) !== 0) { fs.rmSync(tmp, { recursive: true, force: true }); return; }
    fs.rmSync(dest, { recursive: true, force: true });
    fs.renameSync(tmp, dest);
    // on garde seulement la version en cours et la nouvelle
    for (const n of fs.readdirSync(base())) { const d = path.join(base(), n); if (d !== dest && d !== dossier) fs.rmSync(d, { recursive: true, force: true }); }
    pret(dest, tag);
  } catch (e) { /* hors connexion ou GitHub indisponible : on réessaie plus tard */ }
  finally { enCours = false; }
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(creer);
app.on('window-all-closed', () => app.quit());
