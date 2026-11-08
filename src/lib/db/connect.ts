// Polyfill Bun v8 isBuildingSnapshot issue for BSON/Mongoose compatibility
if (
  typeof process !== "undefined" &&
  typeof (process as any).getBuiltinModule === "function"
) {
  const origGetBuiltinModule = (process as any).getBuiltinModule;
  (process as any).getBuiltinModule = function (name: string) {
    if (name === "v8") {
      const mod = origGetBuiltinModule.call(process, name);
      return {
        ...mod,
        startupSnapshot: {
          isBuildingSnapshot: () => false,
        },
      };
    }
    return origGetBuiltinModule.call(process, name);
  };
}

// Ensure Windows DNS SRV record resolution works with public fallback
if (typeof process !== "undefined" && typeof require !== "undefined") {
  try {
    const dns = require("dns");
    if (dns && typeof dns.setServers === "function") {
      dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
    }
  } catch {
    // Ignore in non-Node or browser environments
  }
}

import mongoose from "mongoose";

/**
 * Global MongoDB connection cache for Next.js App Router (serverless / Node runtime).
 * Prevents multiple simultaneous connections across hot module reloads and concurrent requests.
 * Includes a circuit-breaker pattern with cooldown to prevent hanging API requests,
 * IP whitelist timeouts, and topology error log spam.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  circuitBreakerTimestamp: number;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
  var mongoose: any;
}

const cached: MongooseCache =
  (global as any).mongooseCache ||
  ((global as any).mongoose?.conn !== undefined
    ? (global as any).mongoose
    : {
        conn: null,
        promise: null,
        circuitBreakerTimestamp: 0,
      });

if (cached.circuitBreakerTimestamp === undefined) {
  cached.circuitBreakerTimestamp = 0;
}

if (!(global as any).mongooseCache) {
  (global as any).mongooseCache = cached;
}
if (!(global as any).mongoose || (global as any).mongoose.conn === undefined) {
  (global as any).mongoose = cached;
}

export const MONGODB_URI = process.env.MONGODB_URI || "";
export const DB_CIRCUIT_BREAKER_ACTIVE = "DB_CIRCUIT_BREAKER_ACTIVE";

/**
 * Connects to MongoDB with connection pooling, caching, and circuit-breaker fail-fast cooldown.
 * If MONGODB_URI is absent, returns null instead of throwing, allowing
 * the repository layer to gracefully fall back to local seed data.
 */
export async function connectToDatabase(): Promise<typeof mongoose | null> {
  const uri = process.env.MONGODB_URI || MONGODB_URI;
  if (!uri) {
    return null;
  }

  // Check Circuit Breaker before attempting any connection
  if (
    cached.circuitBreakerTimestamp &&
    Date.now() < cached.circuitBreakerTimestamp
  ) {
    const remainingSec = Math.ceil(
      (cached.circuitBreakerTimestamp - Date.now()) / 1000,
    );
    throw new Error(
      `DB_CIRCUIT_BREAKER_ACTIVE: MongoDB connection cooldown active (${remainingSec}s remaining).`,
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 3000, // Fail fast in 3s instead of default 10-30s
      socketTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(uri, opts);
  }

  try {
    cached.conn = await cached.promise;
    // Successful connection: clear circuit breaker
    cached.circuitBreakerTimestamp = 0;
  } catch (e: any) {
    cached.promise = null;
    cached.conn = null;
    cached.circuitBreakerTimestamp = Date.now() + 60000; // 1-minute cooldown

    const errMsg = e?.message || String(e);
    console.warn(
      `[MongoDB Circuit Breaker]: Connection failed (${errMsg}). Entering 60s cooldown.`,
    );
    throw e;
  }

  return cached.conn;
}

/**
 * Alias for connectToDatabase (dbConnect)
 */
export const dbConnect = connectToDatabase;

/**
 * Disconnects from MongoDB (useful in test suites or teardown).
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (cached.conn) {
    await cached.conn.disconnect();
    cached.conn = null;
    cached.promise = null;
    cached.circuitBreakerTimestamp = 0;
  }
}

/**
 * Manually reset the circuit breaker timestamp (useful for testing and recovery triggers).
 */
export function resetCircuitBreaker(): void {
  cached.circuitBreakerTimestamp = 0;
}
