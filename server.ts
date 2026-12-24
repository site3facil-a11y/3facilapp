import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIp(ip: string): boolean {
  const cleaned = ip.toLowerCase().trim();
  if (net.isIPv4(cleaned)) {
    return isPrivateIpv4(cleaned);
  }
  if (net.isIPv6(cleaned)) {
    if (cleaned === '::' || cleaned === '::1') return true;
    if (cleaned.startsWith('::ffff:')) {
      return isPrivateIpv4(cleaned.slice(7));
    }
    if (cleaned.startsWith('fc') || cleaned.startsWith('fd')) return true; // ULA fc00::/7
    if (cleaned.startsWith('fe8') || cleaned.startsWith('fe9') || cleaned.startsWith('fea') || cleaned.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    return false;
  }
  return true;
}

async function validateTargetBaseUrl(rawTarget: string): Promise<string> {
  const trimmed = rawTarget.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('URL base da API 3Fácil inválida.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('A URL da API deve usar protocolo http ou https.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Endereço de servidor não permitido.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Endereços IP privados ou locais não são permitidos.');
    }
  } else {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      throw new Error(`Não foi possível resolver o domínio ${host}.`);
    }
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new Error('O domínio informado aponta para um endereço de rede privado.');
      }
    }
  }

  return parsed.origin;
}

function readRawBody(req: Request): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Proxy seguro somente para imagens usadas na geração local da arte de compartilhamento
  app.get('/api/media-proxy', async (req: Request, res: Response) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({ error: 'URL da imagem ausente.' });
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'URL da imagem inválida.' });
        return;
      }

      await validateTargetBaseUrl(parsed.origin);

      const upstream = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
      });

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.toLowerCase().startsWith('image/')) {
        res.status(415).json({ error: 'O recurso solicitado não é uma imagem.' });
        return;
      }

      const contentLength = Number(upstream.headers.get('content-length') || '0');
      if (contentLength > 10 * 1024 * 1024) {
        res.status(413).json({ error: 'Imagem excede o limite de 10 MB.' });
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > 10 * 1024 * 1024) {
        res.status(413).json({ error: 'Imagem excede o limite de 10 MB.' });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).json({ error: 'Não foi possível carregar a imagem.' });
    }
  });

  // Proxy transparente para a API REST da plataforma 3Fácil (/api/*)
  // Elimina bloqueios de CORS do navegador sem alterar ou recriar o backend da 3Fácil.
  app.use('/api', async (req: Request, res: Response) => {
    try {
      const envTarget =
        process.env.VITE_API_URL && process.env.VITE_API_URL !== 'MY_API_URL'
          ? process.env.VITE_API_URL
          : '';
      const headerTarget = req.header('x-target-api-url') || '';
      const rawTarget = envTarget || headerTarget;

      if (!rawTarget.trim()) {
        res.status(400).json({
          error: 'URL base da API 3Fácil não configurada.',
        });
        return;
      }

      let targetOrigin: string;
      try {
        targetOrigin = await validateTargetBaseUrl(rawTarget);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'URL da API inválida.',
        });
        return;
      }

      if (!req.originalUrl.startsWith('/api')) {
        res.status(400).json({ error: 'Rota de API inválida.' });
        return;
      }

      let currentUrl = `${targetOrigin}${req.originalUrl}`;
      const forwardHeaders = new Headers();

      const authHeader = req.header('authorization');
      if (authHeader) forwardHeaders.set('authorization', authHeader);

      const contentType = req.header('content-type');
      if (contentType) forwardHeaders.set('content-type', contentType);

      const accept = req.header('accept');
      if (accept) forwardHeaders.set('accept', accept);

      const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
      const bodyBuffer = hasBody ? await readRawBody(req) : undefined;
      const bodyPayload =
        hasBody && bodyBuffer && bodyBuffer.length > 0 ? new Uint8Array(bodyBuffer) : undefined;

      let upstreamRes = await fetch(currentUrl, {
        method: req.method,
        headers: forwardHeaders,
        body: bodyPayload,
        redirect: 'manual',
      });

      for (let hop = 0; hop < 2 && upstreamRes.status >= 300 && upstreamRes.status < 400; hop += 1) {
        const location = upstreamRes.headers.get('location');
        if (!location) break;

        let nextParsed: URL;
        try {
          nextParsed = new URL(location, currentUrl);
        } catch {
          break;
        }

        let validatedNextOrigin: string;
        try {
          validatedNextOrigin = await validateTargetBaseUrl(nextParsed.origin);
        } catch (err) {
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Redirecionamento não permitido.',
          });
          return;
        }

        if (!nextParsed.pathname.startsWith('/api')) {
          res.status(502).json({
            error: `O servidor redirecionou para fora da API (${nextParsed.pathname}). Verifique a URL base da API 3Fácil.`,
          });
          return;
        }

        currentUrl = `${validatedNextOrigin}${nextParsed.pathname}${nextParsed.search}`;
        upstreamRes = await fetch(currentUrl, {
          method: req.method,
          headers: forwardHeaders,
          body: bodyPayload,
          redirect: 'manual',
        });
      }

      if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
        res.status(502).json({
          error: `Excesso de redirecionamentos no servidor ${targetOrigin}. Use a URL direta (ex.: https://www.3facil.com).`,
        });
        return;
      }

      const resContentType = upstreamRes.headers.get('content-type');
      if (resContentType) {
        res.setHeader('Content-Type', resContentType);
      }

      const arrayBuf = await upstreamRes.arrayBuffer();
      res.status(upstreamRes.status).send(Buffer.from(arrayBuf));
    } catch (err) {
      res.status(503).json({
        error:
          err instanceof Error
            ? `Falha ao comunicar com o servidor da 3Fácil: ${err.message}`
            : 'Serviço temporariamente indisponível.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    // AI Studio disables HMR; ensure vite.config.ts sees DISABLE_HMR=true so it
    // does not override inline hmr:false and fall back to port 24678 WebSocket.
    process.env.DISABLE_HMR = 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 in middlewareMode with hmr:false still calls transport.connect()
    // inside /@vite/client, causing "WebSocket closed without opened." errors.
    // Serve the exact transformed module with only the WebSocket connect disabled.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const patchedCode = transformed.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware mode */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patchedCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`3Fácil Lojista rodando na porta ${PORT}`);
  });
}

startServer();
