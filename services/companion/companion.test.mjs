import assert from "node:assert/strict";
import test from "node:test";
import { createCompanionServer, guardedPushSender, isPushServiceUrl } from "./companion.mjs";

test("every bridge answers from one process", async (t) => {
  const server = createCompanionServer({ env: { TRAKT_CLIENT_ID: "fixture" } });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const get = async (path) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
    return [response.status, await response.text()];
  };
  for (const name of ["debrid", "external-return", "introdb"])
    assert.deepEqual(await get(`/api/${name}/health`), [200, '{"ok":true}']);
  assert.deepEqual(await get("/api/trakt/health"), [200, '{"configured":true}']);
  assert.match((await get("/api/mdblist/health"))[1], /"configured":false/);
  assert.equal((await get("/api/other"))[0], 404);
});

test("notifications go only to browser push services", async () => {
  for (const url of [
    "https://web.push.apple.com/a",
    "https://fcm.googleapis.com/fcm/send/a",
    "https://updates.push.services.mozilla.com/wpush/v2/a",
    "https://db5p.notify.windows.com/w/?token=a"
  ])
    assert.equal(isPushServiceUrl(url), true, url);
  for (const url of [
    "http://web.push.apple.com/a",
    "https://web.push.apple.com:8443/a",
    "https://push.apple.com.example.com/a",
    "https://127.0.0.1/a",
    "https://evilpush.apple.com.test/",
    ""
  ])
    assert.equal(isPushServiceUrl(url), false, url);
  const sent = [];
  const sender = guardedPushSender({ sendNotification: async (s) => sent.push(s.endpoint) });
  await assert.rejects(sender.sendNotification({ endpoint: "https://10.0.0.1/" }, ""));
  await sender.sendNotification({ endpoint: "https://web.push.apple.com/a" }, "");
  assert.deepEqual(sent, ["https://web.push.apple.com/a"]);
});
