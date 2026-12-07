#!/usr/bin/env node
/**
 * Parallel-worker Headless Chromium CDP -> FFmpeg Chunk Renderer.
 * Supports:
 *   --preview --samples 0,1,2,... [--prefix preview]
 *   --render --startFrame 0 --endFrame 4544 --fps 24 --workers 4 --audio audio/final_mix.wav --out chunks/part_1.mp4
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const CHROME_BIN =
  process.env.CHROME_BIN ||
  '/home/nirmal/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

function parseArgs(argv) {
  const args = { fps: 24, width: 1920, height: 1080, preview: false, render: false, fast: false, workers: 1, prefix: 'frame' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--preview') args.preview = true;
    else if (a === '--render') args.render = true;
    else if (a === '--fast') args.fast = true;
    else if (a === '--dir') args.dir = path.resolve(argv[++i]);
    else if (a === '--dur') args.dur = parseFloat(argv[++i]);
    else if (a === '--start') args.start = parseFloat(argv[++i]);
    else if (a === '--end') args.end = parseFloat(argv[++i]);
    else if (a === '--startFrame') args.startFrame = parseInt(argv[++i], 10);
    else if (a === '--endFrame') args.endFrame = parseInt(argv[++i], 10);
    else if (a === '--fps') args.fps = parseInt(argv[++i], 10);
    else if (a === '--workers') args.workers = Math.max(1, parseInt(argv[++i], 10));
    else if (a === '--audio') args.audio = path.resolve(argv[++i]);
    else if (a === '--out') args.out = path.resolve(argv[++i]);
    else if (a === '--prefix') args.prefix = argv[++i];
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
      const filePath = path.join(rootDir, cleanPath === '/' ? 'index.html' : cleanPath);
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
  for (let i = 0; i < 60; i++) {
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

async function launchWorker(httpPort, cdpPort, width, height) {
  const chrome = spawn(
    CHROME_BIN,
    [
      '--headless',
      `--remote-debugging-port=${cdpPort}`,
      `--window-size=${width},${height}`,
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--hide-scrollbars',
      `http://127.0.0.1:${httpPort}/`,
    ],
    { stdio: 'ignore' }
  );

  const { ws, send, runtimeErrors } = await connectCDP(cdpPort);
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: false,
  });

  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (runtimeErrors.length) throw new Error(`Page JS error before READY: ${runtimeErrors[0]}`);
    const r = await send('Runtime.evaluate', { expression: 'Boolean(window.READY && window.renderFrame)', returnByValue: true });
    if (r.result?.value) { ready = true; break; }
    await new Promise((res) => setTimeout(res, 100));
  }
  if (!ready) throw new Error('Timed out waiting for window.READY');

  const grabFrame = async (t, mime) => {
    const r = await send('Runtime.evaluate', {
      expression: `window.renderFrame(${t}); document.querySelector('canvas').toDataURL('${mime}', 0.94)`,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(`Canvas render error at t=${t}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    }
    return Buffer.from(r.result.value.split(',')[1], 'base64');
  };

  return {
    grabFrame,
    close: () => {
      try { ws.close(); } catch {}
      try { chrome.kill('SIGKILL'); } catch {}
    },
  };
}

async function renderSegment({ httpPort, cdpPort, width, height, startFrame, endFrame, fps, fast, segOut, label }) {
  const worker = await launchWorker(httpPort, cdpPort, width, height);
  try {
    const mime = fast ? 'image/jpeg' : 'image/png';
    const vcodec = fast ? 'mjpeg' : 'png';
    const ffArgs = [
      '-y',
      '-f', 'image2pipe', '-vcodec', vcodec, '-r', String(fps), '-i', '-',
      '-vf', 'scale=in_range=jpeg:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', fast ? 'veryfast' : 'medium', '-crf', '24', '-pix_fmt', 'yuv420p',
      '-g', String(fps * 2), '-an', '-f', 'mp4', segOut,
    ];
    const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString().slice(-600); });

    const total = endFrame - startFrame;
    for (let f = startFrame; f < endFrame; f++) {
      const buf = await worker.grabFrame(f / fps, mime);
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
      const done = f - startFrame + 1;
      if (done % (fps * 20) === 0 || done === total) {
        console.log(`[${label}] ${done}/${total} frames (t=${(f / fps).toFixed(1)}s)`);
      }
    }
    ff.stdin.end();
    const code = await new Promise((r) => ff.on('close', r));
    if (code !== 0) throw new Error(`ffmpeg segment ${label} failed (${code}): ${ffErr}`);
  } finally {
    worker.close();
  }
}

async function runCmd(bin, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`${bin} exited ${c}`))));
  });
}

async function run() {
  const args = parseArgs(process.argv);
  const { srv, port } = await startStaticServer(args.dir);
  const baseCdp = 9300 + Math.floor(Math.random() * 400);

  try {
    if (args.preview) {
      const worker = await launchWorker(port, baseCdp, args.width, args.height);
      try {
        const prevDir = path.join(args.dir, 'previews');
        fs.mkdirSync(prevDir, { recursive: true });
        const ts = args.samples || [0.8, 3.5, 8.0, 14.2, 18.0];
        for (let i = 0; i < ts.length; i++) {
          const buf = await worker.grabFrame(ts[i], 'image/png');
          fs.writeFileSync(path.join(prevDir, `${args.prefix}_${String(i + 1).padStart(2, '0')}.png`), buf);
        }
        console.log(`Rendered ${ts.length} preview frames in ${prevDir}`);
      } finally {
        worker.close();
      }
    }

    if (args.render) {
      if (!args.out) throw new Error('--out required for --render');
      const startFrame = Number.isInteger(args.startFrame)
        ? args.startFrame
        : Math.round((args.start || 0) * args.fps);
      const endFrame = Number.isInteger(args.endFrame)
        ? args.endFrame
        : Math.round((args.end ?? args.dur ?? 0) * args.fps);
      if (endFrame <= startFrame) throw new Error(`Invalid frame range [${startFrame}, ${endFrame})`);

      const total = endFrame - startFrame;
      const nWorkers = Math.min(args.workers, Math.max(1, Math.floor(total / 24)));
      fs.mkdirSync(path.dirname(args.out), { recursive: true });
      const tmpDir = `${args.out}.segs`;
      fs.mkdirSync(tmpDir, { recursive: true });

      const jobs = [];
      const segPaths = [];
      for (let w = 0; w < nWorkers; w++) {
        const sf = startFrame + Math.floor((w * total) / nWorkers);
        const ef = startFrame + Math.floor(((w + 1) * total) / nWorkers);
        const segOut = path.join(tmpDir, `seg_${w}.mp4`);
        segPaths.push(segOut);
        jobs.push(
          renderSegment({
            httpPort: port,
            cdpPort: baseCdp + w * 7,
            width: args.width,
            height: args.height,
            startFrame: sf,
            endFrame: ef,
            fps: args.fps,
            fast: args.fast,
            segOut,
            label: `W${w + 1}`,
          })
        );
      }

      await Promise.all(jobs);

      const listFile = path.join(tmpDir, 'concat.txt');
      fs.writeFileSync(listFile, segPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
      const startSec = startFrame / args.fps;
      const chunkDur = total / args.fps;
      const tmpOut = `${args.out}.tmp.mp4`;

      const muxArgs = [
        '-y',
        '-f', 'concat', '-safe', '0', '-i', listFile,
        ...(args.audio && fs.existsSync(args.audio)
          ? ['-ss', startSec.toFixed(6), '-t', chunkDur.toFixed(6), '-i', args.audio, '-c:a', 'aac', '-b:a', '192k', '-shortest']
          : []),
        '-c:v', 'copy',
        '-movflags', '+faststart',
        tmpOut,
      ];
      await runCmd('ffmpeg', muxArgs);
      fs.renameSync(tmpOut, args.out);
      fs.rmSync(tmpDir, { recursive: true, force: true });
      console.log(`Encoded MP4 chunk -> ${args.out} (${startSec.toFixed(2)}s - ${(endFrame / args.fps).toFixed(2)}s, ${total} frames, ${nWorkers} workers)`);
    }
  } finally {
    srv.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
