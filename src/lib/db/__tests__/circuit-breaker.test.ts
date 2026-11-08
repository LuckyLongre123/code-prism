import "../polyfill-v8.js";
import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  connectToDatabase,
  dbConnect,
  resetCircuitBreaker,
  DB_CIRCUIT_BREAKER_ACTIVE,
} from "../connect";
import mongoose from "mongoose";
import { GET as getProblemBySlugRoute } from "@/app/api/problems/[slug]/route";
import { NextRequest } from "next/server";

describe("MongoDB Connection Circuit Breaker & Fallback (CRITICAL DB OPTIMIZATION)", () => {
  const origUri = process.env.MONGODB_URI;

  beforeEach(() => {
    resetCircuitBreaker();
    const cached = (global as any).mongooseCache || (global as any).mongoose;
    if (cached) {
      cached.conn = null;
      cached.promise = null;
      cached.circuitBreakerTimestamp = 0;
    }
    process.env.MONGODB_URI = "mongodb://localhost:27017/test-db";
  });

  afterEach(() => {
    resetCircuitBreaker();
    process.env.MONGODB_URI = origUri;
  });

  it("registers circuitBreakerTimestamp on global mongoose cache", () => {
    const cached = (global as any).mongooseCache || (global as any).mongoose;
    expect(cached).toBeDefined();
    expect(typeof cached.circuitBreakerTimestamp).toBe("number");
  });

  it("dbConnect alias points directly to connectToDatabase", () => {
    expect(dbConnect).toBe(connectToDatabase);
  });

  it("immediately throws DB_CIRCUIT_BREAKER_ACTIVE if cooldown timestamp is in the future without calling mongoose.connect", async () => {
    const cached = (global as any).mongooseCache || (global as any).mongoose;
    cached.circuitBreakerTimestamp = Date.now() + 30000; // 30s in future

    let connectCalled = false;
    const origConnect = mongoose.connect;
    (mongoose as any).connect = (() => {
      connectCalled = true;
      return Promise.resolve(mongoose);
    }) as any;

    try {
      await expect(connectToDatabase()).rejects.toThrow(
        DB_CIRCUIT_BREAKER_ACTIVE,
      );
      expect(connectCalled).toBe(false);
    } finally {
      (mongoose as any).connect = origConnect;
    }
  });

  it("enters 60s cooldown, clears cached promise, and logs single warning when connection fails", async () => {
    const cached = (global as any).mongooseCache || (global as any).mongoose;

    const origConnect = mongoose.connect;
    (mongoose as any).connect = (() => {
      return Promise.reject(new Error("MongooseServerSelectionError: IP not whitelisted"));
    }) as any;

    const warnLogs: string[] = [];
    const origWarn = console.warn;
    console.warn = (...args: any[]) => {
      warnLogs.push(args.join(" "));
    };

    try {
      await expect(connectToDatabase()).rejects.toThrow("IP not whitelisted");
      expect(cached.circuitBreakerTimestamp).toBeGreaterThan(Date.now() + 50000);
      expect(cached.promise).toBeNull();
      expect(cached.conn).toBeNull();
      expect(warnLogs.some((l) => l.includes("[MongoDB Circuit Breaker]"))).toBe(true);
    } finally {
      (mongoose as any).connect = origConnect;
      console.warn = origWarn;
    }
  });

  it("uses fast serverSelectionTimeoutMS: 3000 in connection options", async () => {
    let capturedOpts: any = null;
    const origConnect = mongoose.connect;
    (mongoose as any).connect = ((uri: string, opts: any) => {
      capturedOpts = opts;
      return Promise.resolve(mongoose);
    }) as any;

    try {
      await connectToDatabase();
      expect(capturedOpts).toBeDefined();
      expect(capturedOpts.serverSelectionTimeoutMS).toBe(3000);
    } finally {
      (mongoose as any).connect = origConnect;
    }
  });

  it("API route /api/problems/[slug] cleanly returns local fallback without console.error when Circuit Breaker is active", async () => {
    const cached = (global as any).mongooseCache || (global as any).mongoose;
    cached.circuitBreakerTimestamp = Date.now() + 45000;

    const errorLogs: string[] = [];
    const origError = console.error;
    console.error = (...args: any[]) => {
      errorLogs.push(args.join(" "));
    };

    try {
      const request = new NextRequest(
        "http://localhost:3000/api/problems/linked-list-cycle",
      );
      const response = await getProblemBySlugRoute(request, {
        params: Promise.resolve({ slug: "linked-list-cycle" }),
      });

      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.success).toBe(true);
      expect(json.data.slug).toBe("linked-list-cycle");
      expect(json.isFallback).toBe(true);
      // Guarantees zero console.error pollution
      expect(errorLogs.length).toBe(0);
    } finally {
      console.error = origError;
    }
  });
});
