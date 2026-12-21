import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { corsOptions } from './config/cors';
import routes from './routes';
import adminRoutes from './routes/admin.routes';
import { requestIdMiddleware } from './middlewares/request-id.middleware';
import {
  globalRateLimiter,
  ipBlockMiddleware,
} from './middlewares/rate-limit.middleware';
import {
  applyExpressTrustProxy,
  clientIpMiddleware,
} from './middlewares/client-ip.middleware';
import { connectionTrackerMiddleware } from './middlewares/connection-tracker.middleware';
import { errorMiddleware, notFoundHandler } from './middlewares/error.middleware';
import { logger } from './utils/logger';
import { ipBlacklistService } from './services/ip-blacklist.service';
import { settingsService } from './services/settings.service';
import {
  expressTrustProxySetting,
  setProxyIpConfig,
} from './utils/client-ip';
import './interfaces/express.interface';

/** Bust browser cache when any production admin SPA asset changes */
function adminAssetVersion(adminDir: string): string {
  try {
    // Production still serves full app.js via boot.js until TS migration is complete.
    const files = [
      'boot.js',
      'app.js',
      'i18n.js',
      'styles.css',
      'index.html',
      'allowed-extensions.js',
    ];
    let max = 0;
    let size = 0;
    for (const f of files) {
      try {
        const st = fs.statSync(path.join(adminDir, f));
        max = Math.max(max, st.mtimeMs);
        size += st.size;
      } catch {
        /* ignore */
      }
    }
    return `${Math.floor(max) || Date.now()}-${size}`;
  } catch {
    return String(Date.now());
  }
}

function renderAdminIndex(adminDir: string): string {
  const raw = fs.readFileSync(path.join(adminDir, 'index.html'), 'utf8');
  const v = adminAssetVersion(adminDir);
  // Only replace the explicit token — never regex-match app.js paths
  // (that would corrupt template literals like `/admin/app.js?v=${V}`).
  return raw.replaceAll('__ADMIN_ASSET_V__', v);
}

async function isAdminPanelOpen(): Promise<boolean> {
  if (!env.ADMIN_PANEL_ENABLED) return false;
  try {
    const s = await settingsService.getAll();
    return s.adminPanelEnabled;
  } catch {
    // DB down: fall back to env only
    return env.ADMIN_PANEL_ENABLED;
  }
}

