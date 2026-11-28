import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n');
const audioDir = path.join(root, 'vendor/audio');
const audio = Object.fromEntries(fs.readdirSync(audioDir).filter(f => f.endsWith('.mp3')).map(f => [f.replace('.mp3', ''), fs.readFileSync(path.join(audioDir, f)).toString('base64')]));
const audioJs = 'const AUDIO_DATA = ' + JSON.stringify(audio) + ';';
const f1 = fs.readFileSync(path.join(root, 'vendor/Galmuri11.woff2')).toString('base64');
const f2 = fs.readFileSync(path.join(root, 'vendor/Galmuri11-Bold.woff2')).toString('base64');
const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<title>문턱</title>
<style>
@font-face{font-family:'Galmuri11';src:url(data:font/woff2;base64,${f1}) format('woff2');}
@font-face{font-family:'GalmuriB';src:url(data:font/woff2;base64,${f2}) format('woff2');}
:root{--bg:#1d1a26;}
html,body{margin:0;height:100%;background:var(--bg);overflow:hidden;}
body{display:flex;align-items:center;justify-content:center;}
canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges;outline:none;}
body{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;}
body.touch.portrait{align-items:flex-start;padding-top:max(env(safe-area-inset-top,0px),8vh);box-sizing:border-box;}
#touch[hidden]{display:none!important;}
#tpad,#tjump{position:fixed;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;touch-action:none;
  background:rgba(255,255,255,.13);border:2px solid rgba(255,255,255,.38);box-shadow:0 2px 0 rgba(0,0,0,.25);}
#tpad{left:calc(env(safe-area-inset-left,0px) + 18px);width:150px;height:72px;border-radius:18px;overflow:hidden;}
#tpad .half{flex:1;display:flex;align-items:center;justify-content:center;}
#tpad .half.l{border-right:2px solid rgba(255,255,255,.18);}
#tpad.l-on .half.l,#tpad.r-on .half.r{background:rgba(255,255,255,.22);}
#tjump{right:calc(env(safe-area-inset-right,0px) + 18px);width:84px;height:84px;border-radius:50%;align-items:center;justify-content:center;}
#tjump.on{background:rgba(255,231,163,.35);border-color:rgba(255,231,163,.8);}
#touch svg{width:26px;height:26px;fill:rgba(255,255,255,.9);shape-rendering:crispEdges;}
body.touch.portrait #tpad{width:44vw;max-width:220px;height:96px;bottom:calc(env(safe-area-inset-bottom,0px) + 12vh);}
body.touch.portrait #tjump{width:104px;height:104px;bottom:calc(env(safe-area-inset-bottom,0px) + 12vh);}
</style></head><body>
<canvas id="game" tabindex="0"></canvas>
<!-- Galmuri font (c) Lee Minseo, SIL Open Font License 1.1 -->
<!-- Audio: CC0 from OpenGameArt - Flowerbed Fields [Loop] by Zane Little Music; Happy Adventure (Loop) by TinyWorlds; 512 Sound Effects by Juhani Junkala -->
<script>
${audioJs}
${src}
</script></body></html>`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
fs.writeFileSync(path.join(root, 'index.html'), html);
const art = html
  .replace('<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">\n<title>문턱</title>', '<title>문턱</title>')
  .replace(':root{--bg:#1d1a26;}', ':root{--bg:#1d1a26;color-scheme:dark;}')
  .replace('html,body{margin:0;height:100%;background:var(--bg);overflow:hidden;}', 'html,body{margin:0;height:100%;background:var(--bg);color:#fff;overflow:hidden;}')
  .replace('</style></head><body>', '</style>')
  .replace('</script></body></html>', '</script>');
fs.writeFileSync(path.join(root, 'dist/munteok.html'), art);
console.log('built', (html.length / 1024).toFixed(0) + 'KB');
