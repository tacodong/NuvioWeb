import { createDebridApiBridgeServer } from "./bridge.mjs";

const port = Math.max(1, Number(process.env.PORT || 8080) || 8080);
// A deployment without a container network can keep the bridge on loopback.
const host = process.env.HOST || "0.0.0.0";
const server = createDebridApiBridgeServer();

server.listen(port, host, () => {
  console.log(`Debrid API bridge listening on ${port}`);
});
