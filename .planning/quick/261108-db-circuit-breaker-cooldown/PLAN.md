# Quick Task Plan: MongoDB Connection Circuit Breaker with Cooldown

## Proposed Steps
1. Add `circuitBreakerTimestamp: number` to `MongooseCache` on `global.mongooseCache` and `global.mongoose`.
2. Update `connectToDatabase` / `dbConnect`:
   - Check `Date.now() < cached.circuitBreakerTimestamp` -> immediately throw `new Error('DB_CIRCUIT_BREAKER_ACTIVE: ...')`.
   - Update `serverSelectionTimeoutMS: 3000` to fail fast.
   - On error: set `cached.circuitBreakerTimestamp = Date.now() + 60000`, clear `cached.promise = null`, and log clean warning.
3. Update `src/lib/db/repository.ts` to suppress console spam when `DB_CIRCUIT_BREAKER_ACTIVE` is triggered.
4. Update `src/app/api/problems/[slug]/route.ts` to catch circuit breaker / connection errors and return local fallback problem data.
5. Add unit tests in `src/lib/db/__tests__/circuit-breaker.test.ts`.
