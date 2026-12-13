import type { NodeExecutor } from "@/features/executions/types";
import { NonRetriableError } from "inngest";
import { createOpenAI } from "@ai-sdk/openai";
import Handlebars from "handlebars";
import { openAiChannel } from "@/inngest/channels/openai";
import { generateText } from "ai";
import prisma from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);
  return safeString;
});

type OpenAiData = {
  variableName?: string;
  model?: string;
  credentialId?: string;
  systemPrompt?: string;
  userPrompt?: string;
};

export const OpenAiExecutor: NodeExecutor<OpenAiData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    openAiChannel(userId).status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.variableName) {
    await publish(
      openAiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("OpenAI node: Variable name is missing");
  }

  if (!data.credentialId) {
    await publish(
      openAiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("OpenAI node: Credential is missing");
  }

  if (!data.userPrompt) {
    await publish(
      openAiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw new NonRetriableError("OpenAI node: User prompt is missing");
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
          type: "OPENAI",
        },
        select: {
          value: true,
        },
      });

      if (!credential) {
        throw new NonRetriableError(
          "OpenAI node: Credential not found or provider mismatch"
        );
      }

      const client = createOpenAI({
        apiKey: decrypt(credential.value),
      });

      const result = await generateText({
        model: client("gpt-3.5-turbo"),
        system: systemPrompt,
        prompt: userPrompt,
        experimental_telemetry: {
          isEnabled: false,
        },
      });

      return result.text;
    });

    await publish(
      openAiChannel(userId).status({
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
      openAiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw error;
  }
};
