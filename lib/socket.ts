import { io, type Socket } from "socket.io-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";
const SOCKET_BASE_URL = API_BASE_URL.endsWith("/api")
  ? API_BASE_URL.slice(0, -4)
  : API_BASE_URL;

let socket: Socket | null = null;

export function connectSocket(userId: string): Socket {
  if (!socket) {
    socket = io(SOCKET_BASE_URL, {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
  }

  if (!socket.connected) {
    socket.connect();
  }

  socket.emit("join", userId);
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinConversation(conversationId: string) {
  socket?.emit("join_conversation", conversationId);
}

export function emitTyping(conversationId: string, userId: string, userName?: string) {
  socket?.emit("typing", { conversationId, userId, userName });
}

export function emitStopTyping(conversationId: string, userId: string) {
  socket?.emit("stop_typing", { conversationId, userId });
}

export function emitMessageDelivered(messageId: string, userId: string) {
  socket?.emit("message_delivered", { messageId, userId });
}

export function emitMessageSeen(conversationId: string, userId: string) {
  socket?.emit("message_seen", { conversationId, userId });
}