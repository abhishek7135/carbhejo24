import fs from 'node:fs/promises';
import path from 'node:path';

import nodemailer from 'nodemailer';

import { env } from '../../config/env.js';

const logPath = path.resolve('apps/api/tmp/emails.log');

const transporter =
  env.EMAIL_PROVIDER === 'smtp'
    ? nodemailer.createTransport({ sendmail: true })
    : nodemailer.createTransport({ jsonTransport: true });

export const emailService = {
  async sendMail(input: { to: string; subject: string; html: string; text?: string }) {
    if (env.EMAIL_PROVIDER === 'mock') {
      await fs.mkdir(path.dirname(logPath), { recursive: true });
      await fs.appendFile(
        logPath,
        `${new Date().toISOString()} | ${input.to} | ${input.subject}\n${input.html}\n\n`,
      );
    }

    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
  },
};
