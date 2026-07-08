import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";

const WS_URL = process.env.REACT_APP_WS_URL || "ws://localhost:8000/ws";

const WebSocketContext = createContext(null);

export function WebSocketProvider({ children }) {
  const [data, setData] = useState(null);
  const [connected, setConnected] = useState(false);
  const ws = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) return;
    try {
      ws.current = new WebSocket(WS_URL);
    } catch {
      scheduleReconnect();
      return;
    }

    ws.current.onopen = () => {
      setConnected(true);
      ws.current.send(JSON.stringify({ action: "get_initial" }));
    };

    ws.current.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        setData(msg);
      } catch {}
    };

    ws.current.onclose = () => {
      setConnected(false);
      scheduleReconnect();
    };

    ws.current.onerror = () => {
      ws.current?.close();
    };
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    reconnectTimer.current = setTimeout(connect, 3000);
  }, [connect]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (ws.current) ws.current.close();
    };
  }, [connect]);

  const sendAction = useCallback((action) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action }));
    }
  }, []);

  return (
    <WebSocketContext.Provider value={{ data, connected, sendAction }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error("useWebSocket must be used within WebSocketProvider");
  return ctx;
}
