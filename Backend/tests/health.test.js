const { describe, it, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { server } = require("../server");

let baseUrl;
let originalReadyStateDescriptor;
let originalDbDescriptor;

before(async () => {
  originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(
    mongoose.connection,
    "readyState"
  );
  originalDbDescriptor = Object.getOwnPropertyDescriptor(
    mongoose.connection,
    "db"
  );

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

afterEach(() => {
  if (originalReadyStateDescriptor) {
    Object.defineProperty(
      mongoose.connection,
      "readyState",
      originalReadyStateDescriptor
    );
  } else {
    delete mongoose.connection.readyState;
  }

  if (originalDbDescriptor) {
    Object.defineProperty(mongoose.connection, "db", originalDbDescriptor);
  } else {
    delete mongoose.connection.db;
  }
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

const mockMongoState = ({ readyState, commandImpl, pingImpl }) => {
  Object.defineProperty(mongoose.connection, "readyState", {
    configurable: true,
    get: () => readyState,
  });
  Object.defineProperty(mongoose.connection, "db", {
    configurable: true,
    get: () =>
      commandImpl || pingImpl
        ? {
            command: commandImpl,
            admin: () => ({
              ping: pingImpl || (async () => commandImpl({ ping: 1 })),
            }),
          }
        : undefined,
  });
};

describe("Health Check Endpoints & Integration", () => {
  it("GET /health/live returns 200 without authentication even when DB is disconnected", async () => {
    mockMongoState({ readyState: 0 });

    const res = await fetch(`${baseUrl}/health/live`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
    assert.deepEqual(body, { status: "alive" });
  });

  it("HEAD /health/live returns 200 for external uptime monitors", async () => {
    const res = await fetch(`${baseUrl}/health/live`, {
      method: "HEAD",
      redirect: "manual",
    });

    assert.equal(res.status, 200);
  });

  it("GET /health/ready returns 200 when MongoDB is connected and ping succeeds", async () => {
    mockMongoState({
      readyState: 1,
      commandImpl: async (cmd) => {
        assert.deepEqual(cmd, { ping: 1 });
        return { ok: 1 };
      },
    });

    const res = await fetch(`${baseUrl}/health/ready`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
    assert.deepEqual(body, {
      status: "ready",
      checks: { database: "connected" },
    });
  });

  it("GET /health/ready returns 503 when MongoDB is disconnected", async () => {
    mockMongoState({ readyState: 0 });

    const res = await fetch(`${baseUrl}/health/ready`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "not_ready",
      checks: { database: "disconnected" },
    });
  });

  it("GET /health/ready returns 503 without leaking details when DB ping fails", async () => {
    mockMongoState({
      readyState: 1,
      commandImpl: async () => {
        throw new Error(
          "mongodb+srv://secretUser:secretPass@cluster0.example.mongodb.net/hrms failed"
        );
      },
    });

    const res = await fetch(`${baseUrl}/health/ready`);
    const rawText = await res.text();
    const body = JSON.parse(rawText);

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "not_ready",
      checks: { database: "disconnected" },
    });
    assert.equal(rawText.includes("secretUser"), false);
    assert.equal(rawText.includes("mongodb+srv"), false);
  });

  it("GET /health/ready enforces timeout and returns 503 when DB ping hangs", async () => {
    mockMongoState({
      readyState: 1,
      commandImpl: () => new Promise(() => {}),
    });

    const startedAt = Date.now();
    const res = await fetch(`${baseUrl}/health/ready`);
    const elapsedMs = Date.now() - startedAt;
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "not_ready",
      checks: { database: "disconnected" },
    });
    assert.ok(elapsedMs < 3500, `Expected timeout under 3.5s, got ${elapsedMs}ms`);
  });

  it("Existing authenticated endpoints remain protected (401 without token)", async () => {
    const employeesRes = await fetch(`${baseUrl}/api/employees`);
    const profileRes = await fetch(`${baseUrl}/api/auth/profile`);

    assert.equal(employeesRes.status, 401);
    assert.equal(profileRes.status, 401);
  });

  it("Existing root route, 404 handler, and Socket.IO handshake remain unaffected", async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    const rootText = await rootRes.text();
    assert.equal(rootRes.status, 200);
    assert.equal(rootText, "Mini AI-HRMS Backend is Running...");

    const unknownRes = await fetch(`${baseUrl}/health/unknown`);
    assert.equal(unknownRes.status, 404);

    const socketRes = await fetch(
      `${baseUrl}/socket.io/?EIO=4&transport=polling`
    );
    const socketText = await socketRes.text();
    assert.equal(socketRes.status, 200);
    assert.match(socketText, /"sid"/);
  });

  it("GET /health/db returns 200 when MongoDB admin ping succeeds without authentication", async () => {
    let pingCalled = false;
    mockMongoState({
      readyState: 1,
      pingImpl: async () => {
        pingCalled = true;
        return { ok: 1 };
      },
    });

    const res = await fetch(`${baseUrl}/health/db`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(pingCalled, true);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
    assert.deepEqual(body, { status: "ok", database: "connected" });
  });

  it("GET /health/db returns 503 when MongoDB is disconnected or ping fails without leaking info", async () => {
    mockMongoState({ readyState: 0 });
    const disconnectedRes = await fetch(`${baseUrl}/health/db`, { redirect: "manual" });
    const disconnectedBody = await disconnectedRes.json();

    assert.equal(disconnectedRes.status, 503);
    assert.deepEqual(disconnectedBody, {
      status: "error",
      database: "disconnected",
    });

    mockMongoState({
      readyState: 1,
      pingImpl: async () => {
        throw new Error("mongodb+srv://user:pass@cluster0.mongodb.net/secret_db");
      },
    });

    const errorRes = await fetch(`${baseUrl}/health/db`, { redirect: "manual" });
    const rawText = await errorRes.text();
    const errorBody = JSON.parse(rawText);

    assert.equal(errorRes.status, 503);
    assert.deepEqual(errorBody, { status: "error", database: "disconnected" });
    assert.equal(rawText.includes("mongodb+srv"), false);
    assert.equal(rawText.includes("secret_db"), false);
  });

  it("GET /health/db enforces timeout and returns 503 when admin ping hangs", async () => {
    mockMongoState({
      readyState: 1,
      pingImpl: () => new Promise(() => {}),
    });

    const startedAt = Date.now();
    const res = await fetch(`${baseUrl}/health/db`);
    const elapsedMs = Date.now() - startedAt;
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.deepEqual(body, { status: "error", database: "disconnected" });
    assert.ok(elapsedMs < 3500, `Expected timeout under 3.5s, got ${elapsedMs}ms`);
  });

  it("GET /health/db enforces rate limiting when burst traffic exceeds threshold", async () => {
    mockMongoState({
      readyState: 1,
      pingImpl: async () => ({ ok: 1 }),
    });

    let lastStatus = 200;
    for (let i = 0; i < 31; i += 1) {
      const res = await fetch(`${baseUrl}/health/db`);
      lastStatus = res.status;
    }

    assert.equal(lastStatus, 429);
  });
});
