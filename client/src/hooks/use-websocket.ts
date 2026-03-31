import { useEffect, useRef, useCallback, useState } from "react";

interface UseWebSocketOptions {
  sessionCode: string;
  enabled?: boolean;
  onOrderUpdate?: (order: unknown) => void;
  onDepositEvent?: (event: Record<string, unknown>) => void;
}

export function useOrderWebSocket({ sessionCode, enabled = true, onOrderUpdate, onDepositEvent }: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const connect = useCallback(() => {
    if (!sessionCode || !enabled) return;

    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        setConnected(true);
        ws.send(JSON.stringify({ type: "subscribe", sessionCode }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.sessionCode !== sessionCode) return;

          if (
            data.type === "orderUpdate" &&
            data.order &&
            typeof data.order === "object" &&
            typeof data.order.sessionCode === "string"
          ) {
            onOrderUpdate?.(data.order);
          } else if (data.type === "depositEvent" && data.event) {
            onDepositEvent?.(data.event as Record<string, unknown>);
          }
        } catch {
        }
      };

      ws.onclose = () => {
        setConnected(false);
        reconnectTimeoutRef.current = setTimeout(connect, 5000);
      };

      ws.onerror = () => {
        ws.close();
      };

      wsRef.current = ws;
    } catch {
      reconnectTimeoutRef.current = setTimeout(connect, 5000);
    }
  }, [sessionCode, enabled, onOrderUpdate, onDepositEvent]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { connected };
}
