import { getUpstashConfig, runUpstashPipeline } from "@/lib/db/upstash-redis";
import {
  DEFAULT_PORTAL_OPTION_ID,
  PortalOptionId,
  getPortalOptionLabel,
  isValidPortalOption,
} from "@/lib/portal/portal-options";
import {
  WAITLIST_EMAILS_KEY,
  WAITLIST_RECORDS_KEY,
  WaitlistRecord,
  portalMemoryStore,
} from "@/lib/portal/portal-memory-store";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface WaitlistWebhookPayload {
  access_key: string;
  subject: string;
  from_name: string;
  email: string;
  option: PortalOptionId;
  message: string;
  botcheck: boolean;
}

export type WaitlistWebhookSender = (
  url: string,
  payload: WaitlistWebhookPayload,
) => Promise<void>;

export type WaitlistTaskScheduler = (task: () => Promise<void>) => void;

export interface SubmitWaitlistResult {
  status: number;
  body: { ok: boolean; error?: string };
}

async function defaultSendWebhook(
  url: string,
  payload: WaitlistWebhookPayload,
): Promise<void> {
  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function submitPortalWaitlist({
  email,
  option,
  sendWebhook = defaultSendWebhook,
  scheduleNotification,
}: {
  email: unknown;
  option: unknown;
  sendWebhook?: WaitlistWebhookSender;
  scheduleNotification?: WaitlistTaskScheduler;
}): Promise<SubmitWaitlistResult> {
  const rawEmail = typeof email === "string" ? email : "";
  const normalizedEmail = rawEmail.trim().toLowerCase();

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    return {
      status: 400,
      body: { ok: false, error: "Please enter a valid email address." },
    };
  }

  const optionId = isValidPortalOption(option)
    ? option
    : DEFAULT_PORTAL_OPTION_ID;
  const optionLabel = getPortalOptionLabel(optionId);
  const record: WaitlistRecord = {
    email: normalizedEmail,
    option: optionId,
    createdAt: new Date().toISOString(),
  };

  let isNewEmail = false;
  const upstash = getUpstashConfig();

  if (upstash) {
    try {
      const addRes = await runUpstashPipeline(upstash, [
        ["SADD", WAITLIST_EMAILS_KEY, normalizedEmail],
      ]);
      const addedCount = Number(addRes[0]?.result ?? 0);
      if (addedCount === 0) {
        // Silent deduplication: return 200 ok without duplicate save or Web3Forms notification
        return { status: 200, body: { ok: true } };
      }
      isNewEmail = true;
      await runUpstashPipeline(upstash, [
        ["HSET", WAITLIST_RECORDS_KEY, normalizedEmail, JSON.stringify(record)],
      ]);
    } catch {
      if (portalMemoryStore.waitlistEmails.has(normalizedEmail)) {
        return { status: 200, body: { ok: true } };
      }
      portalMemoryStore.waitlistEmails.add(normalizedEmail);
      portalMemoryStore.waitlistRecords.set(normalizedEmail, record);
      isNewEmail = true;
    }
  } else {
    if (portalMemoryStore.waitlistEmails.has(normalizedEmail)) {
      // Silent deduplication: do not save duplicate record and do not trigger Web3Forms
      return { status: 200, body: { ok: true } };
    }
    portalMemoryStore.waitlistEmails.add(normalizedEmail);
    portalMemoryStore.waitlistRecords.set(normalizedEmail, record);
    isNewEmail = true;
  }

  if (isNewEmail) {
    const web3Key = (
      process.env.WEB3FORMS_KEY || process.env.NEXT_PUBLIC_WEB3FORMS_KEY
    )?.trim();

    if (web3Key) {
      const runNotification = async () => {
        try {
          await sendWebhook("https://api.web3forms.com/submit", {
            access_key: web3Key,
            subject: `[CodePrism] Study Portal Waitlist — ${optionLabel}`,
            from_name: "CodePrism Study Portal",
            email: normalizedEmail,
            option: optionId,
            message: `New early release request for ${optionLabel} (${optionId}).`,
            botcheck: false,
          });
        } catch (error) {
          console.error(
            "[portal-waitlist] Failed to deliver Web3Forms notification:",
            error,
          );
        }
      };

      if (scheduleNotification) {
        scheduleNotification(runNotification);
      } else {
        await runNotification();
      }
    }
  }

  return { status: 200, body: { ok: true } };
}
