import { channel, topic } from "@inngest/realtime";

export const ANTHROPIC_CHANNEL_NAME = "anthropic-execution";

export const AnthropicChannel = channel((userId: string) => `${ANTHROPIC_CHANNEL_NAME}:${userId}`).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>()
);
