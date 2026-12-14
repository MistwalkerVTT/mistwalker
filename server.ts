import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import fs from "fs";
import multer from "multer";
import { aiRouter } from "./server/aiRoutes";
import { ddbRouter } from "./server/ddbRoutes";
import { settingsRouter } from "./server/settingsRoutes";
import cors from "cors";
import compression from "compression";
import { DdbHpSyncDaemon } from "./server/ddbCampaignService";
import { DdbGameLogDaemon } from "./server/ddbGameLogDaemon";
import { repairMonsterToken } from "./src/data/srdMonstersCatalog";
import { registerArenaPvpSocketHandlers } from "./server/arenaPvpManager";
import { forgeBeyondRouter, initForgeBeyondServer } from "./server/forgebeyond/router";



// Process crash guards to keep the server alive through network/AI spikes
process.on('uncaughtException', (err) => {
  console.error('[Server Uncaught Exception]:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server Unhandled Rejection]:', reason);
});

// Ensure uploads directory exists (supports optional Railway persistent volume at UPLOADS_PERSISTENT_DIR)
const uploadsDir = path.resolve(process.cwd(), 'uploads');
const persistentUploadsDir = process.env.UPLOADS_PERSISTENT_DIR
  ? path.resolve(process.env.UPLOADS_PERSISTENT_DIR)
  : null;
