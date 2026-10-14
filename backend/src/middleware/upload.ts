import path from "path";
import fs from "fs";
import multer from "multer";

const TMP_DIR = path.join(process.cwd(), "storage", "tmp");
fs.mkdirSync(TMP_DIR, { recursive: true });

const tempStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TMP_DIR),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});

// Все загрузки попадают во временную папку, затем файл уходит в хранилище (local/S3).
export function makeTempUploader(maxBytes: number) {
  return multer({ storage: tempStorage, limits: { fileSize: maxBytes } });
}

export const uploadTemp = makeTempUploader(2 * 1024 * 1024 * 1024);
export const uploadVideoTemp = uploadTemp;
export const uploadMaterial = makeTempUploader(512 * 1024 * 1024);
export const uploadSubmission = makeTempUploader(128 * 1024 * 1024);
export const uploadVtt = makeTempUploader(8 * 1024 * 1024);
export const uploadRecording = makeTempUploader(4 * 1024 * 1024 * 1024);

export type UploadedFile = { path: string; originalname: string; filename: string; mimetype: string; size: number };
export const getUploadedFile = (req: unknown) => (req as { file?: UploadedFile }).file;