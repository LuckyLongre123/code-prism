# Quick Task: MongoDB Circuit Breaker with Cooldown & Fail-Fast Fallback

## User Request
CRITICAL DB OPTIMIZATION: Implement a 'Circuit Breaker with Cooldown' pattern in the MongoDB connection utility to prevent API hanging, prevent log spam, and handle IP whitelist errors gracefully.

1. Locate DB connection utility (`src/lib/db/connect.ts`).
2. Implement Global Circuit Breaker State (`circuitBreakerTimestamp`).
3. Connection logic: Fail-fast check (`DB_CIRCUIT_BREAKER_ACTIVE`), 3s timeout (`serverSelectionTimeoutMS: 3000`), 60s cooldown on failure with clean single log.
4. API Route Fallback: Ensure `/api/problems/[slug]` catches circuit breaker error and cleanly returns local built-in fallback data without console pollution.
