import { validateOutboundUrl } from "@/lib/outbound-url";
import type { NodeExecutor } from "@/features/executions/types";
import { NonRetriableError } from "inngest";
import Handlebars from "handlebars";
import { slackChannel } from "@/inngest/channels/slack";
import { decode } from "html-entities";
import ky from "ky";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);
  return safeString;
});

type SlackData = {
  variableName?: string;
  webhookUrl?: string;
  content?: string;
};

export const slackExecutor: NodeExecutor<SlackData> = async ({
  userId,
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  await publish(
    slackChannel(userId).status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.content) {
    await publish(
      slackChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw new NonRetriableError("Content is missing");
  }

  const rawContent = Handlebars.compile(data.content)(context);
  const content = decode(rawContent);

  try {
    const result = await step.run("slack-webhook", async () => {
    if (!data.webhookUrl) {
    await publish(
      slackChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Webhook URL is missing");
  }
      await ky.post(validateOutboundUrl(data.webhookUrl!, "slack"), {
        redirect: "error",
        retry: 0,
        timeout: 15000,
        json: {
          text: content,
        },
      });

      if (!data.variableName) {
        await publish(
          slackChannel(userId).status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("Variable name is missing");
      }

      return {
        ...context,
        [data.variableName]: {
          messageContent: content.slice(0, 2000),
        },
      };
    });

    await publish(
      slackChannel(userId).status({
        nodeId,
        status: "success",
      }),
    );

    return result;
  } catch (error) {
    await publish(
      slackChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw error;
  }
};
