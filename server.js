import "dotenv/config";
import http from "http";
import { WebSocketServer } from "ws";
import { handleConnection } from "./controllers/socketController.js";

const PORT = process.env.PORT || 3000;

const server = http.createServer();

const wss = new WebSocketServer({ server });

wss.on("connection", handleConnection);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});