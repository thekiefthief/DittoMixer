import { db } from "./db";
import { webhookDeliveries } from "@shared/schema";
import { eq } from "drizzle-orm";
import { log } from "./index";

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS = [0, 30000, 120000];

export async function deliverWebhook(mixOrderId: string, webhookUrl: string, payload: unknown): Promise<void> {
  const [delivery] = await db.insert(webhookDeliveries).values({
    mixOrderId,
    webhookUrl,
  }).returning();

  attemptDelivery(delivery.id, webhookUrl, payload, 0);
}

async function attemptDelivery(deliveryId: string, webhookUrl: string, payload: unknown, attempt: number): Promise<void> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-DittoTumbler-Event": "order.status_changed" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.ok) {
      await db.update(webhookDeliveries)
        .set({ status: "delivered", attempts: attempt + 1, deliveredAt: new Date(), lastAttemptAt: new Date() })
        .where(eq(webhookDeliveries.id, deliveryId));
      log(`Webhook delivered: ${deliveryId}`);
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    await db.update(webhookDeliveries)
      .set({ attempts: attempt + 1, lastAttemptAt: new Date() })
      .where(eq(webhookDeliveries.id, deliveryId));

    if (attempt + 1 < MAX_ATTEMPTS) {
      const delay = RETRY_DELAYS[attempt + 1] || 60000;
      setTimeout(() => attemptDelivery(deliveryId, webhookUrl, payload, attempt + 1), delay);
      log(`Webhook retry scheduled: ${deliveryId} (attempt ${attempt + 2})`);
    } else {
      await db.update(webhookDeliveries)
        .set({ status: "failed" })
        .where(eq(webhookDeliveries.id, deliveryId));
      log(`Webhook failed permanently: ${deliveryId}`);
    }
  }
}
