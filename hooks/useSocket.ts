"use client";

import { useEffect, useState } from "react";
import {
  connectSocket,
  disconnectSocket,
  getSocket,
} from "@/lib/socket";

export function useSocket(userId?: string) {
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setIsConnected(false);
      setSocketId(null);
      return;
    }

    const socket = connectSocket(userId);

    const handleConnect = () => {
      setIsConnected(true);
      setSocketId(socket.id ?? null);
      socket.emit("join", userId);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setSocketId(null);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, [userId]);

  return {
    socket: getSocket(),
    isConnected,
    socketId,
    disconnect: disconnectSocket,
  };
}