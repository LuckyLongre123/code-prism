// Polyfill Bun v8 isBuildingSnapshot issue for BSON/Mongoose compatibility
if (typeof process !== 'undefined' && typeof (process as any).getBuiltinModule === 'function') {
  const origGetBuiltinModule = (process as any).getBuiltinModule;
  (process as any).getBuiltinModule = function (name: string) {
    if (name === 'v8') {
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
if (typeof process !== 'undefined' && typeof require !== 'undefined') {
  try {
    const dns = require('dns');
    if (dns && typeof dns.setServers === 'function') {
      dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    }
  } catch {
    // Ignore in non-Node or browser environments
  }
}

import mongoose from 'mongoose';

/**
 * Global MongoDB connection cache for Next.js App Router (serverless / Node runtime).
 * Prevents multiple simultaneous connections across hot module reloads and concurrent requests.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

export const MONGODB_URI = process.env.MONGODB_URI || '';

/**
 * Connects to MongoDB with connection pooling and caching.
 * If MONGODB_URI is absent, returns null instead of throwing, allowing
 * the repository layer to gracefully fall back to local seed data.
 */
export async function connectToDatabase(): Promise<typeof mongoose | null> {
  const uri = process.env.MONGODB_URI || MONGODB_URI;
  if (!uri) {
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 20000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose.connect(uri, opts).then((m) => {
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('Failed to connect to MongoDB:', e);
    throw e;
  }

  return cached.conn;
}

/**
 * Disconnects from MongoDB (useful in test suites or teardown).
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (cached.conn) {
    await cached.conn.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}
