// controllers/socketController.js

import WebSocket from "ws";
import { generateId } from "../utils/idGenerator.js";
import { EVENTS, SERVER_EVENTS, LIMITS } from "../config/constants.js";
import { addToQueue, removeFromQueue, tryMatch } from "../services/matchmakingService.js";
import { getPartner, removeRoom, getRoomId } from "../services/roomService.js";
import { canSendMessage } from "../services/rateLimiter.js";

const sockets = new Map();

export const handleConnection = (ws) => {
  const userId = generateId();
  sockets.set(userId, ws);

  console.log("User connected:", userId);

  send(userId, SERVER_EVENTS.CONNECTED, { userId });

  ws.on("message", (data) => {
    let parsed;

    try {
      parsed = JSON.parse(data);
    } catch (err) {
      console.error("Invalid JSON received:", data.toString());
      return;
    }

    switch (parsed.type) {
      case EVENTS.START:
        handleStart(userId);
        break;

      case EVENTS.MESSAGE:
        handleMessage(userId, parsed.message);
        break;

      case EVENTS.SKIP:
        handleSkip(userId);
        break;

      case EVENTS.TYPING:
        handleTyping(userId);
        break
      case EVENTS.END:
        handleEnd(userId);
        break;

      default:
        console.warn("Unknown event:", parsed.type);
    }
  });

  ws.on("close", () => handleDisconnect(userId));
};



// ---------- HANDLERS ----------

const handleStart = (userId) => {
  addToQueue(userId);

  const match = tryMatch();

  if (!match) {
    send(userId, SERVER_EVENTS.SEARCHING);
    return;
  }

  send(match.userA, SERVER_EVENTS.MATCHED);
  send(match.userB, SERVER_EVENTS.MATCHED);
};



const handleMessage = (userId, message) => {
  if (!message || message.length > LIMITS.MAX_MESSAGE_LENGTH) return;

  if (!canSendMessage(userId)) return;

  const partner = getPartner(userId);
  if (!partner) return;

  // send to partner
  send(partner, SERVER_EVENTS.MESSAGE, {
    message,
    sender: "stranger",
  });

  // send to self
  send(userId, SERVER_EVENTS.MESSAGE, {
    message,
    sender: "you",
  });
};



const handleSkip = (userId) => {
  const partner = getPartner(userId);
  const roomId = getRoomId(userId);

  if (!roomId) return;

  removeRoom(roomId);

  if (partner) {
    send(partner, SERVER_EVENTS.CHAT_ENDED);

    removeFromQueue(partner);
    handleStart(partner);
  }

  // restart for current user
  handleStart(userId);
};

const handleTyping = (userId) => {
  const partner = getPartner(userId);
  if (!partner) return;

  send(partner, SERVER_EVENTS.TYPING);
};

const handleEnd = (userId) => {
  const partner = getPartner(userId);
  const roomId = getRoomId(userId);

  if (roomId) {
    removeRoom(roomId);
  }

  if (partner) {
    send(partner, SERVER_EVENTS.CHAT_ENDED);
  }

  send(userId, SERVER_EVENTS.CHAT_ENDED);
};



const handleDisconnect = (userId) => {
  const partner = getPartner(userId);
  const roomId = getRoomId(userId);

  removeFromQueue(userId);
  if (partner) removeFromQueue(partner);

  if (roomId) {
    removeRoom(roomId);
  }

  if (partner) {
    send(partner, SERVER_EVENTS.PARTNER_DISCONNECTED);
  }

  sockets.delete(userId);

  console.log("User disconnected:", userId);
};



// ---------- SEND HELPER ----------

const send = (userId, type, payload = {}) => {
  const ws = sockets.get(userId);

  if (!ws || ws.readyState !== WebSocket.OPEN) return;

  ws.send(JSON.stringify({ type, ...payload }));
};