import fs from "fs";
import path from "path";

export interface StorageDriver {
  saveBuffer(key: string, data: Buffer, contentType?: string): Promise<void>;
  saveFile(key: string, filePath: string, contentType?: string): Promise<void>;
  saveDirectory(prefix: string, dirPath: string): Promise<string[]>;
  deleteKey(key: string): Promise<void>;
  deletePrefix(prefix: string): Promise<void>;
  publicUrl(key: string): string;
}

const STORAGE_ROOT = path.join(process.cwd(), "storage");

// Локальный драйвер: файлы лежат в backend/storage и раздаются по /storage/...
class LocalDriver implements StorageDriver {
  private abs(key: string) {
    return path.join(STORAGE_ROOT, key);
  }
  private write(key: string, filePath: string) {
    const p = this.abs(key);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.copyFileSync(filePath, p);
  }
  async saveBuffer(key: string, data: Buffer) {
    const p = this.abs(key);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, data);
  }
  async saveFile(key: string, filePath: string) {
    this.write(key, filePath);
  }
  async saveDirectory(prefix: string, dirPath: string) {
    const keys: string[] = [];
    const walk = (dir: string, rel: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fp = path.join(dir, entry.name);
        const r = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) walk(fp, r);
        else {
          const key = `${prefix}/${r}`;
          this.write(key, fp);
          keys.push(key);
        }
      }
    };
    if (fs.existsSync(dirPath)) walk(dirPath, "");
    return keys;
  }
  async deleteKey(key: string) {
    const p = this.abs(key);
    if (fs.existsSync(p)) fs.rmSync(p, { force: true });
  }
  async deletePrefix(prefix: string) {
    const p = this.abs(prefix);
    if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
  }
  publicUrl(key: string) {
    return `/storage/${key}`;
  }
}

// S3-совместимый драйвер (MinIO / AWS S3). Активируется через STORAGE_DRIVER=s3.
class S3Driver implements StorageDriver {
  private client: import("@aws-sdk/client-s3").S3Client;
  private bucket = process.env.S3_BUCKET || "skillup";
  private s3: typeof import("@aws-sdk/client-s3");

  constructor() {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    this.s3 = require("@aws-sdk/client-s3");
    this.client = new this.s3.S3Client({
      region: process.env.S3_REGION || "us-east-1",
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: (process.env.S3_FORCE_PATH_STYLE || "true") === "true",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || "",
        secretAccessKey: process.env.S3_SECRET_KEY || "",
      },
    });
  }
  async saveBuffer(key: string, data: Buffer, contentType?: string) {
    await this.client.send(new this.s3.PutObjectCommand({ Bucket: this.bucket, Key: key, Body: data, ContentType: contentType }));
  }
  async saveFile(key: string, filePath: string, contentType?: string) {
    await this.client.send(
      new this.s3.PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: fs.createReadStream(filePath),
        ContentLength: fs.statSync(filePath).size,
        ContentType: contentType,
      })
    );
  }
  async saveDirectory(prefix: string, dirPath: string) {
    const keys: string[] = [];
    const walk = async (dir: string, rel: string): Promise<void> => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fp = path.join(dir, entry.name);
        const r = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) await walk(fp, r);
        else {
          const key = `${prefix}/${r}`;
          await this.saveFile(key, fp);
          keys.push(key);
        }
      }
    };
    if (fs.existsSync(dirPath)) await walk(dirPath, "");
    return keys;
  }
  async deleteKey(key: string) {
    await this.client.send(new this.s3.DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
  async deletePrefix(prefix: string) {
    const list = await this.client.send(new this.s3.ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix }));
    const objects = (list.Contents || []).map((o) => ({ Key: o.Key! }));
    if (objects.length) await this.client.send(new this.s3.DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: objects } }));
  }
  publicUrl(key: string) {
    const base = process.env.S3_PUBLIC_URL || `${process.env.S3_ENDPOINT}/${this.bucket}`;
    return `${base.replace(/\/$/, "")}/${key}`;
  }
}

export const storage: StorageDriver =
  (process.env.STORAGE_DRIVER || "local") === "s3" ? new S3Driver() : new LocalDriver();