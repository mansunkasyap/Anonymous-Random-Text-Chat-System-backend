// services/roomService.js

const activeRooms = new Map();
const userToRoom = new Map();

export const createRoom = (userA, userB, roomId) => {
  activeRooms.set(roomId, { userA, userB });
  userToRoom.set(userA, roomId);
  userToRoom.set(userB, roomId);
};

export const getRoomByUser = (userId) => {
  const roomId = userToRoom.get(userId);
  return activeRooms.get(roomId);
};

export const getPartner = (userId) => {
  const room = getRoomByUser(userId);
  if (!room) return null;

  return room.userA === userId ? room.userB : room.userA;
};

export const removeRoom = (roomId) => {
  const room = activeRooms.get(roomId);
  if (!room) return;

  userToRoom.delete(room.userA);
  userToRoom.delete(room.userB);
  activeRooms.delete(roomId);
};

export const getRoomId = (userId) => userToRoom.get(userId);