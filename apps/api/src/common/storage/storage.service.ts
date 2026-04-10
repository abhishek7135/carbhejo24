import fs from 'node:fs/promises';
import path from 'node:path';

import { randomUUID } from 'node:crypto';

import { env } from '../../config/env.js';

export interface StoredFile {
  storageProvider: string;
  storageKey: string;
  publicUrl: string;
  size: number;
  fileName: string;
}

const ensureUploadDir = async () => {
  const resolved = path.resolve(env.UPLOAD_DIR);
  await fs.mkdir(resolved, { recursive: true });
  return resolved;
};

export const storageService = {
  async saveBuffer(input: { buffer: Buffer; originalName: string; mimeType: string }) {
    const uploadDir = await ensureUploadDir();
    const extension = path.extname(input.originalName) || '.bin';
    const fileName = `${randomUUID()}${extension}`;
    const storageKey = fileName;
    const filePath = path.join(uploadDir, fileName);
    await fs.writeFile(filePath, input.buffer);

    return {
      storageProvider: env.STORAGE_PROVIDER,
      storageKey,
      publicUrl: `/uploads/${fileName}`,
      size: input.buffer.length,
      fileName: input.originalName,
    } satisfies StoredFile;
  },

  async deleteFile(storageKey: string) {
    const uploadDir = await ensureUploadDir();
    const filePath = path.join(uploadDir, storageKey);
    await fs.rm(filePath, { force: true });
  },
};
