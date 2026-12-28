import { createServer } from "node:http";
import webpush from "web-push";
import { createDebridApiBridgeHandler } from "../debrid-api-bridge/bridge.mjs";
import { createExternalReturnHandler } from "../external-return-bridge/bridge.mjs";
import { createIntrodbBridgeHandler } from "../introdb-bridge/bridge.mjs";
import { createMdbListBridgeHandler } from "../mdblist-bridge/bridge.mjs";
import { createTraktAuthBridgeHandler } from "../trakt-auth-bridge/bridge.mjs";

// A subscription's address comes from the browser. Only the browser vendors'
// push services are real ones; anything else would make this a request relay.
const PUSH_HOST =
  /^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/;

export function isPushServiceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && PUSH_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

export function guardedPushSender(sender = webpush) {
  return {
    setVapidDetails: (...details) => sender.setVapidDetails(...details),
    async sendNotification(subscription, payload) {
      if (!isPushServiceUrl(subscription?.endpoint)) throw new Error("unknown_push_service");
      return sender.sendNotification(subscription, payload, { timeout: 10_000 });
    }
  };
}

/** The Compose bridges in one process, for a host that runs without containers. */
export function createCompanionHandler({ env = process.env, sender = guardedPushSender() } = {}) {
  const routes = [
    ["/api/debrid/", createDebridApiBridgeHandler()],
    ["/api/external-return/", createExternalReturnHandler({ env, sender })],
    ["/api/introdb/", createIntrodbBridgeHandler()],
    ["/api/mdblist/", createMdbListBridgeHandler({ environment: env })],
    ["/api/trakt/", createTraktAuthBridgeHandler({ environment: env })]
  ];
  return async (request, response) => {
    try {
      const route = routes.find(([prefix]) => request.url.startsWith(prefix));
      if (!route) {
        response.writeHead(404).end();
        return;
      }
      await route[1](request, response);
    } catch {
      if (response.headersSent) response.destroy();
      else response.writeHead(502).end();
    }
  };
}

export const createCompanionServer = (options) => createServer(createCompanionHandler(options));
