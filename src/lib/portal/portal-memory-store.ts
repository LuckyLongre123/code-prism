import {
  PortalOptionCounts,
  PortalOptionId,
  createEmptyOptionCounts,
} from "./portal-options";

export const PORTAL_TOTAL_KEY = "codeprism:portal_interest:total";
export const PORTAL_OPTIONS_KEY = "codeprism:portal_interest:options";
export const WAITLIST_EMAILS_KEY = "codeprism:waitlist:emails";
export const WAITLIST_RECORDS_KEY = "codeprism:waitlist:records";

export interface WaitlistRecord {
  email: string;
  option: string;
  createdAt: string;
}

export const portalMemoryStore = {
  total: 0,
  options: createEmptyOptionCounts() as PortalOptionCounts,
  recentIpTimestamps: new Map<string, number>(),
  waitlistEmails: new Set<string>(),
  waitlistRecords: new Map<string, WaitlistRecord>(),
};

export function resetPortalMemoryForTests() {
  portalMemoryStore.total = 0;
  const empty = createEmptyOptionCounts();
  for (const key of Object.keys(empty) as PortalOptionId[]) {
    portalMemoryStore.options[key] = 0;
  }
  portalMemoryStore.recentIpTimestamps.clear();
  portalMemoryStore.waitlistEmails.clear();
  portalMemoryStore.waitlistRecords.clear();
}
