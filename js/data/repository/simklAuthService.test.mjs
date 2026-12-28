import assert from "node:assert/strict";
import test from "node:test";

const values = new Map();
globalThis.localStorage = {
  get length() {
    return values.size;
  },
  key: (index) => Array.from(values.keys())[index] ?? null,
  getItem: (key) => (values.has(key) ? values.get(key) : null),
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: (key) => values.delete(key),
  clear: () => values.clear()
};
globalThis.__NUVIO_ENV__ = { SIMKL_CLIENT_ID: "fake-simkl-id" };

const { LocalStore } = await import("../../core/storage/localStore.js");
const { SimklAuthStore } = await import("../local/simklAuthStore.js");
const { SimklCredentialSyncService } =
  await import("../../core/profile/simklCredentialSyncService.js");
const { SupabaseApi } = await import("../remote/supabase/supabaseApi.js");
const { AuthManager } = await import("../../core/auth/authManager.js");
const { AuthState } = await import("../../core/auth/authState.js");
const { SimklAuthService, simklRequest } = await import("./simklAuthService.js");

const DAY = 24 * 60 * 60 * 1000;
const reply = (status, body) => new Response(JSON.stringify(body), { status });

function setup(t, handler) {
  localStorage.clear();
  LocalStore.set("activeProfileId", "1");
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const call = {
      path: new URL(url).pathname,
      form: options.body instanceof URLSearchParams ? Object.fromEntries(options.body) : null,
      token: options.headers?.Authorization?.replace("Bearer ", "") || null
    };
    calls.push(call);
    return handler(call, calls);
  });
  t.mock.method(SimklCredentialSyncService, "pullFromRemote", async () => false);
  t.mock.method(SimklCredentialSyncService, "pushCurrentToRemote", async () => true);
  t.mock.method(SimklCredentialSyncService, "deleteRemote", async () => true);
  return calls;
}

const signedIn = (expiresIn = 6 * DAY) =>
  SimklAuthStore.saveToken("old", "1", {
    refreshToken: "renew",
    tokenExpiresAt: Date.now() + expiresIn
  });

test("a V2 client ID signs in with a device code and asks for write access", async (t) => {
  let approved = false;
  const calls = setup(t, ({ path }) => {
    if (path === "/oauth2/device") {
      return reply(200, {
        device_code: "device",
        user_code: "ABCD-EFGH",
        verification_uri: "https://simkl.com/pin",
        expires_in: 900,
        interval: 5
      });
    }
    if (path === "/oauth2/token") {
      return approved
        ? reply(200, { access_token: "new", refresh_token: "renew", expires_in: 604800 })
        : reply(400, { error: "authorization_pending" });
    }
    return reply(200, { user: { name: "Sam" }, account: { id: 7 } });
  });
  assert.equal((await SimklAuthService.startPinAuth()).userCode, "ABCD-EFGH");
  assert.equal(calls[0].form.scope, "media:read media:write");
  assert.deepEqual(await SimklAuthService.pollPin(), { type: "pending" });
  approved = true;
  assert.deepEqual(await SimklAuthService.pollPin(), { type: "approved", username: "Sam" });
  const state = SimklAuthStore.get("1");
  assert.equal(state.accessToken, "new");
  assert.equal(state.refreshToken, "renew");
  assert.equal(state.deviceCode, null);
  assert.ok(state.tokenExpiresAt > Date.now() + 6 * DAY);
});

test("an older client ID still signs in with a PIN", async (t) => {
  setup(t, ({ path }) => {
    if (path === "/oauth2/device") return reply(401, { error: "invalid_client" });
    if (path === "/oauth/pin") {
      return reply(200, {
        result: "OK",
        device_code: "DEVICE_CODE",
        user_code: "ABCDE",
        verification_url: "https://simkl.com/pin",
        expires_in: 900,
        interval: 5
      });
    }
    if (path === "/oauth/pin/ABCDE") return reply(200, { result: "OK", access_token: "legacy" });
    return reply(200, {});
  });
  await SimklAuthService.startPinAuth();
  assert.equal((await SimklAuthService.pollPin()).type, "approved");
  assert.equal(SimklAuthStore.get("1").accessToken, "legacy");
  assert.equal(SimklAuthStore.get("1").refreshToken, null);
});

