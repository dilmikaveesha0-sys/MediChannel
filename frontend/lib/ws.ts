"use client";

import { Client, IMessage } from "@stomp/stompjs";

const DEFAULT_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export function getWsBrokerUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }
  if (DEFAULT_API.startsWith("https://")) {
    return DEFAULT_API.replace("https://", "wss://") + "/ws";
  }
  return DEFAULT_API.replace("http://", "ws://") + "/ws";
}

export async function fetchWsToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/ws-token");
    if (!res.ok) return null;
    const data = await res.json();
    return data.token || null;
  } catch {
    return null;
  }
}

export function createStompClient(
  token: string | null,
  onConnect: (client: Client) => void,
  onStatusChange?: (connected: boolean) => void
): Client {
  const client = new Client({
    brokerURL: getWsBrokerUrl(),
    connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    reconnectDelay: 4000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      onStatusChange?.(true);
      onConnect(client);
    },
    onWebSocketClose: () => {
      onStatusChange?.(false);
    },
    onStompError: () => {
      onStatusChange?.(false);
    },
  });

  client.activate();
  return client;
}

export function safeJsonParse<T>(msg: IMessage): T | null {
  try {
    return JSON.parse(msg.body) as T;
  } catch {
    return null;
  }
}
