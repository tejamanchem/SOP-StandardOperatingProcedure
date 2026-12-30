import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { MediaFile } from '../models/MediaFile.js';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const AUDIO_EXTENSIONS = new Set([
  '.webm',
  '.m4a',
  '.mp4',
  '.ogg',
  '.oga',
  '.wav',
  '.mp3',
  '.aac',
  '.3gp',
  '.amr',
  '.caf',
  '.flac',
]);

// Use memory storage so files can be persisted directly into MongoDB
// (survives ephemeral cloud container restarts on Render/Railway/Fly).
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if ((file.mimetype || '').startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are permitted for SOP evidence.'));
    }
  },
});

export const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isAllowedMime =
      mt.startsWith('audio/') ||
      mt === 'video/webm' ||
      mt === 'video/mp4' ||
      ((mt === 'application/octet-stream' || mt === '') && AUDIO_EXTENSIONS.has(ext));

    if (isAllowedMime) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported audio format (${mt || ext || 'unknown'}). Please record in WebM, MP4/M4A, OGG, WAV, or MP3.`));
    }
  },
});

function wrapMulter(middleware: (req: Request, res: Response, cb: (err?: any) => void) => void) {
  return (req: Request, res: Response, next: NextFunction): void => {
    middleware(req, res, (err: any) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof multer.MulterError) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'File is too large. Maximum allowed size is 10 MB.'
            : err.code === 'LIMIT_UNEXPECTED_FILE'
            ? `Unexpected upload field "${err.field}".`
            : err.message || 'Upload validation failed.';
        res.status(400).json({ success: false, message });
        return;
      }
      res.status(400).json({
        success: false,
        message: err?.message || 'File upload failed.',
      });
    });
  };
}

export const handlePhotoUpload = wrapMulter(upload.single('photo'));
export const handleAvatarUpload = wrapMulter(upload.single('avatar'));
export const handleAudioUpload = wrapMulter(audioUpload.single('audio'));

function inferExtension(file: Express.Multer.File, prefix: 'evidence' | 'voice'): string {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext) return ext;
  const mt = (file.mimetype || '').toLowerCase();
  if (mt.includes('png')) return '.png';
  if (mt.includes('webp')) return '.webp';
  if (mt.includes('webm')) return '.webm';
  if (mt.includes('ogg') || mt.includes('oga')) return '.ogg';
  if (mt.includes('mp4') || mt.includes('m4a')) return '.m4a';
  if (mt.includes('wav')) return '.wav';
  if (mt.includes('mpeg') || mt.includes('mp3')) return '.mp3';
  if (mt.includes('aac')) return '.aac';
  if (mt.includes('3gp')) return '.3gp';
  if (mt.startsWith('audio/') || prefix === 'voice') return '.webm';
  return '.jpg';
}

function normalizeMimeType(file: Express.Multer.File, prefix: 'evidence' | 'voice'): string {
  const raw = (file.mimetype || '').toLowerCase().split(';')[0].trim();
  if (prefix === 'voice') {
    if (!raw || raw === 'application/octet-stream') {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (ext === '.m4a' || ext === '.mp4') return 'audio/mp4';
      if (ext === '.ogg' || ext === '.oga') return 'audio/ogg';
      if (ext === '.wav') return 'audio/wav';
      if (ext === '.mp3') return 'audio/mpeg';
      if (ext === '.aac') return 'audio/aac';
      if (ext === '.3gp') return 'audio/3gpp';
      return 'audio/webm';
    }
    if (raw === 'video/webm') return 'audio/webm';
    if (raw === 'video/mp4') return 'audio/mp4';
    return raw;
  }
  return raw || 'image/jpeg';
}

export async function persistUploadedFile(
  file: Express.Multer.File,
  uploadedBy?: Types.ObjectId | string,
  prefix: 'evidence' | 'voice' = 'evidence'
): Promise<{ filename: string; fileUrl: string; size: number; mimeType: string }> {
  if (!file.buffer || file.buffer.length === 0) {
    const emptyErr: any = new Error('Uploaded file is empty. Please try again.');
    emptyErr.statusCode = 400;
    throw emptyErr;
  }

  const safeExt = inferExtension(file, prefix);
  const mimeType = normalizeMimeType(file, prefix);
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const filename = `${prefix}-${uniqueSuffix}${safeExt}`;
  const size = file.size || file.buffer.length;

  await MediaFile.create({
    filename,
    mimeType,
    size,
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
    size,
    mimeType,
  };
}
