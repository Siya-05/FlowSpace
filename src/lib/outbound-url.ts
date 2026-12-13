import { NonRetriableError } from "inngest";

type Destination = "http" | "discord" | "slack";

const allowedHosts: Record<Destination, readonly string[]> = {
  http: ["jsonplaceholder.typicode.com", "httpbin.org"],
  discord: ["discord.com"],
  slack: ["hooks.slack.com"],
};

export function validateOutboundUrl(
  input: string,
  destination: Destination,
): string {
  let url: URL;

  try {
    url = new URL(input);
  } catch {
    throw new NonRetriableError("Invalid destination URL");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !allowedHosts[destination].includes(url.hostname)
  ) {
    throw new NonRetriableError("Destination is not allowed");
  }

  if (
    destination === "discord" &&
    !/^\/api\/webhooks\/\d+\/[\w-]+\/?$/.test(url.pathname)
  ) {
    throw new NonRetriableError("Invalid Discord webhook");
  }

  if (
    destination === "slack" &&
    !/^\/services\/[\w-]+\/[\w-]+\/[\w-]+\/?$/.test(url.pathname)
  ) {
    throw new NonRetriableError("Invalid Slack webhook");
  }

  return url.toString();
}