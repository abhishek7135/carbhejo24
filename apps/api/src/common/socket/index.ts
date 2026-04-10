import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { verifyAccessToken } from '../auth.js';
import { registerSocketServer } from './events.js';

export const attachSocketServer = (server: HttpServer) => {
  const io = new Server(server, {
    cors: {
      origin: '*',
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return next(new Error('Unauthorized'));
      }
      const payload = verifyAccessToken(token);
      socket.data.user = payload;
      next();
    } catch (error) {
      next(error as Error);
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.join(`user:${user.sub}`);
    if (user.companyId) socket.join(`company:${user.companyId}`);
    socket.join(`role:${user.role}`);
  });

  registerSocketServer(io);
  return io;
};
