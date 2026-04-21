// services/rateLimiter.js
import { LIMITS } from "../config/constants.js";

const userMessages = new Map();

export const canSendMessage = (userId) => {
  const now = Date.now();
  const window = 5000;

  const timestamps = userMessages.get(userId) || [];

  const filtered = timestamps.filter(t => now - t < window);

  if (filtered.length >= LIMITS.MAX_MESSAGES_PER_5_SEC) {
    return false;
  }

  filtered.push(now);
  userMessages.set(userId, filtered);

  return true;
};