const activeUploadsWriteDir = persistentUploadsDir || uploadsDir;
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (persistentUploadsDir && !fs.existsSync(persistentUploadsDir)) {
  fs.mkdirSync(persistentUploadsDir, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, activeUploadsWriteDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname) || (file.mimetype.includes('video') ? '.mp4' : '.png');
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 200 * 1024 * 1024 } // 200MB limit
});

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    maxHttpBufferSize: 1e8, // 100MB
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Initialize D&D Beyond real-time HP synchronization daemon & GameLog dice daemon
  DdbHpSyncDaemon.getInstance().init(io);
  DdbGameLogDaemon.getInstance().init(io);

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;


  // Enable fast, low-CPU gzip compression (level 1 uses ~5x less CPU than default level 6)
  // and skip already-compressed media files
  app.use(compression({
    level: 1,
    threshold: 1024,
    filter: (req, res) => {
      if (/\.(mp3|ogg|wav|webm|mp4|jpg|jpeg|png|webp|gif|woff2?)$/i.test(req.path)) {
        return false;
      }
      return compression.filter(req, res);
    }
  }));

  // Enable CORS with credentials support
  app.use(cors({
    origin: true,
    credentials: true
  }));

  // Lightweight request logging (skip high-frequency health checks and static assets)
  app.use((req, res, next) => {
    if (
      req.url !== '/api/health' &&
      !req.url.startsWith('/assets/') &&
      !req.url.startsWith('/audio/') &&
      !req.url.startsWith('/jb2a/') &&
      req.url !== '/favicon.ico'
    ) {
      console.log(`[Server] ${req.method} ${req.url}`);
    }
    next();
  });

  // Body parsers with high limits for large tactical maps
  app.use(express.json({ limit: '200mb' }));
  app.use(express.urlencoded({ limit: '200mb', extended: true }));
  // Guard against malformed JSON bodies
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && (err as any).status === 400 && 'body' in err) {
      console.warn(`[Server] Bad JSON body rejected on ${req.method} ${req.url}:`, err.message);
      return res.status(400).json({ error: 'Malformed JSON payload' });
    }
    next(err);
  });

  // API Router - Define early
  const apiRouter = express.Router();

  // Health check
  apiRouter.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  apiRouter.get("/ping", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Upload route supporting any field name ('map', 'file', 'token', etc.)
  apiRouter.post("/upload", (req, res) => {
    console.log(`[Server] POST /api/upload - Processing`);
    upload.any()(req, res, (err) => {
      if (err) {
        console.error("[Server] Multer error:", err);
        return res.status(400).json({ 
          error: err instanceof multer.MulterError ? `Multer error: ${err.message}` : (err.message || "Upload error") 
        });
      }

      const files = req.files as Express.Multer.File[] | undefined;
      const file = (files && files.length > 0) ? files[0] : req.file;

      if (!file) {
        console.error("[Server] Upload failed: No file in request");
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const fileUrl = `/uploads/${file.filename}`;
      console.log(`[Server] Upload successful: ${fileUrl} (${file.size} bytes)`);
      res.json({ url: fileUrl });
    });
  });

  // Delete uploaded file from server disk (non-blocking async I/O)
  apiRouter.delete("/upload", async (req, res) => {
    try {
      const fileUrl = (req.query.url as string) || (req.body?.url as string);
      if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) {
        return res.status(400).json({ error: 'Invalid file url' });
      }
      const filename = path.basename(fileUrl.split('?')[0]);
      const filePath = path.join(uploadsDir, filename);
      try {
        await fs.promises.unlink(filePath);
        console.log(`[Server] Deleted file from disk: ${filePath}`);
      } catch (unlinkErr: any) {
        if (unlinkErr?.code !== 'ENOENT') throw unlinkErr;
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error("[Server] DELETE /api/upload error:", err);
      res.status(500).json({ error: err.message || "Failed to delete file" });
    }
  });

  // Fallback endpoint for base64 uploads (converts base64 data to server-hosted file via async I/O)
  apiRouter.post("/upload-base64", async (req, res) => {
    try {
      const { base64, filename, type = 'map' } = req.body || {};
      if (!base64 || typeof base64 !== 'string') {
        return res.status(400).json({ error: "Missing base64 data string" });
      }

      let dataBuffer: Buffer;
      let ext = '.png';

      if (base64.startsWith('data:')) {
        const matches = base64.match(/^data:([^;]+);base64,(.+)$/);
        if (matches) {
          const mime = matches[1];
          if (mime.includes('jpeg') || mime.includes('jpg')) ext = '.jpg';
          else if (mime.includes('webp')) ext = '.webp';
          else if (mime.includes('video/mp4')) ext = '.mp4';
          else if (mime.includes('video/webm')) ext = '.webm';
          else if (mime.includes('pdf')) ext = '.pdf';
          dataBuffer = Buffer.from(matches[2], 'base64');
        } else {
          const commaIdx = base64.indexOf(',');
          dataBuffer = Buffer.from(base64.substring(commaIdx + 1), 'base64');
        }
      } else {
        dataBuffer = Buffer.from(base64, 'base64');
      }

      const cleanName = (filename || `${type}_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
      const uniqueName = `${cleanName}-${Date.now()}-${Math.round(Math.random() * 1E6)}${ext}`;
      const destPath = path.join(activeUploadsWriteDir, uniqueName);

      await fs.promises.writeFile(destPath, dataBuffer);
      const fileUrl = `/uploads/${uniqueName}`;
      console.log(`[Server] Base64 upload converted to static file: ${fileUrl} (${dataBuffer.length} bytes)`);
      res.json({ url: fileUrl, size: dataBuffer.length });
    } catch (err: any) {
      console.error("[Server] /upload-base64 error:", err);
      res.status(500).json({ error: err.message || "Failed to process base64 upload" });
    }
  });

  apiRouter.all("/upload", (req, res) => {
    res.status(405).json({ error: "Method not allowed. Use POST." });
  });

  // AI service routes
  apiRouter.use("/ai", aiRouter);
  apiRouter.use("/ddb", ddbRouter);
  apiRouter.use("/settings", settingsRouter);
  apiRouter.use("/", forgeBeyondRouter);

  // Local JB2A asset cache directory
  const jb2aCacheDir = path.resolve(process.cwd(), 'uploads', 'jb2a_cache');
  if (!fs.existsSync(jb2aCacheDir)) {
    fs.mkdirSync(jb2aCacheDir, { recursive: true });
  }

  // JB2A Animated Asset Streaming & Cache Proxy (guarantees video/webm MIME and 206 byte-range streaming)
  apiRouter.get("/effects/asset", async (req, res) => {
    try {
      const rawPath = String(req.query.path || '');
      if (!rawPath) {
        return res.status(400).send('Missing path parameter');
      }

      const cleanPath = rawPath.replace(/^(\/?modules\/JB2A_DnD5e\/)?/, '').replace(/^\/+/, '');
      if (cleanPath.includes('..')) {
        return res.status(403).send('Invalid path');
      }

      const cacheKey = cleanPath.replace(/[^a-zA-Z0-9._-]/g, '_');
      const localFilePath = path.join(jb2aCacheDir, cacheKey);

      const isWebm = cleanPath.endsWith('.webm');
      const isWebp = cleanPath.endsWith('.webp');
      const contentType = isWebm ? 'video/webm' : (isWebp ? 'image/webp' : 'application/octet-stream');

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      if (fs.existsSync(localFilePath)) {
        const stat = fs.statSync(localFilePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = (end - start) + 1;
          const file = fs.createReadStream(localFilePath, { start, end });
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': contentType,
          });
          return file.pipe(res);
        } else {
          res.setHeader('Content-Type', contentType);
          res.setHeader('Content-Length', fileSize);
          return fs.createReadStream(localFilePath).pipe(res);
        }
      }

      // Fetch upstream from official JB2A raw repository
      const upstreamUrl = `https://raw.githubusercontent.com/Jules-Bens-Aa/JB2A_DnD5e/main/${cleanPath}`;
      const upstreamRes = await fetch(upstreamUrl);
      if (!upstreamRes.ok) {
        return res.status(upstreamRes.status).send(`Upstream error: ${upstreamRes.statusText}`);
      }

      const buffer = Buffer.from(await upstreamRes.arrayBuffer());
      fs.writeFile(localFilePath, buffer, (err) => {
        if (err) console.warn('[JB2A Cache] Write failed:', err.message);
      });

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (err: any) {
      console.error('[JB2A Proxy Error]:', err.message);
      res.status(500).send('Error streaming JB2A asset');
    }
  });

  // Token Avatar Proxy & Cache (solves third-party CORS / CDN canvas-tainting for D&D Beyond & external avatars)
  const tokenCacheDir = path.resolve(process.cwd(), 'uploads', 'token_cache');
  if (!fs.existsSync(tokenCacheDir)) {
    fs.mkdirSync(tokenCacheDir, { recursive: true });
  }
  const tokenProxyInFlight = new Map<string, Promise<{ buffer: Buffer; contentType: string } | null>>();

  apiRouter.get("/token-proxy", async (req, res) => {
    try {
      const rawUrl = String(req.query.url || '').trim();
      if (!rawUrl || !rawUrl.startsWith('http')) {
        return res.status(400).send('Invalid or missing image url');
      }

      const cacheKey = rawUrl.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-180);
      const localFilePath = path.join(tokenCacheDir, cacheKey);

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      if (fs.existsSync(localFilePath)) {
        const stat = fs.statSync(localFilePath);
        res.setHeader('Content-Length', stat.size);
        const lowerKey = cacheKey.toLowerCase();
        res.setHeader('Content-Type', lowerKey.endsWith('.jpg') || lowerKey.endsWith('.jpeg') ? 'image/jpeg' : lowerKey.endsWith('.webp') ? 'image/webp' : 'image/png');
        return fs.createReadStream(localFilePath).pipe(res);
      }

      // Deduplicate concurrent upstream fetches when 7+ players join simultaneously
      let pending = tokenProxyInFlight.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const upstreamRes = await fetch(rawUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
            }
          });
          if (!upstreamRes.ok) return null;
          const contentType = upstreamRes.headers.get('content-type') || 'image/png';
          const buffer = Buffer.from(await upstreamRes.arrayBuffer());
          fs.writeFile(localFilePath, buffer, (err) => {
            if (err) console.warn('[Token Proxy Cache] Write failed:', err.message);
          });
          return { buffer, contentType };
        })().finally(() => {
          tokenProxyInFlight.delete(cacheKey);
        });
        tokenProxyInFlight.set(cacheKey, pending);
      }

      const result = await pending;
      if (!result) {
        return res.status(502).send('Upstream image error');
      }

      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Length', result.buffer.length);
      res.send(result.buffer);
    } catch (err: any) {
      console.error('[Token Proxy Error]:', err.message);
      res.status(500).send('Error proxying token image');
    }
  });

  // On-demand WebP Battlemap Optimizer for Players (shrinks 8-23MB JPEGs -> ~1-2MB WebP, cached on disk & Edge CDN)
  const optimizedMapCacheDir = path.resolve(process.cwd(), 'uploads', 'optimized_cache');
  if (!fs.existsSync(optimizedMapCacheDir)) {
    fs.mkdirSync(optimizedMapCacheDir, { recursive: true });
  }
  const mapOptimizeInFlight = new Map<string, Promise<string | null>>();

  apiRouter.get("/map-optimized", async (req, res) => {
    try {
      const rawUrl = String(req.query.url || '').trim();
      const maxDim = Math.max(1024, Math.min(8192, parseInt(String(req.query.max || '4096'), 10) || 4096));
      const isUploadUrl = rawUrl.startsWith('/uploads/');
      const isCampaign3dUrl = rawUrl.startsWith('/assets/dungeon3d/campaigns/');
      if (!isUploadUrl && !isCampaign3dUrl) {
        return res.status(400).json({ error: 'Only /uploads/ or /assets/dungeon3d/campaigns/ paths can be optimized' });
      }
      const filename = path.basename(rawUrl.split('?')[0]);
      if (!filename || filename === '.' || filename === '..' || !/\.(jpe?g|png|webp|jfif)$/i.test(filename)) {
        return res.redirect(302, rawUrl);
      }

      const addon3dCampaignsDir = path.resolve(process.cwd(), '../Mistwalker 3D/public/assets/dungeon3d/campaigns');
      const baseNoExt = filename.replace(/\.(jpe?g|png|webp|jfif)$/i, '');
      const altFilenames = [filename, `${baseNoExt}.jpg`, `${baseNoExt}.jpeg`, `${baseNoExt}.webp`, `${baseNoExt}.png`];
      const candidates = isCampaign3dUrl
        ? altFilenames.flatMap((fn) => [
            path.join(addon3dCampaignsDir, fn),
            path.resolve(process.cwd(), 'public', 'assets', 'dungeon3d', 'campaigns', fn),
            path.resolve(process.cwd(), 'dist', 'assets', 'dungeon3d', 'campaigns', fn),
          ])
        : [
            ...(persistentUploadsDir ? [path.join(persistentUploadsDir, filename)] : []),
            path.join(uploadsDir, filename),
            path.resolve(process.cwd(), 'dist', 'uploads', filename),
            path.resolve(process.cwd(), 'public', 'uploads', filename)
          ];
      const sourcePath = candidates.find(p => fs.existsSync(p));
      if (!sourcePath) {
        return res.redirect(302, rawUrl);
      }

      const cacheFile = path.join(optimizedMapCacheDir, `${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}_${maxDim}.webp`);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Type', 'image/webp');

      if (fs.existsSync(cacheFile)) {
        return res.sendFile(cacheFile, { maxAge: '365d', immutable: true });
      }

      let job = mapOptimizeInFlight.get(cacheFile);
      if (!job) {
        job = (async () => {
          try {
            const sharpMod: any = await import('sharp');
            const sharp = sharpMod.default || sharpMod;
            await sharp(sourcePath)
              .rotate()
              .resize({ width: maxDim, height: maxDim, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 90, effort: 3 })
              .toFile(cacheFile);
            return cacheFile;
          } catch (err: any) {
            console.warn('[Map Optimizer] Falling back to original:', err?.message || err);
            return null;
          }
        })().finally(() => {
          mapOptimizeInFlight.delete(cacheFile);
        });
        mapOptimizeInFlight.set(cacheFile, job);
      }

      const outPath = await job;
      if (outPath && fs.existsSync(outPath)) {
        return res.sendFile(outPath, { maxAge: '365d', immutable: true });
      }
      return res.redirect(302, rawUrl);
    } catch (err: any) {
      console.warn('[Map Optimizer] Error:', err?.message || err);
      return res.status(500).json({ error: 'Map optimization error' });
    }
  });

  // Optional @mistwalker/3d AI tile & Wall Forge routes (mounted before /api 404 catch-all)
  if (process.env.VITE_ENABLE_3D === 'true') {
    const addon3DRootEarly = path.resolve(process.cwd(), '../Mistwalker 3D');
    const dungeon3dAssetsDirEarly = path.join(addon3DRootEarly, 'public', 'assets', 'dungeon3d');
    const compiledRoutesPath = path.resolve(process.cwd(), 'dist-server', '3dRoutes.cjs');
    const localRoutesPath = path.join(addon3DRootEarly, 'server', '3dRoutes.ts');
    const bundledRoutesPath = path.resolve(process.cwd(), 'packages', 'mistwalker-3d', 'server', '3dRoutes.ts');
    const routes3DPath =
      process.env.NODE_ENV === 'production' && fs.existsSync(compiledRoutesPath)
        ? compiledRoutesPath
        : fs.existsSync(localRoutesPath)
        ? localRoutesPath
        : bundledRoutesPath;
    if (fs.existsSync(routes3DPath)) {
      try {
        const { pathToFileURL } = await import('url');
        const mod3d = await import(/* @vite-ignore */ pathToFileURL(routes3DPath).href);
        const createRouter = mod3d.create3DRouter || mod3d.default?.create3DRouter;
        if (typeof createRouter === 'function') {
          const aiDir = fs.existsSync(dungeon3dAssetsDirEarly)
            ? path.join(dungeon3dAssetsDirEarly, 'ai')
            : path.resolve(process.cwd(), 'uploads', 'dungeon3d_ai');
          apiRouter.use('/3d', createRouter({ aiAssetsDir: aiDir }));
          console.log('[MistWalker 3D] Add-on routes mounted at /api/3d');
        }
      } catch (err) {
        console.warn('[MistWalker 3D] Could not mount 3dRoutes:', err);
      }
    }
  }

  // Mount API router
  app.use("/api", apiRouter);

  // Cache missing upload filenames (5 min TTL) and deduplicate concurrent Firestore recovery scans
  const uploadMissingCache = new Map<string, number>();
  const uploadRecoveryInFlight = new Map<string, Promise<string | null>>();
  const UPLOAD_MISSING_TTL_MS = 5 * 60 * 1000;

  // Serve static uploads with automatic Firestore asset restoration on container restart
  app.get('/uploads/:filename', async (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!filename || filename === '.' || filename === '..') {
      return res.status(400).json({ error: 'Invalid upload filename' });
    }
    let filePath = persistentUploadsDir
      ? path.join(persistentUploadsDir, filename)
      : path.join(uploadsDir, filename);

    // Check uploadsDir, dist/uploads, and public/uploads
    if (!fs.existsSync(filePath)) {
      const repoUploads = path.join(uploadsDir, filename);
      const distUploads = path.resolve(process.cwd(), 'dist', 'uploads', filename);
      const publicUploads = path.resolve(process.cwd(), 'public', 'uploads', filename);
      if (fs.existsSync(repoUploads)) {
        filePath = repoUploads;
      } else if (fs.existsSync(distUploads)) {
        filePath = distUploads;
      } else if (fs.existsSync(publicUploads)) {
        filePath = publicUploads;
      }
    }

    // Set CORS, byte-range, and browser disk cache headers for high-performance asset loading
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');

    // Explicit MIME types to ensure .jfif and all images are served as proper image types (never application/octet-stream)
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.jfif': 'image/jpeg',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.pdf': 'application/pdf',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg'
    };
    if (mimeTypes[ext]) {
      res.setHeader('Content-Type', mimeTypes[ext]);
    }

    if (fs.existsSync(filePath)) {
      return res.sendFile(filePath, { maxAge: '30d', immutable: true });
    }

    // Fast path for HEAD probes: never run a multi-second Firestore collection scan on HEAD
    if (req.method === 'HEAD') {
      return res.status(404).end();
    }

    const isVideo = /\.(mp4|webm|m4v|mov|ogv)$/i.test(filename);
    const cachedMissingAt = uploadMissingCache.get(filename);
    if (cachedMissingAt && Date.now() - cachedMissingAt < UPLOAD_MISSING_TTL_MS) {
      return res.status(404).json({ error: `Upload ${filename} not found` });
    }

    console.log(`[Server] Upload file missing on disk: ${filename} (isVideo: ${isVideo}). Attempting Firestore recovery...`);

    // For video files, do NOT write an image thumbnail base64 string to the .mp4 file
    // Doing so corrupts the video container format.
    if (!isVideo) {
      try {
        let recoveryPromise = uploadRecoveryInFlight.get(filename);
        if (!recoveryPromise) {
          recoveryPromise = (async (): Promise<string | null> => {
            const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
            if (!fs.existsSync(configPath)) return null;

            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            const { initializeApp, getApps } = await import('firebase/app');
            const { getFirestore, collection, getDocs } = await import('firebase/firestore');
            const fbApp = getApps().length ? getApps()[0] : initializeApp(config);
            const db = getFirestore(fbApp, config.firestoreDatabaseId);

            // Check uploadedAssets collection
            const isBetaServer = process.env.APP_ENV === 'beta' || process.env.RENDER_SERVICE_ID === 'srv-dbhqc7afngtc73cau1i0' || process.env.IS_BETA === 'true';
            const assetsSnap = await getDocs(collection(db, 'uploadedAssets'));
            let foundDataUrl: string | null = null;

            assetsSnap.forEach(d => {
              const data = d.data();
              const isBetaDoc = Boolean(d.id.startsWith('beta_') || data.isBeta);
              if (isBetaServer ? !isBetaDoc : isBetaDoc) return;
              if (data.url && (data.url.endsWith(filename) || path.basename(data.url) === filename)) {
                if (data.url && typeof data.url === 'string' && data.url.startsWith('data:image') && data.url.length > 100000) {
                  foundDataUrl = data.url;
                }
              }
            });

            // If not in uploadedAssets, check monsters collection
            if (!foundDataUrl) {
              const monSnap = await getDocs(collection(db, 'monsters'));
              monSnap.forEach(d => {
                const mon = d.data();
                const isBetaDoc = Boolean(d.id.startsWith('beta_') || mon.isBeta);
                if (isBetaServer ? !isBetaDoc : isBetaDoc) return;
                if (mon?.avatarUrl && (mon.avatarUrl.endsWith(filename) || path.basename(mon.avatarUrl) === filename)) {
                  if (typeof mon.avatarUrl === 'string' && mon.avatarUrl.startsWith('data:image')) {
                    foundDataUrl = mon.avatarUrl;
                  }
                }
                if (!foundDataUrl && mon?.statblockImageUrl && (mon.statblockImageUrl.endsWith(filename) || path.basename(mon.statblockImageUrl) === filename)) {
                  if (typeof mon.statblockImageUrl === 'string' && mon.statblockImageUrl.startsWith('data:image')) {
                    foundDataUrl = mon.statblockImageUrl;
                  }
                }
              });
            }

            // If not in uploadedAssets or monsters, check campaigns and chapters
            if (!foundDataUrl) {
              const campSnap = await getDocs(collection(db, 'campaigns'));
              campSnap.forEach(d => {
                const camp = d.data();
                const isBetaDoc = Boolean(d.id.startsWith('beta_') || camp.isBeta);
                if (isBetaServer ? !isBetaDoc : isBetaDoc) return;
                if (camp?.chapters && Array.isArray(camp.chapters)) {
                  for (const ch of camp.chapters) {
                    if (ch.scenes && Array.isArray(ch.scenes)) {
                      for (const sc of ch.scenes) {
                        if (sc.mapUrl && (sc.mapUrl.endsWith(filename) || path.basename(sc.mapUrl) === filename)) {
                          if (sc.mapUrl && typeof sc.mapUrl === 'string' && sc.mapUrl.startsWith('data:image') && sc.mapUrl.length > 100000) {
                            foundDataUrl = sc.mapUrl;
                            break;
                          }
                        }
                        if (sc.tokens && Array.isArray(sc.tokens)) {
                          for (const tok of sc.tokens) {
                            if (tok.avatarUrl && (tok.avatarUrl.endsWith(filename) || path.basename(tok.avatarUrl) === filename)) {
                              if (tok.avatarUrl.startsWith('data:image')) {
                                foundDataUrl = tok.avatarUrl;
                                break;
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              });
            }

            if (foundDataUrl) {
              const matches = (foundDataUrl as string).match(/^data:([^;]+);base64,(.+)$/);
              if (matches) {
                fs.writeFileSync(filePath, Buffer.from(matches[2], 'base64'));
                console.log(`[Server] Successfully recovered missing image upload /uploads/${filename} from Firestore!`);
                return filePath;
              }
            }
            return null;
          })().finally(() => {
            uploadRecoveryInFlight.delete(filename);
          });
          uploadRecoveryInFlight.set(filename, recoveryPromise);
        }

        const recoveredPath = await recoveryPromise;
        if (recoveredPath && fs.existsSync(recoveredPath)) {
          return res.sendFile(recoveredPath, { maxAge: '30d', immutable: true });
        }
        uploadMissingCache.set(filename, Date.now());
      } catch (recoverErr) {
        console.warn('[Server] Failed to auto-recover upload from Firestore:', recoverErr);
      }
    } else {
      uploadMissingCache.set(filename, Date.now());
    }

    // Critical: Return 404 so missing asset never falls through to Vite index.html SPA
    return res.status(404).json({ error: `Upload ${filename} not found` });
  });

  app.use('/uploads', express.static(uploadsDir, {
    maxAge: '30d',
    immutable: true,
    setHeaders: (res, filePath) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
      const ext = path.extname(filePath).toLowerCase();
      if (ext === '.jfif' || ext === '.jpg' || ext === '.jpeg') {
        res.setHeader('Content-Type', 'image/jpeg');
      } else if (ext === '.png') {
        res.setHeader('Content-Type', 'image/png');
      } else if (ext === '.webp') {
        res.setHeader('Content-Type', 'image/webp');
      }
    }
  }));

  // Catch-all for API routes to prevent SPA fallback for missing API endpoints
  app.all("/api/*", (req, res) => {
    console.log(`[Server] 404 on API route: ${req.method} ${req.url}`);
    res.status(404).json({ error: `API endpoint ${req.method} ${req.url} not found` });
  });

  // In-memory active VTT state cache for instantaneous synchronization across DM and Player views
  let activeVttState: {
    imageFile: string | null;
    mapDimensions: { width: number; height: number };
    tokens: any[];
    walls: any[];
    reveals: any[];
    polygonReveals: any[];
    isFogVisible: boolean;
    gridVisible: boolean;
    gridOpacity: number;
    gridSize: number;
    gridOffsetX: number;
    gridOffsetY: number;
    visionConfig: any;
    roomAnnotations: any[];
    scene3d?: any;
    mapRotation: number;
    activeSceneInfo: any;
    characters: any[];
    effects: any[];
    combatants?: any[];
    combatRound?: number;
    combatTurnIndex?: number;
    showCombatTracker?: boolean;
    autoApplyMonsterDamage?: boolean;
    updatedAt: number;
  } = {
    imageFile: null,
    mapDimensions: { width: 1920, height: 1080 },
    tokens: [],
    walls: [],
    reveals: [],
    polygonReveals: [],
    isFogVisible: true,
    gridVisible: true,
    gridOpacity: 0.3,
    gridSize: 50,
    gridOffsetX: 0,
    gridOffsetY: 0,
    visionConfig: {
      enabled: true,
      explorationMemory: true,
      darknessOpacity: 1.0,
      dimVisionOpacity: 0.5,
      ambientLight: false,
      dmPreviewMode: false,
      showDoorBadges: false,
    },
    roomAnnotations: [],
    mapRotation: 0,
    activeSceneInfo: null,
    characters: [],
    effects: [],
    autoApplyMonsterDamage: true,
    updatedAt: Date.now()
  };

  // Hydrate initial VTT state from Firestore activeSession/current on server startup
  (async () => {
    try {
      const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        const { initializeApp, getApps } = await import('firebase/app');
        const { getFirestore, doc, getDoc } = await import('firebase/firestore');
        const fbApp = getApps().length ? getApps()[0] : initializeApp(config);
        const db = getFirestore(fbApp, config.firestoreDatabaseId);
        const sessSnap = await getDoc(doc(db, 'activeSession', 'current'));
        if (sessSnap.exists() && !activeVttState.imageFile) {
          const sess = sessSnap.data();
          const mapUrl = (sess.mapUrl && !String(sess.mapUrl).startsWith('blob:'))
            ? sess.mapUrl
            : (sess.mapThumbnailUrl || null);
          if (mapUrl) {
            activeVttState = {
              ...activeVttState,
              imageFile: mapUrl,
              mapDimensions: {
                width: sess.mapWidth || 1920,
                height: sess.mapHeight || 1080
              },
              tokens: Array.isArray(sess.tokens) ? sess.tokens.map((t: any) => repairMonsterToken(t)) : [],
              walls: Array.isArray(sess.walls) ? sess.walls : [],
              isFogVisible: sess.isFogVisible !== undefined ? sess.isFogVisible : true,
              gridSize: sess.gridSize || 50,
              gridOpacity: sess.gridOpacity ?? 0.3,
              visionConfig: sess.visionConfig || activeVttState.visionConfig,
              roomAnnotations: Array.isArray(sess.roomAnnotations) ? sess.roomAnnotations : [],
              scene3d: sess.scene3d,
              activeSceneInfo: {
                campaignId: sess.campaignId,
                chapterId: sess.chapterId,
                sceneId: sess.sceneId,
                sceneTitle: sess.sceneTitle,
                mapUrl: mapUrl,
                mapThumbnailUrl: sess.mapThumbnailUrl,
                mapWidth: sess.mapWidth || 1920,
                mapHeight: sess.mapHeight || 1080
              },
              updatedAt: sess.updatedAt || Date.now()
            };
            console.log(`[Server] Hydrated activeVttState from Firestore: "${sess.sceneTitle}" (${mapUrl.slice(0, 80)})`);
            io.emit("SYNC_STATE", activeVttState);
            io.emit("SYNC_IMAGE", mapUrl);
          }
        }
      }
    } catch (err) {
      console.warn('[Server] Initial Firestore state hydration notice:', err);
    }
  })();

  // Throttle REQUEST_INITIAL_STATE broadcasts to DM so 7+ simultaneous player joins don't cause 7x full-state storms
  let lastDmInitialStateRequestAt = 0;

  // Socket.io connection & synchronization handlers
  io.on("connection", (socket) => {
    console.log(`[Server] User connected: ${socket.id}`);
    let lastInitialStatePushAt = 0;

    // If active state or map already exists in memory, immediately push to newly connected client
    if (activeVttState.imageFile || activeVttState.tokens.length > 0 || activeVttState.activeSceneInfo) {
      lastInitialStatePushAt = Date.now();
      socket.emit("SYNC_STATE", activeVttState);
      if (activeVttState.imageFile) {
        socket.emit("SYNC_IMAGE", activeVttState.imageFile);
      }
    }

    // Explicit request for initial state from connecting Player View or DM view
    socket.on("REQUEST_INITIAL_STATE", () => {
      const now = Date.now();
      // Skip duplicate full-state payload if we just pushed it on connect within the last 1.5s
      if (now - lastInitialStatePushAt > 1500) {
        lastInitialStatePushAt = now;
        socket.emit("SYNC_STATE", activeVttState);
        if (activeVttState.imageFile) {
          socket.emit("SYNC_IMAGE", activeVttState.imageFile);
        }
      }
      // Only ask DM to re-push full state if server has no map yet, or at most once every 5s
      if (!activeVttState.imageFile || (now - lastDmInitialStateRequestAt > 5000)) {
        lastDmInitialStateRequestAt = now;
        socket.broadcast.emit("REQUEST_INITIAL_STATE");
      }
    });

    // DM refreshed browser - synchronize all connected players by reloading their windows
    socket.on("DM_BROWSER_REFRESHED", () => {
      console.log(`[Server] Socket ${socket.id} (DM) refreshed browser. Broadcasting FORCE_PLAYER_RELOAD to players...`);
      socket.broadcast.emit("FORCE_PLAYER_RELOAD");
    });

    // Authoritative image change synchronization
    socket.on("SYNC_IMAGE", (url: string) => {
      if (!url || url.startsWith('blob:')) return;
      console.log(`[Server] SYNC_IMAGE received: ${url.slice(0, 80)}`);
      activeVttState.imageFile = url;
      if (activeVttState.activeSceneInfo) {
        activeVttState.activeSceneInfo.mapUrl = url;
      }
      activeVttState.updatedAt = Date.now();
      socket.broadcast.emit("SYNC_IMAGE", url);
    });

    // Authoritative full or partial state synchronization
    socket.on("SYNC_STATE", (state: any) => {
      if (!state) return;

      const isPartialPatch =
        !('imageFile' in state) &&
        !('activeSceneInfo' in state) &&
        (Array.isArray(state.walls) ||
          Array.isArray(state.reveals) ||
          Array.isArray(state.polygonReveals) ||
          Array.isArray(state.effects) ||
          Array.isArray(state.boardAnimatedFeatures) ||
          Array.isArray(state.roomAnnotations) ||
          state.boardAnimatedEnabled !== undefined ||
          state.boardWeatherEffect !== undefined ||
          state.gridSize !== undefined ||
          state.gridOpacity !== undefined ||
          state.gridVisible !== undefined ||
          state.gridOffsetX !== undefined ||
          state.gridOffsetY !== undefined ||
          state.mapRotation !== undefined ||
          state.isFogVisible !== undefined ||
          state.visionConfig !== undefined ||
          state.scene3d !== undefined ||
          state.fogResetKey !== undefined);

      // Prevent an empty/uninitialized client from overwriting an active loaded map in memory
      if (!isPartialPatch && !state.imageFile && !state.activeSceneInfo?.mapUrl && activeVttState.imageFile) {
        console.log('[Server] Ignored blank SYNC_STATE: Active map session already loaded.');
        return;
      }

      if (isPartialPatch) {
        activeVttState = {
          ...activeVttState,
          ...state,
          updatedAt: Date.now()
        };
        socket.broadcast.emit("SYNC_STATE", state);
        return;
      }

      const incomingUrl = (state.imageFile && !String(state.imageFile).startsWith('blob:'))
        ? state.imageFile
        : ((state.activeSceneInfo?.mapUrl && !String(state.activeSceneInfo.mapUrl).startsWith('blob:'))
            ? state.activeSceneInfo.mapUrl
            : (state.activeSceneInfo?.mapThumbnailUrl || activeVttState.imageFile));

      const repairedTokens = Array.isArray(state.tokens)
        ? state.tokens.map((t: any) => repairMonsterToken(t))
        : activeVttState.tokens;

      console.log(`[Server] SYNC_STATE received. imageFile: ${incomingUrl?.slice(0, 80) || 'none'}, tokens: ${repairedTokens?.length || 0}`);
      activeVttState = {
        ...activeVttState,
        ...state,
        tokens: repairedTokens,
        imageFile: incomingUrl || activeVttState.imageFile,
        updatedAt: Date.now()
      };
      if (activeVttState.activeSceneInfo && incomingUrl) {
        activeVttState.activeSceneInfo.mapUrl = incomingUrl;
      }
      if (state.activeSceneInfo?.mapWidth && state.activeSceneInfo?.mapHeight) {
        activeVttState.mapDimensions = {
          width: state.activeSceneInfo.mapWidth,
          height: state.activeSceneInfo.mapHeight
        };
      }
      socket.broadcast.emit("SYNC_STATE", activeVttState);
    });

    socket.on("ADD_TOKEN", (token: any) => {
      if (token?.id && Array.isArray(activeVttState.tokens)) {
        const repaired = repairMonsterToken(token);
        if (!activeVttState.tokens.some((t: any) => t.id === repaired.id)) {
          activeVttState.tokens.push(repaired);
        }
        socket.broadcast.emit("ADD_TOKEN", repaired);
      } else {
        socket.broadcast.emit("ADD_TOKEN", token);
      }
    });

    socket.on("UPDATE_TOKEN", (data: { id: string; updates: Record<string, any> }) => {
      if (data?.id && data.updates && Array.isArray(activeVttState.tokens)) {
        activeVttState.tokens = activeVttState.tokens.map((t: any) =>
          t.id === data.id ? repairMonsterToken({ ...t, ...data.updates }) : t
        );
        socket.broadcast.emit("UPDATE_TOKEN", data);
      }
    });

    socket.on("DELETE_TOKEN", (data: { id: string } | string) => {
      const targetId = typeof data === 'string' ? data : data?.id;
      if (targetId && Array.isArray(activeVttState.tokens)) {
        activeVttState.tokens = activeVttState.tokens.filter((t: any) => t.id !== targetId);
        socket.broadcast.emit("DELETE_TOKEN", { id: targetId });
      }
    });

    socket.on("SYNC_SHAKE", (val: any) => {
      socket.broadcast.emit("SYNC_SHAKE", val);
    });

    socket.on("SYNC_LOCAL_DICE_ROLL", (data: any) => {
      socket.broadcast.emit("SYNC_LOCAL_DICE_ROLL", data);
    });

    socket.on("DDB_DICE_ROLLED", (data: any) => {
      socket.broadcast.emit("DDB_DICE_ROLLED", data);
    });

    socket.on("SYNC_AUDIO", (val: any) => {
      socket.broadcast.emit("SYNC_AUDIO", val);
    });

    socket.on("SYNC_CHAT", (val: any) => {
      socket.broadcast.emit("SYNC_CHAT", val);
    });

    socket.on("BROADCAST_ROOM_TEXT", (val: any) => {
      socket.broadcast.emit("BROADCAST_ROOM_TEXT", val);
    });

    socket.on("MAP_PING", (pingData: any) => {
      if (pingData && typeof pingData.x === 'number' && typeof pingData.y === 'number') {
        socket.broadcast.emit("MAP_PING", pingData);
      }
    });

    socket.on("HANDOUTS_SYNC", (data: any) => {
      if (data) {
        socket.broadcast.emit("HANDOUTS_SYNC", data);
      }
    });

    socket.on("HANDOUT_PRESENT", (presentation: any) => {
      socket.broadcast.emit("HANDOUT_PRESENT", presentation);
    });

    socket.on("HANDOUT_RIDDLE_GUESS", (guessData: any) => {
      if (guessData) {
        socket.broadcast.emit("HANDOUT_RIDDLE_GUESS", guessData);
      }
    });

    socket.on("HANDOUT_VIEWED", (viewData: any) => {
      if (viewData?.handoutId && viewData?.characterName) {
        socket.broadcast.emit("HANDOUT_VIEWED", viewData);
      }
    });

    socket.on("AUDIO_MIXER_SYNC", (mixerState: any) => {
      if (mixerState) {
        socket.broadcast.emit("AUDIO_MIXER_SYNC", mixerState);
      }
    });

    socket.on("SOUNDBOARD_TRIGGER", (padPayload: any) => {
      if (padPayload?.padId) {
        socket.broadcast.emit("SOUNDBOARD_TRIGGER", padPayload);
      }
    });

    socket.on("ARENA_LOBBY_ANNOUNCE", (lobbyEntry: any) => {
      if (lobbyEntry?.clientId) {
        socket.broadcast.emit("ARENA_LOBBY_ANNOUNCE", lobbyEntry);
      }
    });

    socket.on("MOVE_TOKEN", (data: any) => {
      if (data?.id && Array.isArray(activeVttState.tokens)) {
        const idx = activeVttState.tokens.findIndex((t: any) => t.id === data.id);
        if (idx !== -1) {
          activeVttState.tokens[idx] = { ...activeVttState.tokens[idx], x: data.x, y: data.y };
        }
      }
      socket.broadcast.emit("MOVE_TOKEN", data);
    });

    socket.on("PLAYER_MOVE_TOKEN", (data: any) => {
      const id = data?.tokenId || data?.id;
      const x = data?.x;
      const y = data?.y;
      if (id && Array.isArray(activeVttState.tokens)) {
        const idx = activeVttState.tokens.findIndex((t: any) => t.id === id);
        if (idx !== -1) {
          activeVttState.tokens[idx] = { ...activeVttState.tokens[idx], x, y };
        }
      }
      socket.broadcast.emit("MOVE_TOKEN", { id, x, y, distanceMovedFt: data?.distanceMovedFt });
      socket.broadcast.emit("PLAYER_MOVE_TOKEN", data);
    });

    socket.on("SYNC_TOKENS", (tokens: any) => {
      console.log(`[Server Socket] SYNC_TOKENS: count=${Array.isArray(tokens) ? tokens.length : 0}`);
      if (Array.isArray(tokens)) {
        const repaired = tokens.map((t: any) => repairMonsterToken(t));
        activeVttState.tokens = repaired;
        socket.broadcast.emit("SYNC_TOKENS", repaired);
      } else {
        socket.broadcast.emit("SYNC_TOKENS", tokens);
      }
    });

    socket.on("SYNC_COMBAT_STATE", (val: any) => {
      if (val) {
        activeVttState.combatants = val.combatants || [];
        activeVttState.combatRound = val.round || 1;
        activeVttState.combatTurnIndex = val.turnIndex || 0;
        activeVttState.showCombatTracker = val.showCombatTracker !== false;
        if (Array.isArray(val.combatants) && Array.isArray(activeVttState.tokens)) {
          activeVttState.tokens = activeVttState.tokens.map((t: any) => {
            const match = val.combatants.find((c: any) =>
              c.id === t.id ||
              c.tokenId === t.id ||
              (c.name && t.name && String(c.name).toLowerCase().trim() === String(t.name).toLowerCase().trim())
            );
            if (match && Array.isArray(match.conditions)) {
              const mergedConds = Array.from(new Set([...(t.conditions || []), ...match.conditions]));
              return { ...t, conditions: mergedConds };
            }
            return t;
          });
        }
      }
      socket.broadcast.emit("SYNC_COMBAT_STATE", val);
    });

    // Initiative rolling prompts & turn progression handlers
    socket.on("PROMPT_ROLL_INITIATIVE", (data: any) => {
      console.log(`[Server] PROMPT_ROLL_INITIATIVE broadcast: ${data?.tokens?.length || 0} tokens`);
      socket.broadcast.emit("PROMPT_ROLL_INITIATIVE", data);
    });

    socket.on("SUBMIT_INITIATIVE", (data: { tokenId: string; characterName?: string; initiative: number }) => {
      console.log(`[Server] SUBMIT_INITIATIVE: ${data?.characterName || data?.tokenId} rolled ${data?.initiative}`);
      socket.broadcast.emit("SUBMIT_INITIATIVE", data);
    });

    socket.on("PLAYER_END_TURN", (data: { tokenId?: string; name?: string }) => {
      console.log(`[Server] PLAYER_END_TURN received from ${data?.name || data?.tokenId}`);
      socket.broadcast.emit("PLAYER_END_TURN", data);
    });

    // ==========================================
    // MistWalker 4.0 Effects Engine Handlers
    // ==========================================
    socket.on("EFFECT_SPAWN", (effect: any) => {
      if (effect && effect.id) {
        if (!Array.isArray(activeVttState.effects)) activeVttState.effects = [];
        // Only retain persistent or looping effects (e.g. auras, hazard zones, lingering spells)
        // in room memory so that late-joining/reconnecting clients do not replay old one-shot bursts/projectiles!
        if (effect.isPersistent || effect.loop) {
          activeVttState.effects = activeVttState.effects.filter((e: any) => e.id !== effect.id);
          activeVttState.effects.push(effect);
        }
        socket.broadcast.emit("EFFECT_SPAWN", effect);
      }
    });

    socket.on("EFFECT_UPDATE", (data: { id: string; updates: Record<string, any> }) => {
      if (data?.id && data.updates && Array.isArray(activeVttState.effects)) {
        activeVttState.effects = activeVttState.effects.map((e: any) =>
          e.id === data.id ? { ...e, ...data.updates } : e
        );
        socket.broadcast.emit("EFFECT_UPDATE", data);
      }
    });

    socket.on("EFFECT_REMOVE", (data: { id: string } | string) => {
      const targetId = typeof data === 'string' ? data : data?.id;
      if (targetId && Array.isArray(activeVttState.effects)) {
        activeVttState.effects = activeVttState.effects.filter((e: any) => e.id !== targetId);
        socket.broadcast.emit("EFFECT_REMOVE", { id: targetId });
      }
    });

    socket.on("EFFECT_CLEAR_ALL", () => {
      activeVttState.effects = [];
      socket.broadcast.emit("EFFECT_CLEAR_ALL");
    });

    // Auto-Apply Monster Damage toggle setting
    socket.on("SET_AUTO_APPLY_MONSTER_DAMAGE", (enabled: boolean) => {
      activeVttState.autoApplyMonsterDamage = Boolean(enabled);
      console.log(`[Server] autoApplyMonsterDamage set to: ${activeVttState.autoApplyMonsterDamage}`);
      io.emit("SYNC_AUTO_APPLY_MONSTER_DAMAGE", activeVttState.autoApplyMonsterDamage);
    });

    // Targeted Healing / Damage Interaction Pipeline
    socket.on("REQUEST_TOKEN_MUTATION", (payload: {
      sourceTokenId: string;
      sourceName: string;
      targetTokenId: string;
      targetName: string;
      actionName: string;
      deltaHp: number;        // positive for heal, negative for damage
      requiresApproval: boolean;
      requestId?: string;
      isMonster?: boolean;
    }) => {
      console.log(`[Server] REQUEST_TOKEN_MUTATION: ${payload.sourceName} -> ${payload.targetName} (${payload.actionName}): ${payload.deltaHp > 0 ? '+' : ''}${payload.deltaHp} HP (requiresApproval: ${payload.requiresApproval}, isMonster: ${payload.isMonster})`);

      // If targeting a monster and autoApplyMonsterDamage is disabled:
      if (payload.isMonster && payload.deltaHp < 0 && activeVttState.autoApplyMonsterDamage === false) {
        console.log(`[Server] autoApplyMonsterDamage is OFF. Emitting MONSTER_DAMAGE_REPORT to DM without mutating HP.`);
        io.emit("MONSTER_DAMAGE_REPORT", payload);
        return;
      }

      if (!payload.requiresApproval) {
        // Auto-apply mutation without waiting for prompt approval
        if (payload.targetTokenId && Array.isArray(activeVttState.tokens)) {
          activeVttState.tokens = activeVttState.tokens.map((t: any) => {
            if (t.id === payload.targetTokenId) {
              const current = typeof t.currentHp === 'number' ? t.currentHp : (t.hp || 10);
              const max = typeof t.maxHp === 'number' ? t.maxHp : (t.hp || 10);
              const nextHp = Math.max(0, Math.min(max, current + payload.deltaHp));
              return { ...t, currentHp: nextHp, hp: nextHp };
            }
            return t;
          });
        }
        io.emit("APPLY_TOKEN_MUTATION", payload);
      } else {
        socket.broadcast.emit("TOKEN_MUTATION_PROMPT", payload);
      }
    });

    socket.on("APPROVE_TOKEN_MUTATION", (payload: {
      requestId: string;
      targetTokenId: string;
      deltaHp: number;
    }) => {
      console.log(`[Server] APPROVE_TOKEN_MUTATION accepted for ${payload.targetTokenId} (${payload.deltaHp})`);
      if (payload.targetTokenId && Array.isArray(activeVttState.tokens)) {
        activeVttState.tokens = activeVttState.tokens.map((t: any) => {
          if (t.id === payload.targetTokenId) {
            const current = typeof t.currentHp === 'number' ? t.currentHp : (t.hp || 10);
            const max = typeof t.maxHp === 'number' ? t.maxHp : (t.hp || 10);
            const nextHp = Math.max(0, Math.min(max, current + payload.deltaHp));
            return { ...t, currentHp: nextHp, hp: nextHp };
          }
          return t;
        });
      }
      io.emit("APPLY_TOKEN_MUTATION", payload);
    });

    // Real-time Remote PvP Arena Waiting Lobby & Match Sync (1v1 / 2v2)
    registerArenaPvpSocketHandlers(io, socket);

    socket.on("ARENA_CONFIG_UPDATE", (payload) => {
      io.emit("ARENA_CONFIG_UPDATE", payload);
    });

    // Lightweight WebSocket latency probe for MistWalker 3.1 live ping badge
    socket.on("PING_CHECK", (cb?: () => void) => {
      if (typeof cb === 'function') cb();
    });

    socket.on("disconnect", (reason) => {
      console.log(`[Server] User disconnected: ${socket.id} (reason: ${reason})`);
    });
  });

  // Local static JB2A animated assets directory (zero-network-latency serving)
  const jb2aLocalDir = path.join(process.cwd(), 'public', 'jb2a');
  if (fs.existsSync(jb2aLocalDir)) {
    app.use('/jb2a', express.static(jb2aLocalDir, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.webm')) {
          res.setHeader('Content-Type', 'video/webm');
        } else if (filePath.endsWith('.webp')) {
          res.setHeader('Content-Type', 'image/webp');
        }
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Accept-Ranges', 'bytes');
      }
    }));
  }

  // Mount static 3D campaign battlemaps & models whenever the sibling ../Mistwalker 3D folder exists on disk
  // so 2D and 3D modes can seamlessly share the 16 high-res Vecna & Golden Vault maps
  const addon3DRoot = path.resolve(process.cwd(), '../Mistwalker 3D');
  const dungeon3dAssetsDir = path.join(addon3DRoot, 'public', 'assets', 'dungeon3d');
  const models3dAssetsDir = path.join(addon3DRoot, 'public', 'assets', 'models3d');
  const dracoAssetsDir = path.join(addon3DRoot, 'public', 'assets', 'draco');
  if (fs.existsSync(dungeon3dAssetsDir)) {
    app.use('/assets/dungeon3d', express.static(dungeon3dAssetsDir, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }
    }));
    // Transparent extension fallback (.png -> .jpg/.webp) for legacy Firestore scenes
    app.get('/assets/dungeon3d/campaigns/:filename', (req, res, next) => {
      const fn = path.basename(req.params.filename || '');
      const base = fn.replace(/\.(jpe?g|png|webp)$/i, '');
      for (const ext of ['.jpg', '.jpeg', '.webp', '.png']) {
        const candidate = path.join(dungeon3dAssetsDir, 'campaigns', `${base}${ext}`);
        if (fs.existsSync(candidate)) {
          res.setHeader('Access-Control-Allow-Origin', '*');
          return res.sendFile(candidate);
        }
      }
      return next();
    });
  }
  if (fs.existsSync(models3dAssetsDir)) {
    app.use('/assets/models3d', express.static(models3dAssetsDir, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }
    }));
  }
  if (fs.existsSync(dracoAssetsDir)) {
    app.use('/assets/draco', express.static(dracoAssetsDir, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }
    }));
  }

  // (3D /api/3d routes are mounted earlier on apiRouter before the /api/* 404 catch-all)

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // Vite content-hashed bundles under /assets/ are immutable for 1 year
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '365d',
      immutable: true
    }));
    // Other static files (audio, icons, data) cached for 1 day; index.html never cached
    app.use(express.static(distPath, {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      }
    }));
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Final error handler to catch anything that falls through
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("[Server] Unhandled error:", err);
    if (res.headersSent) {
      return next(err);
    }
    res.status(500).json({ error: "Internal Server Error", details: err.message });
  });

  const server = httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    initForgeBeyondServer();
  });

  server.on("error", (err: any) => {
    if (err.code === "EADDRINUSE") {
      const nextPort = PORT + 1;
      console.warn(`[Server] Port ${PORT} is already in use. Retrying on port ${nextPort}...`);
      httpServer.listen(nextPort, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${nextPort}`);
      });
    } else {
      console.error("[Server] Server listen error:", err);
    }
  });
}

startServer();
