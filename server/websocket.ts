import { Server as HttpServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { log } from "./index";

const WS_ENABLED = true;

interface StatusSubscription {
  ws: WebSocket;
  sessionCode: string;
}

let wss: WebSocketServer | null = null;
const subscriptions: StatusSubscription[] = [];

export function setupWebSocket(httpServer: HttpServer): void {
  if (!WS_ENABLED) return;

  wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.type === "subscribe" && msg.sessionCode) {
          subscriptions.push({ ws, sessionCode: msg.sessionCode });
        }
      } catch {
      }
    });

    ws.on("close", () => {
      for (let i = subscriptions.length - 1; i >= 0; i--) {
        if (subscriptions[i].ws === ws) {
          subscriptions.splice(i, 1);
        }
      }
    });

    ws.send(JSON.stringify({ type: "connected" }));
  });

  log("WebSocket server initialized on /ws");
}

export function broadcastOrderUpdate(sessionCode: string, order: unknown): void {
  if (!WS_ENABLED || !wss) return;

  const message = JSON.stringify({ type: "orderUpdate", sessionCode, order });

  for (let i = subscriptions.length - 1; i >= 0; i--) {
    const sub = subscriptions[i];
    if (sub.sessionCode === sessionCode) {
      if (sub.ws.readyState === WebSocket.OPEN) {
        sub.ws.send(message);
      } else {
        subscriptions.splice(i, 1);
      }
    }
  }
}

export function broadcastDepositEvent(sessionCode: string, event: Record<string, unknown>): void {
  if (!WS_ENABLED || !wss) return;

  const message = JSON.stringify({ type: "depositEvent", sessionCode, event });

  for (let i = subscriptions.length - 1; i >= 0; i--) {
    const sub = subscriptions[i];
    if (sub.sessionCode === sessionCode) {
      if (sub.ws.readyState === WebSocket.OPEN) {
        sub.ws.send(message);
      } else {
        subscriptions.splice(i, 1);
      }
    }
  }
}

export function isWebSocketEnabled(): boolean {
  return WS_ENABLED && wss !== null;
}

export function getConnectionCount(): number {
  return wss ? wss.clients.size : 0;
}
