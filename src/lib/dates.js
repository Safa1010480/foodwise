export const PAKISTAN_TIMEZONE = "Asia/Karachi";

/**
 * Returns today's calendar date in Pakistan time (Asia/Karachi) as "YYYY-MM-DD".
 * Works identically on a student's PC in Pakistan and on UTC servers like Vercel.
 */
export function getTodayInPakistan() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PAKISTAN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Adds a number of calendar days to a "YYYY-MM-DD" string and returns "YYYY-MM-DD".
 */
export function addDaysToDateString(dateStr, days) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day + days));
  return utcDate.toISOString().slice(0, 10);
}

/**
 * Stores a date-only "YYYY-MM-DD" string at 12:00:00 UTC so timezone offsets
 * (like UTC+5 in Pakistan) never accidentally shift the calendar day backward or forward.
 */
export function parseDateOnlyToUtcNoon(dateStr) {
  return new Date(`${dateStr}T12:00:00.000Z`);
}

/**
 * Converts a stored Date (or ISO string) back to "YYYY-MM-DD".
 */
export function toDateString(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/**
 * Returns the whole number of calendar days between today (in Asia/Karachi)
 * and the item's expiry date. Negative = expired, 0 = expires today.
 */
export function getDaysUntilExpiry(expiryDate, todayStr = getTodayInPakistan()) {
  const expiryStr = toDateString(expiryDate);
  if (!expiryStr) return 0;

  const [ey, em, ed] = expiryStr.split("-").map(Number);
  const [ty, tm, td] = todayStr.split("-").map(Number);

  const expiryUtc = Date.UTC(ey, em - 1, ed);
  const todayUtc = Date.UTC(ty, tm - 1, td);

  return Math.round((expiryUtc - todayUtc) / 86400000);
}

/**
 * Returns status ("expired" | "expiring_soon" | "fresh"), daysLeft, and a friendly label.
 */
export function getExpiryStatus(expiryDate, todayStr = getTodayInPakistan()) {
  const daysLeft = getDaysUntilExpiry(expiryDate, todayStr);

  if (daysLeft < 0) {
    const overdue = Math.abs(daysLeft);
    return {
      status: "expired",
      daysLeft,
      label:
        overdue === 1 ? "Expired yesterday" : `Expired ${overdue} days ago`,
    };
  }

  if (daysLeft === 0) {
    return {
      status: "expiring_soon",
      daysLeft: 0,
      label: "Expires today",
    };
  }

  if (daysLeft <= 3) {
    return {
      status: "expiring_soon",
      daysLeft,
      label: daysLeft === 1 ? "Expires tomorrow" : `Expires in ${daysLeft} days`,
    };
  }

  return {
    status: "fresh",
    daysLeft,
    label: `Fresh · ${daysLeft} days left`,
  };
}

/**
 * Formats a stored date-only value cleanly for display, e.g. "13 Dec 2026".
 */
export function formatDisplayDate(expiryDate) {
  const dateStr = toDateString(expiryDate);
  if (!dateStr) return "—";
  const date = parseDateOnlyToUtcNoon(dateStr);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
