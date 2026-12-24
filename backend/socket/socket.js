import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import { parseCookie } from "cookie";

const app = express();
const server = http.createServer(app);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true, // required so the browser sends the jwt cookie
  },
});

// userId -> number of open connections (tabs)
const onlineCounts = new Map();

// Authenticate every socket using the jwt cookie
io.use((socket, next) => {
  try {
    const cookies = parseCookie(socket.handshake.headers.cookie || "");
    if (!cookies.jwt) {
      console.log(
        "socket auth: no jwt cookie. Cookie header present:",
        !!header,
      );
      return next(new Error("Unauthorized"));
    }
    const decoded = jwt.verify(cookies.jwt, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    console.log("socket auth failed:", err.message);
    next(new Error("Unauthorized"));
  }
});
io.on("connection", (socket) => {
  const userId = socket.userId;
  console.log("socket connected:", userId);

  // Every tab of this user joins a room named after the user id
  socket.join(userId);

  onlineCounts.set(userId, (onlineCounts.get(userId) || 0) + 1);
  io.emit("getOnlineUsers", [...onlineCounts.keys()]);

  socket.on("disconnect", () => {
    const count = (onlineCounts.get(userId) || 1) - 1;
    if (count <= 0) onlineCounts.delete(userId);
    else onlineCounts.set(userId, count);
    io.emit("getOnlineUsers", [...onlineCounts.keys()]);
  });
});

export { app, server, io };
