import mongoose from "mongoose";
import User from "../model/user.model.js";
import Conversation from "../model/conversation.model.js";
import Message from "../model/message.model.js";
import { io } from "../socket/socket.js";
export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body || {};
    const { id: receiverId } = req.params;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message can't be empty" });
    }
    const trimmedMessage = message.trim();
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ error: "Message is too long" });
    }
    if (!mongoose.isValidObjectId(receiverId)) {
      return res.status(400).json({ error: "Invalid user id" });
    }
    if (!(await User.exists({ _id: receiverId }))) {
      return res.status(404).json({ error: "User not found" });
    }

    const senderId = req.user._id;

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId] },
    });
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
      });
    }
    const newMessage = new Message({
      senderId,
      receiverId,
      message: trimmedMessage,
    });
    if (newMessage) {
      conversation.messages.push(newMessage._id);
    }
    await Promise.all([conversation.save(), newMessage.save()]);
    io.to(receiverId.toString()).emit("new message", newMessage);

    res.status(200).json(newMessage);
  } catch (error) {
    console.log("error in message controller", error.message);
    res.status(500).json({ error: "internal server error" });
  }
};

export const getMessage = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    if (!mongoose.isValidObjectId(userToChatId)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const senderId = req.user._id;
    const conversation = await Conversation.findOne({
      participants: { $all: [senderId, userToChatId] },
    }).populate("messages");

    if (!conversation) return res.status(200).json([]);

    const messages = conversation.messages;
    res.status(200).json(messages);
  } catch (error) {
    console.log("error in get message", error.message);
    res.status(500).json({ error: "internal server error" });
  }
};
