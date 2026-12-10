import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { DROP_DIRECTORY, uploadMiddleware } from '../middleware/upload.js';

const MAX_HISTORY_ITEMS = 50;

export function createFileRoutes(io, dropHistory) {
  const router = express.Router();

  // Phone -> PC file upload
  router.post('/upload', uploadMiddleware.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided in request' });
    }

    const fileItem = {
      id: crypto.randomUUID(),
      type: 'file',
      fileName: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      downloadPath: `/api/files/${encodeURIComponent(req.file.filename)}`,
      sender: req.body?.sender || 'phone',
      createdAt: new Date().toISOString(),
    };

    dropHistory.unshift(fileItem);
    if (dropHistory.length > MAX_HISTORY_ITEMS) {
      dropHistory.pop();
    }

    io.emit('drop:new', fileItem);
    console.log(`[File] Saved: ${req.file.originalname} (${req.file.size} bytes)`);

    return res.status(201).json({ status: 'ok', item: fileItem });
  });

  // PC -> Phone file download
  router.get('/files/:fileName', (req, res) => {
    // path.basename prevents directory traversal attacks
    const safeFileName = path.basename(req.params.fileName);
    const fullFilePath = path.join(DROP_DIRECTORY, safeFileName);

    if (!fs.existsSync(fullFilePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    return res.download(fullFilePath);
  });

  return router;
}