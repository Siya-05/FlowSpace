import type { NodeExecutor } from "@/features/executions/types";
import { NonRetriableError } from "inngest";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import Handlebars from "handlebars";
import { geminiChannel } from "@/inngest/channels/gemini";
import { generateText } from "ai";
import prisma from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);
  return safeString;
});

type GeminiData = {
  variableName?: string;
  model?: string;
  credentialId?: string;
  systemPrompt?: string;
  userPrompt?: string;
};

export const geminiExecutor: NodeExecutor<GeminiData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    geminiChannel(userId).status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.variableName) {
    await publish(
      geminiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Gemini node: Variable name is missing");
  }

  if (!data.credentialId) {
    await publish(
      geminiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Gemini node: Credential is missing");
  }

  if (!data.userPrompt) {
    await publish(
      geminiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw new NonRetriableError("Gemini node: User prompt is missing");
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
          type: "GEMINI",
        },
        select: {
          value: true,
        },
      });

      if (!credential) {
        throw new NonRetriableError(
          "Gemini node: Credential not found or provider mismatch"
        );
      }

      const client = createGoogleGenerativeAI({
        apiKey: decrypt(credential.value),
      });

      const result = await generateText({
        model: client("gemini-3.5-flash-lite"),
        system: systemPrompt,
        prompt: userPrompt,
        experimental_telemetry: {
          isEnabled: false,
        },
      });

      return result.text;
    });

    await publish(
      geminiChannel(userId).status({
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
      geminiChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw error;
  }
};
