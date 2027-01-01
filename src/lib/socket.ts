import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type SocketConnectionState = "disconnected" | "connecting" | "connected";

export function useRealtimeSocket(enabled: boolean) {
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<SocketConnectionState>("disconnected");

  useEffect(() => {
    if (!enabled) {
      setState("disconnected");
      return;
    }

    setState("connecting");
    const socket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      withCredentials: true,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setState("connected");
      socket.emit("auth:sync");
    });
    socket.on("disconnect", () => {
      setState("disconnected");
    });
    socket.on("connect_error", () => {
      setState("disconnected");
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setState("disconnected");
    };
  }, [enabled]);

  return { socket: socketRef.current, state };
}
