import { getUpstashConfig, runUpstashPipeline } from "@/lib/db/upstash-redis";
import { normalizePortalOption } from "@/lib/portal/portal-options";
import {
  WAITLIST_EMAILS_KEY,
  WAITLIST_RECORDS_KEY,
  WaitlistRecord,
  portalMemoryStore,
} from "@/lib/portal/portal-memory-store";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SubmitWaitlistResult {
  status: number;
  body: { ok: boolean; isNew?: boolean; error?: string };
}

export async function submitPortalWaitlist({
  email,
  option,
}: {
  email: unknown;
  option: unknown;
}): Promise<SubmitWaitlistResult> {
  const rawEmail = typeof email === "string" ? email : "";
  const normalizedEmail = rawEmail.trim().toLowerCase();

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    return {
      status: 400,
      body: { ok: false, error: "Please enter a valid email address." },
    };
  }

  const optionId = normalizePortalOption(option);
  const record: WaitlistRecord = {
    email: normalizedEmail,
    option: optionId,
    createdAt: new Date().toISOString(),
  };

  const upstash = getUpstashConfig();

  if (upstash) {
    try {
      const addRes = await runUpstashPipeline(upstash, [
        ["SADD", WAITLIST_EMAILS_KEY, normalizedEmail],
      ]);
      const addedCount = Number(addRes[0]?.result ?? 0);
      if (addedCount === 0) {
        // Silent deduplication: return 200 ok with isNew: false without rewriting DB
        return { status: 200, body: { ok: true, isNew: false } };
      }

      await runUpstashPipeline(upstash, [
        ["HSET", WAITLIST_RECORDS_KEY, normalizedEmail, JSON.stringify(record)],
      ]);
      return { status: 200, body: { ok: true, isNew: true } };
    } catch {
      if (portalMemoryStore.waitlistEmails.has(normalizedEmail)) {
        return { status: 200, body: { ok: true, isNew: false } };
      }
      portalMemoryStore.waitlistEmails.add(normalizedEmail);
      portalMemoryStore.waitlistRecords.set(normalizedEmail, record);
      return { status: 200, body: { ok: true, isNew: true } };
    }
  }

  if (portalMemoryStore.waitlistEmails.has(normalizedEmail)) {
    return { status: 200, body: { ok: true, isNew: false } };
  }

  portalMemoryStore.waitlistEmails.add(normalizedEmail);
  portalMemoryStore.waitlistRecords.set(normalizedEmail, record);
  return { status: 200, body: { ok: true, isNew: true } };
}
