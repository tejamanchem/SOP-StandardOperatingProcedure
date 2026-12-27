import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Types } from 'mongoose';
import { MediaFile } from '../models/MediaFile.js';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Use memory storage so files can be persisted directly into MongoDB
// (survives ephemeral cloud container restarts on Render/Railway/Fly).
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are permitted for SOP evidence.'));
    }
  },
});

export async function persistUploadedFile(
  file: Express.Multer.File,
  uploadedBy?: Types.ObjectId | string
): Promise<{ filename: string; fileUrl: string; size: number; mimeType: string }> {
  const safeExt = path.extname(file.originalname || '').toLowerCase() || (file.mimetype === 'image/png' ? '.png' : '.jpg');
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const filename = `evidence-${uniqueSuffix}${safeExt}`;

  await MediaFile.create({
    filename,
    mimeType: file.mimetype || 'image/jpeg',
    size: file.size || file.buffer.length,
    data: file.buffer,
    uploadedBy,
  });

  // Also write best-effort copy to local disk for convenience in local dev
  try {
    fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
  } catch {
    // Non-fatal on read-only/ephemeral filesystems
  }

  return {
    filename,
    fileUrl: `/uploads/${filename}`,
    size: file.size || file.buffer.length,
    mimeType: file.mimetype || 'image/jpeg',
  };
}
