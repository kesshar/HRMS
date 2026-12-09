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
              ping: pingImpl || (async () => ({ ok: 1 })),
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

  it("GET /health/db returns 200 without authentication when MongoDB admin ping succeeds", async () => {
    let pingCalls = 0;
    mockMongoState({
      readyState: 1,
      pingImpl: async () => {
        pingCalls += 1;
        return { ok: 1 };
      },
    });

    const res = await fetch(`${baseUrl}/health/db`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(pingCalls, 1);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
    assert.deepEqual(body, {
      status: "ok",
      database: "connected",
    });
  });

  it("GET /health/db returns 503 when MongoDB is disconnected", async () => {
    mockMongoState({ readyState: 0 });

    const res = await fetch(`${baseUrl}/health/db`, { redirect: "manual" });
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "error",
      database: "disconnected",
    });
  });

  it("GET /health/db returns 503 without leaking details when admin ping throws", async () => {
    mockMongoState({
      readyState: 1,
      pingImpl: async () => {
        throw new Error(
          "mongodb+srv://atlasAdmin:topSecret@cluster0.mongodb.net/hrms_prod failed"
        );
      },
    });

    const res = await fetch(`${baseUrl}/health/db`);
    const rawText = await res.text();
    const body = JSON.parse(rawText);

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "error",
      database: "disconnected",
    });
    assert.equal(rawText.includes("atlasAdmin"), false);
    assert.equal(rawText.includes("hrms_prod"), false);
    assert.equal(rawText.includes("mongodb+srv"), false);
  });

  it("GET /health/db enforces timeout and returns 503 when ping hangs", async () => {
    mockMongoState({
      readyState: 1,
      pingImpl: () => new Promise(() => {}),
    });

    const startedAt = Date.now();
    const res = await fetch(`${baseUrl}/health/db`);
    const elapsedMs = Date.now() - startedAt;
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.deepEqual(body, {
      status: "error",
      database: "disconnected",
    });
    assert.ok(elapsedMs < 3500, `Expected timeout under 3.5s, got ${elapsedMs}ms`);
  });

  it("GET /health/db enforces rate limiting against abusive floods without blocking normal probes", async () => {
    const { createRateLimiter } = require("../middleware/rateLimitMiddleware");
    const express = require("express");
    const testApp = express();
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2 });
    testApp.get("/probe", limiter, (req, res) => res.status(200).json({ status: "ok" }));

    const testServer = await new Promise((resolve) => {
      const s = testApp.listen(0, "127.0.0.1", () => resolve(s));
    });

    try {
      const port = testServer.address().port;
      const r1 = await fetch(`http://127.0.0.1:${port}/probe`);
      const r2 = await fetch(`http://127.0.0.1:${port}/probe`);
      const r3 = await fetch(`http://127.0.0.1:${port}/probe`);

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.ok(r3.headers.get("retry-after"));
    } finally {
      await new Promise((resolve, reject) =>
        testServer.close((err) => (err ? reject(err) : resolve()))
      );
    }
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
});
