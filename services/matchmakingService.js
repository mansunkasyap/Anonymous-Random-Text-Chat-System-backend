// services/matchmakingService.js
import { generateId } from "../utils/idGenerator.js";
import { createRoom } from "./roomService.js";

const waitingQueue = [];

export const addToQueue = (userId) => {
  if (waitingQueue.includes(userId)) return;
  waitingQueue.push(userId);
};

export const removeFromQueue = (userId) => {
  const index = waitingQueue.indexOf(userId);
  if (index !== -1) {
    waitingQueue.splice(index, 1);
  }
};

export const tryMatch = () => {
  if (waitingQueue.length < 2) return null;

  const userA = waitingQueue.shift();
  const userB = waitingQueue.shift();

  const roomId = generateId();

  createRoom(userA, userB, roomId);

  return { userA, userB, roomId };
};