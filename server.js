const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function send404(res, requestedPath) {
  const custom404 = path.join(ROOT, '404.html');
  fs.readFile(custom404, (err, content) => {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (!err) {
      res.end(content);
    } else {
      res.end(`<h1>404 Not Found</h1><p>Cannot find ${escapeHtml(requestedPath)}</p>`);
    }
  });
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let cleanUrl = (req.url || '/').split('?')[0].split('#')[0];
  try {
    cleanUrl = decodeURIComponent(cleanUrl);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (cleanUrl === '/' || cleanUrl === '') {
    cleanUrl = '/index.html';
  }

  // Strict directory traversal prevention
  const resolvedPath = path.resolve(ROOT, '.' + cleanUrl);
  if (resolvedPath !== ROOT && !resolvedPath.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  // Block hidden dotfiles/directories and sensitive dev files in local preview
  const relativePath = path.relative(ROOT, resolvedPath);
  const segments = relativePath.split(path.sep);
  if (segments.some(seg => seg.startsWith('.')) || ['server.js', 'supabase-schema.sql'].includes(relativePath)) {
    send404(res, cleanUrl);
    return;
  }

  let filePath = resolvedPath;

  fs.stat(filePath, (err, stats) => {
    if (err) {
      send404(res, cleanUrl);
      return;
    }

    if (stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        if (readErr.code === 'ENOENT') {
          send404(res, cleanUrl);
        } else {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Internal Server Error');
        }
        return;
      }

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(req.method === 'HEAD' ? undefined : content);
    });
  });
});

server.listen(PORT, () => {
  console.log(`HotBone Official Web Server running at: http://localhost:${PORT}`);
  console.log(`Open in browser: http://localhost:${PORT}/index.html`);
});
