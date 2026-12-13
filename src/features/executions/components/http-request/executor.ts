import { validateOutboundUrl } from "@/lib/outbound-url";
import type { NodeExecutor } from "@/features/executions/types";
import { NonRetriableError } from "inngest";
import ky from "ky";
import type { Options as KyOptions } from "ky";
import Handlebars from "handlebars";
import { httpRequestChannel } from "@/inngest/channels/http-request";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);
  return safeString;
});

type HttpRequestData = {
  variableName?: string;
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: string;
};

export const httpRequestExecutor: NodeExecutor<HttpRequestData> = async ({
  userId,
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  await publish(
    httpRequestChannel(userId).status({
      nodeId,
      status: "loading",
    }),
  );

  try {
    const result = await step.run("http-request", async () => {
      if (!data.endpoint) {
        await publish(
          httpRequestChannel(userId).status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("HTTP Request: No endpoint configured");
      }

      if (!data.variableName) {
        await publish(
          httpRequestChannel(userId).status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError(
          "HTTP Request: Variable name not configured",
        );
      }

      if (!data.method) {
        await publish(
          httpRequestChannel(userId).status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("HTTP Request: No method configured");
      }

      const endpoint = validateOutboundUrl(Handlebars.compile(data.endpoint)(context), "http");
      
      const method = data.method;

      const options: KyOptions = { method, redirect: "error", retry: 0, timeout: 15000 };

      if (["POST", "PUT", "PATCH"].includes(method)) {
        const resolved = Handlebars.compile(data.body || "{}")(context);
        JSON.parse(resolved);
        options.body = resolved;
        options.headers = {
          "Content-Type": "application/json",
        };
      }

      const response = await ky(endpoint, options);
      const contentType = response.headers.get("content-type");
      const responseData = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();
      const responsePayload = {
        httpResponse: {
          status: response.status,
          statusText: response.statusText,
          data: responseData,
        },
      };

      return {
        ...context,
        [data.variableName]: responsePayload,
      };
    });

    await publish(
      httpRequestChannel(userId).status({
        nodeId,
        status: "success",
      }),
    );

    return result;
  } catch (error) {
    await publish(
      httpRequestChannel(userId).status({
        nodeId,
        status: "error",
      }),
    );

    throw error;
  }

  // TODO: Publish "success" state for HTTP trigger
};
