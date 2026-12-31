import { EventEmitter } from "events";

export interface BroadcastEvent {
  type: "notification" | "call" | "message" | "whatsapp_status";
  payload: unknown;
  timestamp: string;
}

class NotificationBus extends EventEmitter {
  publish(type: BroadcastEvent["type"], payload: unknown): void {
    const event: BroadcastEvent = {
      type,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.emit("event", event);
  }
}

export const notificationBus = new NotificationBus();
notificationBus.setMaxListeners(100);
