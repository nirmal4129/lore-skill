#!/usr/bin/env node
/**
 * Zero-dependency Headless Chromium CDP -> FFmpeg Renderer for HTML5 Canvas Documentaries.
 * Calls window.renderFrame(t) deterministically at 24 fps, extracts raw PNG frames via CDP,
 * and encodes a 1080p MP4 with mixed audio (or generates preview contact sheets).
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const CHROME_BIN =
  process.env.CHROME_BIN ||
  '/home/nirmal/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

function parseArgs(argv) {
  const args = { fps: 24, width: 1920, height: 1080, preview: false, render: false, fast: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--preview') args.preview = true;
    else if (a === '--render') args.render = true;
    else if (a === '--fast') args.fast = true;
    else if (a === '--dir') args.dir = path.resolve(argv[++i]);
    else if (a === '--dur') args.dur = parseFloat(argv[++i]);
    else if (a === '--fps') args.fps = parseInt(argv[++i], 10);
    else if (a === '--audio') args.audio = path.resolve(argv[++i]);
    else if (a === '--out') args.out = path.resolve(argv[++i]);
    else if (a === '--samples') args.samples = argv[++i].split(',').map(Number);
  }
  if (!args.dir) throw new Error('--dir <project_dir> is required');
  return args;
}

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ttf': 'font/ttf',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
  };
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(rootDir, cleanPath === '/' ? 'index.html' : cleanPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

async function connectCDP(port) {
  let targets = [];
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      targets = await res.json();
      if (targets.length && targets[0].webSocketDebuggerUrl) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  const wsUrl = targets[0]?.webSocketDebuggerUrl;
  if (!wsUrl) throw new Error('Could not connect to headless Chromium CDP');

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const runtimeErrors = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.exceptionThrown') {
      const desc = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text || 'Unknown JS exception';
      runtimeErrors.push(desc);
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  return { ws, send, runtimeErrors };
}

async function run() {
  const args = parseArgs(process.argv);
  const { srv, port } = await startStaticServer(args.dir);
  const cdpPort = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(
    CHROME_BIN,
    [
      '--headless',
      `--remote-debugging-port=${cdpPort}`,
      `--window-size=${args.width},${args.height}`,
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--hide-scrollbars',
      `http://127.0.0.1:${port}/`,
    ],
    { stdio: 'ignore' }
  );

  try {
    const { ws, send, runtimeErrors } = await connectCDP(cdpPort);
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: args.width,
      height: args.height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for window.READY === true
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (runtimeErrors.length) throw new Error(`Page JS error before READY: ${runtimeErrors[0]}`);
      const r = await send('Runtime.evaluate', { expression: 'Boolean(window.READY && window.renderFrame)', returnByValue: true });
      if (r.result?.value) { ready = true; break; }
      await new Promise((res) => setTimeout(res, 100));
    }
    if (!ready) throw new Error('Timed out waiting for window.READY && window.renderFrame (check ES module imports/console)');

    const grabFrameDataUrl = async (t, mime = 'image/png') => {
      const r = await send('Runtime.evaluate', {
        expression: `window.renderFrame(${t}); document.querySelector('canvas').toDataURL('${mime}', 0.96)`,
        returnByValue: true,
      });
      if (r.exceptionDetails) {
        throw new Error(`Canvas render error at t=${t}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
      }
      const b64 = r.result.value.split(',')[1];
      return Buffer.from(b64, 'base64');
    };

    if (args.preview) {
      const prevDir = path.join(args.dir, 'previews');
      fs.mkdirSync(prevDir, { recursive: true });
      const ts = args.samples || [0.8, 3.5, 8.0, 14.2, 18.0];
      for (let i = 0; i < ts.length; i++) {
        const buf = await grabFrameDataUrl(ts[i], 'image/png');
        fs.writeFileSync(path.join(prevDir, `frame_${String(i + 1).padStart(2, '0')}.png`), buf);
      }
      console.log(`Rendered ${ts.length} preview frames in ${prevDir}`);
    }

    if (args.render) {
      if (!args.dur || !args.out) throw new Error('--dur and --out required for --render');
      fs.mkdirSync(path.dirname(args.out), { recursive: true });
      const tmpOut = `${args.out}.tmp.mp4`;
      const total = Math.round(args.dur * args.fps);
      const mime = args.fast ? 'image/jpeg' : 'image/png';
      const vcodec = args.fast ? 'mjpeg' : 'png';
      const ffArgs = [
        '-y',
        '-f', 'image2pipe', '-vcodec', vcodec, '-r', String(args.fps), '-i', '-',
        ...(args.audio && fs.existsSync(args.audio) ? ['-i', args.audio, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
        '-c:v', 'libx264', '-preset', args.fast ? 'veryfast' : 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-f', 'mp4', tmpOut,
      ];
      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f < total; f++) {
        const buf = await grabFrameDataUrl(f / args.fps, mime);
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
        if (f % (args.fps * 5) === 0) console.log(`Frame ${f}/${total} (${(f / args.fps).toFixed(1)}s)`);
      }
      ff.stdin.end();
      const code = await new Promise((r) => ff.on('close', r));
      if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
      fs.renameSync(tmpOut, args.out);
      console.log(`Encoded MP4 -> ${args.out}`);
    }

    ws.close();
  } finally {
    chrome.kill('SIGKILL');
    srv.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
