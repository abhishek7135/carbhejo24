import { useEffect } from 'react';

import { io, type Socket } from 'socket.io-client';

import { getAccessToken } from './api';

let socket: Socket | null = null;

export const connectSocket = (onNotification: (payload: any) => void) => {
  const token = getAccessToken();
  if (!token) return null;
  if (!socket) {
    socket = io((import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1').replace('/api/v1', ''), {
      auth: { token },
    });
  }
  socket.off('notification.created');
  socket.on('notification.created', onNotification);
  return socket;
};

export const useRealtimeNotifications = (enabled: boolean, onNotification: (payload: any) => void) => {
  useEffect(() => {
    if (!enabled) return undefined;
    const instance = connectSocket(onNotification);
    return () => {
      instance?.off('notification.created', onNotification);
    };
  }, [enabled, onNotification]);
};
