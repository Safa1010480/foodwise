import { LoginAttempt } from "@/models/LoginAttempt";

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
