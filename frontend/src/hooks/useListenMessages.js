import { useEffect } from "react";
import { useSocketContext } from "../context/SocketContext.jsx";
import useConversation from "../store/useConversation.js";

const useListenMessages = () => {
  const { socket } = useSocketContext();
  const { selectedConversation, setMessages } = useConversation();

  useEffect(() => {
    if (!socket) return;

    const handler = (newMessage) => {
      // Ignore messages from people whose chat isn't open
      if (newMessage.senderId !== selectedConversation?._id) return;
      newMessage.shouldShake = true;
      setMessages((prev) => [...prev, newMessage]);
    };

    socket.on("new message", handler);
    return () => socket.off("new message", handler);
  }, [socket, selectedConversation?._id, setMessages]);
};

export default useListenMessages;