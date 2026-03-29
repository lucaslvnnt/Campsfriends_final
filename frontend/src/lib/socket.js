import { io } from 'socket.io-client';

// Single shared socket instance
let socket = null;

export const getSocket = (token) => {
  if (!token) return null;
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000', {
      auth: { token }
    });
  }
  return socket;
};

export const resetSocket = () => {
  if (socket) {
    socket.disconnect();
  }
  socket = null;
};
