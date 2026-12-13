import type { NodeExecutor } from "@/features/executions/types";
import { NonRetriableError } from "inngest";
import { createAnthropic } from "@ai-sdk/anthropic";
import Handlebars from "handlebars";
import { AnthropicChannel } from "@/inngest/channels/anthropic";
import { generateText } from "ai";
import prisma from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);
  return safeString;
});

type AnthropicData = {
  variableName?: string;
  model?: string;
  credentialId?: string;
  systemPrompt?: string;
  userPrompt?: string;
};

export const AnthropicExecutor: NodeExecutor<AnthropicData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    AnthropicChannel(userId).status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.variableName) {
    await publish(
      AnthropicChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Anthropic node: Variable name is missing");
  }

  if (!data.credentialId) {
      await publish(
        AnthropicChannel(userId).status({
          nodeId,
          status: "error",
        }),
      );
      throw new NonRetriableError("Anthropic node: Credential is missing");
    }
  

  if (!data.userPrompt) {
  await publish(
    AnthropicChannel(userId).status({
      nodeId,
      status: "error",
    })
  );

  throw new NonRetriableError("Anthropic node: User prompt is missing");
}



  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";
  const userPrompt = Handlebars.compile(data.userPrompt)(context);
  try {
    const text = await step.run("generate-text", async () => {
      const credential = await prisma.credential.findUnique({
        where: {
          id: data.credentialId,
          userId,
          type: "ANTHROPIC",
        },
        select: {
          value: true,
        },
      });

      if (!credential) {
        throw new NonRetriableError(
          "Anthropic node: Credential not found or provider mismatch"
        );
      }

      const client = createAnthropic({
        apiKey: decrypt(credential.value),
      });

      const result = await generateText({
        model: client("claude-sonnet-4-5"),
        system: systemPrompt,
        prompt: userPrompt,
        experimental_telemetry: {
          isEnabled: false,
        },
      });

      return result.text;
    });

    await publish(
      AnthropicChannel(userId).status({
        nodeId,
        status: "success",
      }),
    );

    return {
      ...context,
      [data.variableName]: {
        text,
      },
    };
  } catch (error) {
    await publish(
      AnthropicChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw error;
  }
};
