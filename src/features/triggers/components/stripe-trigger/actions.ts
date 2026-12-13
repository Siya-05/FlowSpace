"use server";

import { requireRealtimeUserId } from "@/lib/realtime-auth";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { inngest } from "@/inngest/client";
import { stripeTriggerChannel } from "@/inngest/channels/stripe-trigger";

export type stripeTriggerToken = Realtime.Token<
  typeof stripeTriggerChannel,
  ["status"]
>;

export async function fetchstripeTriggerRealtimeToken(): Promise<stripeTriggerToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: stripeTriggerChannel(await requireRealtimeUserId()),
    topics: ["status"],
  });

  return token;
}