test("a cancelled sign-in is not completed by a late approval", async (t) => {
  setup(t, () => {
    SimklAuthService.cancelPinAuth();
    return reply(200, { access_token: "late", refresh_token: "renew", expires_in: 604800 });
  });
  SimklAuthStore.savePinSession({ user_code: "A", device_code: "device", expires_in: 900 }, "1");
  assert.equal((await SimklAuthService.pollPin()).type, "invalidated");
  assert.equal(SimklAuthStore.isAuthenticated("1"), false);
});

test("a token close to expiry is renewed before use, once", async (t) => {
  const calls = setup(t, ({ path }) =>
    path === "/oauth2/token"
      ? reply(200, { access_token: "new", refresh_token: "renew", expires_in: 604800 })
      : reply(200, {})
  );
  signedIn(60_000);
  await Promise.all([simklRequest("/sync/activities"), simklRequest("/sync/playback")]);
  assert.deepEqual(
    calls.map(({ path, token }) => [path, token]),
    [
      ["/oauth2/token", null],
      ["/sync/activities", "new"],
      ["/sync/playback", "new"]
    ]
  );
});

test("a renewal made on another device is adopted instead of renewing again", async (t) => {
  const calls = setup(t, ({ token }) =>
    token === "theirs" ? reply(200, { ok: true }) : reply(401, { error: "user_token_failed" })
  );
  signedIn();
  SimklCredentialSyncService.pullFromRemote.mock.mockImplementation(async () => {
    SimklAuthStore.saveToken("theirs", "1", {
      refreshToken: "renew",
      tokenExpiresAt: Date.now() + 6 * DAY
    });
    return true;
  });
  assert.deepEqual((await simklRequest("/sync/activities")).payload, { ok: true });
  assert.equal(
    calls.some(({ path }) => path === "/oauth2/token"),
    false
  );
});

test("a renewal outage keeps the sign-in; a refused renewal ends it", async (t) => {
  let answer = reply(503, {});
  setup(t, ({ path }) => (path === "/oauth2/token" ? answer : reply(401, {})));
  signedIn();
  await assert.rejects(simklRequest("/sync/activities"), /could not be renewed/);
  assert.equal(SimklAuthStore.get("1").refreshToken, "renew");
  answer = reply(400, { error: "invalid_grant" });
  await assert.rejects(simklRequest("/sync/activities"), /revoked/);
  assert.equal(SimklAuthStore.isAuthenticated("1"), false);
});

test("a token that keeps being refused does not renew forever", async (t) => {
  const calls = setup(t, ({ path }, all) =>
    path === "/oauth2/token"
      ? reply(200, { access_token: `new-${all.length}`, expires_in: 604800 })
      : reply(401, {})
  );
  signedIn();
  await assert.rejects(simklRequest("/sync/activities"), /could not be renewed/);
  assert.equal(calls.filter(({ path }) => path === "/oauth2/token").length, 2);
});

test("disconnecting revokes the grant", async (t) => {
  const calls = setup(t, () => reply(200, {}));
  signedIn();
  await SimklAuthService.disconnect();
  assert.equal(SimklAuthStore.isAuthenticated("1"), false);
  assert.deepEqual(calls[0], {
    path: "/oauth2/revoke",
    form: { client_id: "fake-simkl-id", token: "renew" },
    token: null
  });
});

test("the renewal token and its expiry survive account sync", async (t) => {
  localStorage.clear();
  LocalStore.set("activeProfileId", "1");
  AuthManager.setState(AuthState.AUTHENTICATED);
  let stored;
  t.mock.method(SupabaseApi, "rpc", async (name, body) => {
    if (name === "sync_push_provider_credentials") stored = body.p_credentials[0];
    return [stored];
  });
  signedIn();
  const before = SimklAuthStore.get("1");
  await SimklCredentialSyncService.pushCurrentToRemote("1");
  assert.equal(await SimklCredentialSyncService.pullFromRemote("1"), false);
  SimklAuthStore.clearAuth("1");
  assert.equal(await SimklCredentialSyncService.pullFromRemote("1"), true);
  const after = SimklAuthStore.get("1");
  assert.equal(after.refreshToken, "renew");
  assert.ok(Math.abs(after.tokenExpiresAt - before.tokenExpiresAt) < 2000);
});
