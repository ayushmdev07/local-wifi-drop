import fs from 'fs';
import os from 'os';
import path from 'path';
import multer from 'multer';

export const DROP_DIRECTORY = path.join(os.homedir(), 'Downloads', 'LocalDrop');

// Ensure the target directory exists on startup
if (!fs.existsSync(DROP_DIRECTORY)) {
  fs.mkdirSync(DROP_DIRECTORY, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, DROP_DIRECTORY);
  },
  filename: (req, file, callback) => {
    const safeOriginalName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}-${safeOriginalName}`;
    callback(null, uniqueFileName);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB max for local Wi-Fi transfers
  },
});