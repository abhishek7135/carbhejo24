import type { Server } from 'socket.io';

import type { Role } from '@carbhejo/shared';

export interface SocketEnvelope {
  event: string;
  companyId?: string | null;
  userId?: string | null;
  roles?: Role[];
  payload: unknown;
}

let ioRef: Server | null = null;

export const registerSocketServer = (io: Server) => {
  ioRef = io;
};

export const emitScopedEvent = (envelope: SocketEnvelope) => {
  if (!ioRef) return;
  if (envelope.companyId) {
    ioRef.to(`company:${envelope.companyId}`).emit(envelope.event, envelope.payload);
  }
  if (envelope.userId) {
    ioRef.to(`user:${envelope.userId}`).emit(envelope.event, envelope.payload);
  }
  for (const role of envelope.roles || []) {
    ioRef.to(`role:${role}`).emit(envelope.event, envelope.payload);
  }
};
