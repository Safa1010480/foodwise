import mongoose from "mongoose";

const LoginAttemptSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  lockedUntil: {
    type: Date,
    default: null,
  },
  // MongoDB TTL index automatically deletes expired rate-limit records
  expiresAt: {
    type: Date,
    required: true,
    index: { expireAfterSeconds: 0 },
  },
});

export const LoginAttempt =
  mongoose.models.LoginAttempt ||
  mongoose.model("LoginAttempt", LoginAttemptSchema);
