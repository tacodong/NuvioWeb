import { createCompanionServer } from "./companion.mjs";

createCompanionServer().listen(Number(process.env.PORT) || 8080, process.env.HOST || "127.0.0.1");
