import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { createRepository } from './repository.js';
import { createAdminToken, requireAdmin, verifyPin } from './auth.js';
import { deleteImage, ensureStorage, localUploadRoot, saveImage } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 8787);
const repository = await createRepository();
await ensureStorage();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(compression());
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true); callback(new Error('Origin not allowed by CORS.')); } }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(localUploadRoot, { maxAge: '1y', immutable: true }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many login attempts. Try again later.' } });
const writeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false });

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/menu', async (_req, res, next) => { try { res.json(await repository.getMenu()); } catch (e) { next(e); } });

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const ok = await verifyPin(req.body?.pin);
    if (!ok) return res.status(401).json({ error: 'Incorrect admin PIN.' });
    res.json({ token: createAdminToken() });
  } catch (e) { next(e); }
});
app.get('/api/auth/verify', requireAdmin, (_req, res) => res.json({ valid: true }));

app.use('/api', writeLimiter);
app.post('/api/menu-items', requireAdmin, async (req, res, next) => { try { res.status(201).json(await repository.createItem(req.body)); } catch(e){ next(e); } });
app.patch('/api/menu-items/:id', requireAdmin, async (req, res, next) => { try { res.json(await repository.updateItem(req.params.id, req.body)); } catch(e){ next(e); } });
app.delete('/api/menu-items/:id', requireAdmin, async (req, res, next) => { try { await repository.deleteItem(req.params.id); res.status(204).end(); } catch(e){ next(e); } });
app.put('/api/menu-items/reorder', requireAdmin, async (req, res, next) => { try { res.json(await repository.reorderItems(req.body?.ids || [])); } catch(e){ next(e); } });

app.post('/api/categories', requireAdmin, async (req, res, next) => { try { res.status(201).json(await repository.createCategory(req.body)); } catch(e){ next(e); } });
app.patch('/api/categories/:id', requireAdmin, async (req, res, next) => { try { res.json(await repository.updateCategory(req.params.id, req.body)); } catch(e){ next(e); } });
app.delete('/api/categories/:id', requireAdmin, async (req, res, next) => { try { await repository.deleteCategory(req.params.id, req.query.moveTo || ''); res.status(204).end(); } catch(e){ next(e); } });
app.put('/api/categories/reorder', requireAdmin, async (req, res, next) => { try { res.json(await repository.reorderCategories(req.body?.ids || [])); } catch(e){ next(e); } });

app.put('/api/menu/import', requireAdmin, async (req, res, next) => { try { res.json(await repository.replaceAll(req.body)); } catch(e){ next(e); } });
app.post('/api/menu/reset', requireAdmin, async (_req, res, next) => { try { res.json(await repository.reset()); } catch(e){ next(e); } });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter(_req,file,cb){ const allowed=['image/png','image/jpeg','image/webp','image/svg+xml']; cb(allowed.includes(file.mimetype) ? null : new Error('Unsupported image type.'), allowed.includes(file.mimetype)); } });
function uploadRoute(folder, allowSvg) {
  return [requireAdmin, upload.single('image'), async (req,res,next)=>{ try { if(!req.file) return res.status(400).json({error:'Image file is required.'}); if(!allowSvg && req.file.mimetype==='image/svg+xml') return res.status(400).json({error:'SVG is not allowed for product images.'}); res.status(201).json({url:await saveImage(req.file,folder)}); } catch(e){ next(e); } }];
}
app.post('/api/upload/category-image', ...uploadRoute('categories', true));
app.post('/api/upload/product-image', ...uploadRoute('products', false));
app.delete('/api/upload/category-image', requireAdmin, async (req,res,next)=>{ try{ await deleteImage(req.body?.url); res.status(204).end(); }catch(e){next(e);} });
app.delete('/api/upload/product-image', requireAdmin, async (req,res,next)=>{ try{ await deleteImage(req.body?.url); res.status(204).end(); }catch(e){next(e);} });

app.use('/api', (_req,res)=>res.status(404).json({error:'API endpoint not found.'}));

const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath, { maxAge: '1h' }));
app.get('*', (_req,res,next)=>res.sendFile(path.join(distPath,'index.html'), err=>err&&next(err)));

app.use((error,_req,res,_next)=>{
  console.error(error);
  if(error instanceof multer.MulterError) return res.status(400).json({error:error.code==='LIMIT_FILE_SIZE'?'Image exceeds the 5 MB limit.':error.message});
  res.status(error.status || 500).json({ error: error.status ? error.message : 'Unexpected server error.', details: error.details });
});

const server=app.listen(port,()=>console.log(`AM Menu server running on http://localhost:${port}`));
async function shutdown(){ server.close(async()=>{ await repository.close(); process.exit(0); }); }
process.on('SIGTERM',shutdown); process.on('SIGINT',shutdown);
