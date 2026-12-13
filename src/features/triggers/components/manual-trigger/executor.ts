import type { NodeExecutor } from "@/features/executions/types";
import { manualTriggerChannel } from "@/inngest/channels/manual-trigger";

type ManualTriggerData = Record<string, unknown>;

export const manualTriggerExecutor: NodeExecutor<ManualTriggerData> = async ({
  userId,
  nodeId,
  context,
  step,
  publish,
}) => {
      await publish(
        manualTriggerChannel(userId).status({
          nodeId,
          status: "loading",
        }),
      );
  // TODO: Publish "loading" state for manual trigger

  const result = await step.run("manual-trigger", async () => context);

  // TODO: Publish "success" state for manual trigger

        await publish(
        manualTriggerChannel(userId).status({
          nodeId,
          status: "success",
        }),
      );
  return result;
};
