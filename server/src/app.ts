import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './modules/auth/auth.routes.js';
import storeRoutes from './modules/stores/stores.routes.js';
import sopRoutes from './modules/sops/sops.routes.js';
import taskRoutes from './modules/tasks/tasks.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import notificationRoutes from './modules/notifications/notifications.routes.js';
import scheduleRoutes from './modules/schedules/schedules.routes.js';
import messageRoutes from './modules/messages/messages.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { MediaFile } from './models/MediaFile.js';

export const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded evidence photos & avatars from MongoDB first (persists across Render restarts),
// then fall back to local disk for any legacy files.
const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
app.get('/uploads/:filename', async (req, res, next) => {
  try {
    const file = await MediaFile.findOne({ filename: req.params.filename });
    if (file) {
      const total = file.data.length;
      const range = req.headers.range;
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Accept-Ranges', 'bytes');
      if (req.query.download === '1' || req.query.download === 'true') {
        const safeName = path.basename(file.filename).replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      }

      if (range && /^bytes=\d*-\d*$/.test(range)) {
        const [startStr, endStr] = range.replace('bytes=', '').split('-');
        const start = startStr ? parseInt(startStr, 10) : 0;
        const end = endStr ? Math.min(parseInt(endStr, 10), total - 1) : total - 1;
        if (start >= total || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        const chunk = file.data.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(chunk.length));
        res.send(chunk);
        return;
      }

      res.setHeader('Content-Length', String(total));
      res.send(file.data);
      return;
    }
    return next();
  } catch {
    return next();
  }
});
app.use('/uploads', express.static(uploadDir));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'AVANI Retail SOP Engine', timestamp: new Date() });
});

// Mount module APIs
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/stores', storeRoutes);
app.use('/api/v1/sops', sopRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/schedules', scheduleRoutes);
app.use('/api/v1/messages', messageRoutes);

// JSON 404 handler for unknown API routes (never return HTML <!DOCTYPE html>)
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Error Handler
app.use(errorHandler);
