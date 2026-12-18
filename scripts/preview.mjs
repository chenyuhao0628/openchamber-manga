import { randomBytes } from 'node:crypto';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMangaService } from '../src/service/server.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const token = randomBytes(16).toString('hex');
const service = createMangaService({ token });

await new Promise<void>((resolve) => {
  service.server.listen(0, '127.0.0.1', () => resolve());
});
const addr = service.server.address();
if (!addr || typeof addr === 'string') {
  throw new Error('Failed to bind service port');
}
const servicePort = addr.port;

const PREVIEW_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>openchamber-manga 本地预览宿主</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #14161a; color: #e5e7eb; height: 100vh; display: flex; flex-direction: column; }
    header { display: flex; gap: 8px; align-items: center; padding: 10px 14px; border-bottom: 1px solid #2b2f36; flex-wrap: wrap; }
    button { padding: 6px 10px; border-radius: 6px; border: 1px solid #3b414c; background: #1f232b; color: #e5e7eb; cursor: pointer; font-size: 12px; }
    button.active { background: #3b82f6; border-color: #3b82f6; color: #fff; }
    main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 16px; overflow: auto; }
    iframe { border: 1px solid #323842; border-radius: 10px; background: #181a1f; transition: width 150ms, height 150ms; }
  </style>
</head>
<body>
  <header>
    <strong>openchamber-manga 预览</strong>
    <button data-preset="sidebar" class="active">桌面侧栏 (320×760)</button>
    <button data-preset="narrow">极窄侧栏 (280×760)</button>
    <button data-preset="phone">手机抽屉 (375×760 · coarse)</button>
    <button data-preset="page">桌面全屏 (1120×780)</button>
    <button id="themeBtn">切换深/浅主题</button>
  </header>
  <main>
    <iframe id="guest" src="/panel/index.html" sandbox="allow-scripts" style="width:320px;height:760px;"></iframe>
  </main>
  <script>
    const frame = document.getElementById('guest');
    let mode = 'dark';
    let preset = 'sidebar';
    const deviceStore = new Map();

    const PRESETS = {
      sidebar: { w: 320, h: 760, surface: 'panel', device: { formFactor: 'desktop', pointer: 'fine', insets: { top: 0, right: 0, bottom: 0, left: 0 }, keyboard: 0 } },
      narrow: { w: 280, h: 760, surface: 'panel', device: { formFactor: 'desktop', pointer: 'fine', insets: { top: 0, right: 0, bottom: 0, left: 0 }, keyboard: 0 } },
      phone: { w: 375, h: 760, surface: 'panel', device: { formFactor: 'phone', pointer: 'coarse', insets: { top: 8, right: 0, bottom: 20, left: 0 }, keyboard: 0 } },
      page: { w: 1120, h: 780, surface: 'page', device: { formFactor: 'desktop', pointer: 'fine', insets: { top: 0, right: 0, bottom: 0, left: 0 }, keyboard: 0 } },
    };

    function tokens() {
      if (mode === 'light') {
        return {
          background: '#ffffff', foreground: '#111827', muted: '#6b7280', border: '#e5e7eb',
          primary: '#2563eb', primaryForeground: '#ffffff', primaryText: '#1d4ed8',
          success: '#16a34a', successText: '#15803d', warning: '#d97706', warningText: '#b45309',
          error: '#dc2626', errorText: '#b91c1c', info: '#0284c7', infoText: '#0369a1',
          surface: '#f9fafb', surfaceHover: '#f3f4f6', focus: '#2563eb',
          font: '-apple-system, BlinkMacSystemFont, sans-serif', fontSize: 13,
          mono: 'ui-monospace, SFMono-Regular, monospace', radius: '6px',
        };
      }
      return {
        background: '#181a1f', foreground: '#eceff4', muted: '#9ca3af', border: '#2d3139',
        primary: '#3b82f6', primaryForeground: '#ffffff', primaryText: '#60a5fa',
        success: '#22c55e', successText: '#4ade80', warning: '#f59e0b', warningText: '#fbbf24',
        error: '#ef4444', errorText: '#f87171', info: '#38bdf8', infoText: '#7dd3fc',
        surface: '#1f232b', surfaceHover: '#282d37', focus: '#60a5fa',
        font: '-apple-system, BlinkMacSystemFont, sans-serif', fontSize: 13,
        mono: 'ui-monospace, SFMono-Regular, monospace', radius: '6px',
      };
    }

    function sendReady() {
      const p = PRESETS[preset];
      frame.contentWindow?.postMessage({
        channel: 'openchamber:guest',
        v: 1,
        type: 'ready',
        payload: {
          theme: { mode, tokens: tokens() },
          locale: 'zh-CN',
          directory: null,
          session: null,
          surface: p.surface,
          connection: { connected: true, account: null },
          settings: {},
          item: null,
          device: p.device,
          features: { serviceBytes: true, deviceStorage: true },
        },
      }, '*');
    }

    window.addEventListener('message', async (event) => {
      const msg = event.data;
      if (!msg || msg.channel !== 'openchamber:guest') return;
      if (msg.type === 'hello') {
        sendReady();
        return;
      }
      if (msg.type === 'service-request') {
        const { method, path, query, body, responseType } = msg.payload;
        const qs = query ? '?' + new URLSearchParams(query).toString() : '';
        const res = await fetch('/proxy' + path + qs, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body,
        });
        if (responseType === 'bytes') {
          const buf = new Uint8Array(await res.arrayBuffer());
          frame.contentWindow?.postMessage({
            channel: 'openchamber:guest', v: 1, type: 'result', id: msg.id,
            ok: true, payload: { status: res.status, bytes: buf },
          }, '*');
        } else {
          const text = await res.text();
          frame.contentWindow?.postMessage({
            channel: 'openchamber:guest', v: 1, type: 'result', id: msg.id,
            ok: true, payload: { status: res.status, body: text },
          }, '*');
        }
        return;
      }
      if (msg.type === 'storage-get') {
        frame.contentWindow?.postMessage({
          channel: 'openchamber:guest', v: 1, type: 'result', id: msg.id,
          ok: true, payload: { value: deviceStore.get(msg.payload.key) },
        }, '*');
        return;
      }
      if (msg.type === 'storage-set') {
        deviceStore.set(msg.payload.key, msg.payload.value);
        frame.contentWindow?.postMessage({
          channel: 'openchamber:guest', v: 1, type: 'result', id: msg.id, ok: true, payload: {},
        }, '*');
        return;
      }
      if (msg.type === 'toast') {
        console.log('[toast]', msg.payload);
        frame.contentWindow?.postMessage({
          channel: 'openchamber:guest', v: 1, type: 'result', id: msg.id, ok: true, payload: {},
        }, '*');
      }
    });

    document.querySelectorAll('button[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        preset = btn.dataset.preset;
        document.querySelectorAll('button[data-preset]').forEach((b) => b.classList.toggle('active', b === btn));
        const p = PRESETS[preset];
        frame.style.width = p.w + 'px';
        frame.style.height = p.h + 'px';
        sendReady();
      });
    });

    document.getElementById('themeBtn').addEventListener('click', () => {
      mode = mode === 'dark' ? 'light' : 'dark';
      sendReady();
    });
  </script>
</body>
</html>`;

const previewServer = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(PREVIEW_HTML);
    return;
  }
  if (url.pathname === '/panel/index.html') {
    const html = await readFile(path.join(rootDir, 'panel/index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }
  if (url.pathname === '/panel/main.js') {
    const js = await readFile(path.join(rootDir, 'panel/main.js'));
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end(js);
    return;
  }
  if (url.pathname.startsWith('/proxy/')) {
    const targetPath = url.pathname.slice('/proxy'.length) + url.search;
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const body = Buffer.concat(chunks);
    const upstream = await fetch(`http://127.0.0.1:${servicePort}${targetPath}`, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(req.headers['content-type'] ? { 'Content-Type': String(req.headers['content-type']) } : {}),
      },
      body: req.method !== 'GET' && req.method !== 'HEAD' && body.length > 0 ? body : undefined,
    });
    const outBuf = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
    });
    res.end(outBuf);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const previewPort = Number(process.env.PREVIEW_PORT ?? 4189);
previewServer.listen(previewPort, '127.0.0.1', () => {
  console.log(`Preview host running at http://127.0.0.1:${previewPort} (service on ${servicePort})`);
});

process.on('SIGINT', () => {
  previewServer.close();
  void service.dispose().finally(() => process.exit(0));
});