export function createApp() {
  // Seed proxy IP config from env; bootstrap + policy load override with DB policy
  setProxyIpConfig({
    trustHops: env.trustProxyHops,
    source: env.PROXY_IP_SOURCE,
  });

  // Prefer already-loaded state from bootstrap; still safe if called early (tests)
  void ipBlacklistService.ensureLoaded().catch(() => undefined);

  const app = express();

  // Initial trust-proxy from env (policy rebuild updates hops at runtime)
  app.set('trust proxy', expressTrustProxySetting(env.trustProxyHops));

  void import('./services/ddos-policy.service')
    .then(({ ddosPolicyService }) => {
      ddosPolicyService.onRebuild(() => applyExpressTrustProxy(app));
      // load() is idempotent; bootstrap usually already loaded
      return ddosPolicyService.load();
    })
    .then(() => applyExpressTrustProxy(app))
    .catch(() => undefined);

  app.disable('x-powered-by');

  app.use(
    helmet({
      // Admin SPA: same-origin JS + local fonts. Element style attributes stay
      // on style-src-attr because the Admin UI sets width/layout inline.
      // style-src-elem is 'self' only (no inline <style> blocks).
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'"],
          'style-src-elem': ["'self'"],
          'style-src-attr': ["'unsafe-inline'"],
          'font-src': ["'self'", 'data:'],
          'img-src': ["'self'", 'data:', 'blob:'],
          // Media library lightbox uses blob: object URLs for <video>/<audio>
          'media-src': ["'self'", 'blob:'],
          // PDF preview iframe also uses blob:
          'frame-src': ["'self'", 'blob:'],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'base-uri': ["'self'"],
          'frame-ancestors': ["'none'"],
          'form-action': ["'self'"],
        },
      },
    }),
  );
  app.use(cors(corsOptions));
  app.use(requestIdMiddleware);
  app.use(clientIpMiddleware);
  app.use(connectionTrackerMiddleware);
  app.use(ipBlockMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).requestId,
      customProps: (req) => ({
        requestId: (req as express.Request).requestId,
      }),
      autoLogging: {
        ignore: (req) =>
          req.url === '/health' ||
          req.url === '/ready' ||
          (req.url?.startsWith('/admin') && !req.url.startsWith('/admin/api')),
      },
    }),
  );
  app.use(express.json({ limit: env.BODY_LIMIT }));
  app.use(express.urlencoded({ extended: false, limit: env.BODY_LIMIT }));
  app.use(globalRateLimiter);

  // Admin JSON API (self-gates with ensureAdminPanel)
  app.use('/admin/api', adminRoutes);

  const adminDir = path.join(process.cwd(), 'public', 'admin');
  const disabledPage = path.join(adminDir, 'disabled.html');
  /** Same-origin assets for the disabled page (no inline style/script; CSP 'self'). */
  const disabledPanelFiles: Record<string, string> = {
    '/assets/logo.svg': path.join(adminDir, 'assets', 'logo.svg'),
    '/disabled.css': path.join(adminDir, 'disabled.css'),
    '/disabled.js': path.join(adminDir, 'disabled.js'),
  };

  const sendDisabledPanelFile = (
    reqPath: string,
    res: express.Response,
    next: express.NextFunction,
  ): boolean => {
    const file = disabledPanelFiles[reqPath];
    if (!file) return false;
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(file, (err) => {
      if (err) next();
    });
    return true;
  };

  // Gate SPA when panel is off — only serve disabled page + its same-origin assets
  app.use('/admin', async (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    const open = await isAdminPanelOpen();
    if (open) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (sendDisabledPanelFile(req.path, res, next)) return;
    res.status(503).sendFile(disabledPage, (err) => {
      if (err) {
        res
          .status(503)
          .type('html')
          .send(
            '<!doctype html><meta charset="utf-8"><title>Admin off</title><link rel="stylesheet" href="/admin/disabled.css"><h1>Admin panel disabled</h1><p>Run: <code>ysk-omni admin on</code></p>',
          );
      }
    });
  });

  const sendRenderedAdminIndex = (res: express.Response) => {
    const html = renderAdminIndex(adminDir);
    res.status(200);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Length', String(Buffer.byteLength(html)));
    res.removeHeader('ETag');
    res.end(html);
  };

  const handleAdminIndex = async (
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    try {
      const open = await isAdminPanelOpen();
      if (!open) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(503).sendFile(disabledPage, (err) => {
          if (err) next();
        });
        return;
      }
      sendRenderedAdminIndex(res);
    } catch (e) {
      next(e);
    }
  };

  // Static must not emit the raw index.html (unreplaced __ADMIN_ASSET_V__).
  app.use('/admin', (req, res, next) => {
    if (req.method === 'GET' && req.path === '/index.html') {
      void handleAdminIndex(req, res, next);
      return;
    }
    next();
  });

  // Admin SPA static files (only reached when panel open)
  // no-store for JS/CSS/HTML so i18n updates always reach the browser
  app.use(
    '/admin',
    express.static(adminDir, {
      index: false, // always use dynamic index below
      etag: false,
      lastModified: false,
      maxAge: 0,
      setHeaders(res, filePath) {
        if (/\.(js|css|html|svg)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
      },
    }),
  );
  app.get(['/admin', '/admin/', '/admin/index.html'], handleAdminIndex);
  app.get(['/admin/*'], async (req, res, next) => {
    if (req.path.startsWith('/admin/api') || req.path.startsWith('/api')) {
      next();
      return;
    }
    // SPA fallback only for non-file routes
    if (path.extname(req.path)) {
      next();
      return;
    }
    await handleAdminIndex(req, res, next);
  });

  app.use(routes);

  app.use(notFoundHandler);
  app.use(errorMiddleware);

  return app;
}
