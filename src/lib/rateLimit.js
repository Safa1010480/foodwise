import { LoginAttempt } from "@/models/LoginAttempt";
import { AiUsage } from "@/models/AiUsage";
import { getTodayInPakistan } from "@/lib/dates";

export const AI_DAILY_LIMIT = 20;
const MAX_ATTEMPTS_PER_ACCOUNT = 5;
const MAX_ATTEMPTS_PER_IP = 15;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

function buildKeys(ip, email) {
  return {
    accountKey: `login:acct:${ip}:${email.toLowerCase()}`,
    ipKey: `login:ip:${ip}`,
  };
}

export async function checkLoginRateLimit(ip, email) {
  const { accountKey, ipKey } = buildKeys(ip, email);
  const now = new Date();

  const records = await LoginAttempt.find({
    key: { $in: [accountKey, ipKey] },
  }).lean();

  for (const record of records) {
    if (record.lockedUntil && new Date(record.lockedUntil) > now) {
      const retryAfterSeconds = Math.ceil(
        (new Date(record.lockedUntil).getTime() - now.getTime()) / 1000
      );
      return { allowed: false, retryAfterSeconds };
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

async function incrementBucket(key, maxAttempts) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + WINDOW_MS);

  const existing = await LoginAttempt.findOne({ key });

  if (!existing || existing.expiresAt <= now) {
    await LoginAttempt.findOneAndUpdate(
      { key },
      {
        key,
        attempts: 1,
        lockedUntil: null,
        expiresAt,
      },
      { upsert: true, new: true }
    );
    return;
  }

  const nextAttempts = existing.attempts + 1;
  const lockedUntil = nextAttempts >= maxAttempts ? expiresAt : null;

  existing.attempts = nextAttempts;
  existing.lockedUntil = lockedUntil;
  existing.expiresAt = expiresAt;
  await existing.save();
}

export async function recordFailedLogin(ip, email) {
  const { accountKey, ipKey } = buildKeys(ip, email);
  await Promise.all([
    incrementBucket(accountKey, MAX_ATTEMPTS_PER_ACCOUNT),
    incrementBucket(ipKey, MAX_ATTEMPTS_PER_IP),
  ]);
}

export async function clearFailedLogins(ip, email) {
  const { accountKey } = buildKeys(ip, email);
  await LoginAttempt.deleteOne({ key: accountKey });
}

export async function getAiQuotaStatus(userId) {
  const dateKey = getTodayInPakistan();
  const doc = await AiUsage.findOne({ userId, dateKey }).lean();
  const used = doc?.count || 0;
  return {
    used,
    limit: AI_DAILY_LIMIT,
    remaining: Math.max(0, AI_DAILY_LIMIT - used),
    dateKey,
  };
}

/**
 * Atomically consumes 1 AI request from the user's 20/day quota.
 * Safe for concurrent serverless requests on Vercel.
 */
export async function consumeAiQuota(userId) {
  const dateKey = getTodayInPakistan();

  // First try incrementing an existing document only if still below the daily cap
  const incremented = await AiUsage.findOneAndUpdate(
    { userId, dateKey, count: { $lt: AI_DAILY_LIMIT } },
    { $inc: { count: 1 } },
    { new: true }
  ).lean();

  if (incremented) {
    return {
      allowed: true,
      used: incremented.count,
      limit: AI_DAILY_LIMIT,
      remaining: Math.max(0, AI_DAILY_LIMIT - incremented.count),
      dateKey,
    };
  }

  // Check if today's counter already exists (meaning it reached AI_DAILY_LIMIT)
  const existing = await AiUsage.findOne({ userId, dateKey }).lean();
  if (existing) {
    return {
      allowed: false,
      used: existing.count,
      limit: AI_DAILY_LIMIT,
      remaining: 0,
      dateKey,
    };
  }

  // No record yet for today — create it with count: 1
  try {
    const created = await AiUsage.create({ userId, dateKey, count: 1 });
    return {
      allowed: true,
      used: created.count,
      limit: AI_DAILY_LIMIT,
      remaining: AI_DAILY_LIMIT - created.count,
      dateKey,
    };
  } catch (error) {
    // Handle race condition if another request created today's record at the same millisecond
    if (error?.code === 11000) {
      return consumeAiQuota(userId);
    }
    throw error;
  }
}

/**
 * Refunds 1 AI request slot if a scan fails before completing.
 */
export async function refundAiQuota(userId) {
  const dateKey = getTodayInPakistan();
  await AiUsage.findOneAndUpdate(
    { userId, dateKey, count: { $gt: 0 } },
    { $inc: { count: -1 } }
  );
}
