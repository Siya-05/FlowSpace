"use server";

import { requireRealtimeUserId } from "@/lib/realtime-auth";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { AnthropicChannel } from "@/inngest/channels/anthropic";
import { inngest } from "@/inngest/client";

export type AnthropicToken = Realtime.Token<
  typeof AnthropicChannel,
  ["status"]
>;

export async function fetchAnthropicRealtimeToken(): Promise<AnthropicToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: AnthropicChannel(await requireRealtimeUserId()),
    topics: ["status"],
  });

  return token;
};
