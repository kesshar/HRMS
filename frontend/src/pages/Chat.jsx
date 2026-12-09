import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { format } from "date-fns";
import API, { BACKEND_URL, SOCKET_URL } from "../services/api";

const Chat = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [employees, setEmployees] = useState([]);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showGroupChatModal, setShowGroupChatModal] = useState(false);
  const [selectedParticipants, setSelectedParticipants] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [socket, setSocket] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const baseURL = BACKEND_URL;

  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on("receive-message", (data) => {
      if (selectedChat && data.chatId === selectedChat._id && data.message) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
      }
      fetchChats();
    });

    newSocket.on("user-typing", (data) => {
      if (selectedChat && data.chatId === selectedChat._id) {
        setTypingUsers((prev) => [
          ...prev.filter((id) => id !== data.userId),
          data.userName,
        ]);
      }
    });

    newSocket.on("user-stop-typing", (data) => {
      if (selectedChat && data.chatId === selectedChat._id) {
        setTypingUsers((prev) => prev.filter((name) => name !== data.userName));
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [selectedChat]);

  useEffect(() => {
    fetchChats();
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat._id);
      if (socket) {
        socket.emit("join-chat", selectedChat._id);
      }
    }
    return () => {
      if (selectedChat && socket) {
        socket.emit("leave-chat", selectedChat._id);
      }
    };
  }, [selectedChat, socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchChats = async () => {
    try {
      const response = await API.get("/chat/");
      const list = Array.isArray(response.data) ? response.data : [];
      setChats(list.filter((chat) => !chat.linkedReport));
    } catch (error) {
      console.error("Error fetching chats:", error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await API.get("/employees");
      const currentUserId = localStorage.getItem("userId");
      setEmployees(
        (Array.isArray(response.data) ? response.data : []).filter(
          (emp) => emp._id !== currentUserId
        )
      );
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const fetchMessages = async (chatId) => {
    try {
      const response = await API.get(`/chat/${chatId}`);
      setMessages(response.data?.messages || []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return;

    try {
      const response = await API.post("/chat/message", {
        chatId: selectedChat._id,
        content: newMessage,
      });

      const sentMessage = response.data?.message || response.data;
      if (sentMessage) {
        setMessages((prev) => [...prev, sentMessage]);

        if (socket) {
          socket.emit("send-message", {
            chatId: selectedChat._id,
            message: sentMessage,
          });
        }
      }

      setNewMessage("");
      setIsTyping(false);
      fetchChats();
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleTyping = () => {
    if (!isTyping && socket && selectedChat) {
      setIsTyping(true);
      socket.emit("typing", {
        chatId: selectedChat._id,
        userId: localStorage.getItem("userId"),
        userName: "Someone",
      });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (isTyping && socket && selectedChat) {
        setIsTyping(false);
        socket.emit("stop-typing", {
          chatId: selectedChat._id,
          userId: localStorage.getItem("userId"),
          userName: "Someone",
        });
      }
    }, 1000);
  };

  const createOneOnOneChat = async (participantId) => {
    try {
      const userRole = localStorage.getItem("userRole")?.toUpperCase();
      const isAdmin = userRole === "ADMIN" || userRole === "HR";
      const response = await API.post("/chat/one-on-one", {
        participantId,
        isAdminChat: isAdmin,
      });
      setSelectedChat(response.data);
      setShowNewChatModal(false);
      fetchChats();
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  };

  const createGroupChat = async () => {
    if (!groupName.trim() || selectedParticipants.length < 2) return;

    try {
      const response = await API.post("/chat/group", {
        name: groupName,
        participants: selectedParticipants,
      });
      setSelectedChat(response.data);
      setShowGroupChatModal(false);
      setGroupName("");
      setSelectedParticipants([]);
      fetchChats();
    } catch (error) {
      console.error("Error creating group chat:", error);
    }
  };

  const createAdminChat = async () => {
    try {
      const response = await API.post("/chat/one-on-one", {
        participantId: localStorage.getItem("userId"),
        isAdminChat: true,
      });
      setSelectedChat(response.data);
      fetchChats();
    } catch (error) {
      console.error("Error creating admin chat:", error);
    }
  };

  const getChatName = (chat) => {
    if (!chat) return "";
    if (chat.linkedReport) return `Report: ${chat.linkedReport.reason || "Issue"}`;
    if (chat.isGroupChat) return chat.groupName || "Unnamed Group";
    if (chat.isAdminChat) {
      const userRole = localStorage.getItem("userRole")?.toUpperCase();
      if (userRole === "ADMIN" || userRole === "HR") {
        return chat.participants?.[0]?.name || "Employee Support";
      }
      return "Admin / HR Support";
    }
    const currentUserId = localStorage.getItem("userId");
    const otherParticipant = chat.participants?.find((p) => p._id !== currentUserId);
    return otherParticipant?.name || "Unknown User";
  };

  const resolveProfileImageUrl = (profileImage) => {
    if (!profileImage) return null;
    const value = String(profileImage).trim().replace(/\\/g, "/");
    if (!value) return null;
    if (/^(https?:|data:|blob:)/i.test(value)) return value;
    const path = value.startsWith("/") ? value : `/${value}`;
    return `${baseURL}${path}`;
  };

  const getProfileImageValue = (person) =>
    person?.profilePic || person?.profileImage || person?.avatar || person?.photo || null;

  const getChatImage = (chat) => {
    if (!chat || chat.isGroupChat) return null;
    if (chat.isAdminChat) {
      const userRole = localStorage.getItem("userRole")?.toUpperCase();
      if (userRole === "ADMIN" || userRole === "HR") {
        return resolveProfileImageUrl(getProfileImageValue(chat.participants?.[0]));
      }
      return null;
    }
    const currentUserId = localStorage.getItem("userId");
    const otherParticipant = chat.participants?.find((p) => p._id !== currentUserId);
    return resolveProfileImageUrl(getProfileImageValue(otherParticipant));
  };

  const getInitials = (name) => {
    const parts = String(name || "")
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "?";
    return parts.length === 1
      ? parts[0].slice(0, 2).toUpperCase()
      : `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const Avatar = ({ src, name }) => {
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      setFailed(false);
    }, [src]);

    if (src && !failed) {
      return (
        <img
          src={src}
          alt={name || "Avatar"}
          onError={() => setFailed(true)}
          className="h-9 w-9 shrink-0 rounded-full border border-[#E2E3DE] object-cover"
        />
      );
    }

    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF3F1] text-xs font-semibold text-[#0F4C45]">
        {getInitials(name)}
      </div>
    );
  };

  const getMessageSenderName = (message) => {
    if (!message) return "Unknown";
    if (message.senderRole === "ADMIN" || message.senderRole === "HR") return "HR Admin";
    if (typeof message.sender === "object" && message.sender?.name) return message.sender.name;
    return "User";
  };

  const isMyMessage = (message) => {
    const currentUserId = localStorage.getItem("userId")?.toString();
    const userRole = localStorage.getItem("userRole")?.toUpperCase();
    const isAdmin = userRole === "ADMIN" || userRole === "HR";
    const senderId = (message.sender?._id || message.sender)?.toString();
    if (senderId && currentUserId && senderId === currentUserId) return true;
    if (isAdmin && (message.senderRole === "ADMIN" || message.senderRole === "HR")) return true;
    if (selectedChat?.isAdminChat && isAdmin) {
      const employeeId = selectedChat.participants?.[0]?._id?.toString();
      if (!senderId || senderId !== employeeId) return true;
    }
    return false;
  };

  const userIsNonAdmin =
    localStorage.getItem("userRole")?.toUpperCase() !== "ADMIN" &&
    localStorage.getItem("userRole")?.toUpperCase() !== "HR";

  return (
    <div className="z-panel flex h-[calc(100vh-8.5rem)] min-h-[480px] overflow-hidden">
      {/* Conversations Column */}
      <aside
        className={`${
          selectedChat ? "hidden md:flex" : "flex"
        } w-full flex-col border-r border-[#E2E3DE] bg-white md:w-80`}
      >
        <div className="border-b border-[#E2E3DE] px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-heading text-base font-semibold text-[#14191F]">
                Team Chat
              </h1>
              <p className="text-xs text-[#5D6775]">
                {chats.length} conversation{chats.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowNewChatModal(true)}
                className="z-btn z-btn-primary z-btn-sm"
                title="New direct chat"
              >
                + Direct
              </button>
              <button
                type="button"
                onClick={() => setShowGroupChatModal(true)}
                className="z-btn z-btn-secondary z-btn-sm"
                title="Create group chat"
              >
                Group
              </button>
            </div>
          </div>

          {userIsNonAdmin && (
            <button
              type="button"
              onClick={createAdminChat}
              className="z-btn z-btn-ghost z-btn-sm mt-2 w-full justify-start border border-[#E2E3DE] text-[#0F4C45]"
            >
              Message HR / Admin Support
            </button>
          )}
        </div>

        <div className="flex-1 divide-y divide-[#ECECE8] overflow-y-auto">
          {chats.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#5D6775]">
              No conversations yet. Start a direct or group chat.
            </p>
          ) : (
            chats.map((chat) => {
              const active = selectedChat?._id === chat._id;
              return (
                <button
                  key={chat._id}
                  type="button"
                  onClick={() => setSelectedChat(chat)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                    active ? "bg-[#EAF3F1]" : "hover:bg-[#F7F7F5]"
                  }`}
                >
                  <Avatar src={getChatImage(chat)} name={getChatName(chat)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-sm font-medium ${
                          active ? "text-[#0F4C45]" : "text-[#14191F]"
                        }`}
                      >
                        {getChatName(chat)}
                      </span>
                      {chat.lastMessage?.timestamp &&
                        !isNaN(new Date(chat.lastMessage.timestamp)) && (
                          <span className="shrink-0 font-mono text-[11px] text-[#5D6775]">
                            {format(new Date(chat.lastMessage.timestamp), "HH:mm")}
                          </span>
                        )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5D6775]">
                      {chat.lastMessage ? chat.lastMessage.content : "No messages yet"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Thread Column */}
      <section
        className={`${
          selectedChat ? "flex" : "hidden md:flex"
        } min-w-0 flex-1 flex-col bg-[#F7F7F5]`}
      >
        {selectedChat ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E3DE] bg-white px-5 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedChat(null)}
                  className="z-btn z-btn-ghost z-btn-sm md:hidden"
                >
                  ← Back
                </button>
                <Avatar src={getChatImage(selectedChat)} name={getChatName(selectedChat)} />
                <div>
                  <h2 className="font-heading text-sm font-semibold text-[#14191F]">
                    {getChatName(selectedChat)}
                  </h2>
                  <p className="text-xs text-[#5D6775]">
                    {typingUsers.length > 0
                      ? `${typingUsers.join(", ")} typing...`
                      : "Connected"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {messages.map((message, index) => {
                const isMine = isMyMessage(message);
                return (
                  <div
                    key={message._id || index}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    {!isMine && (
                      <span className="mb-1 text-[11px] font-medium text-[#5D6775]">
                        {getMessageSenderName(message)}
                      </span>
                    )}
                    <div
                      className={`max-w-xs rounded-lg px-3.5 py-2 text-sm lg:max-w-md ${
                        isMine
                          ? "bg-[#0F4C45] text-white"
                          : "border border-[#E2E3DE] bg-white text-[#14191F]"
                      }`}
                    >
                      <p className="leading-relaxed">{message.content}</p>
                    </div>
                    {message.timestamp && !isNaN(new Date(message.timestamp)) && (
                      <span className="mt-1 font-mono text-[11px] text-[#5D6775]">
                        {format(new Date(message.timestamp), "HH:mm")}
                      </span>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-[#E2E3DE] bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") sendMessage();
                  }}
                  placeholder="Write a message..."
                  className="z-input flex-1"
                />
                <button
                  type="button"
                  onClick={sendMessage}
                  disabled={!newMessage.trim()}
                  className="z-btn z-btn-primary"
                >
                  Send
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="text-center">
              <p className="font-heading text-base font-semibold text-[#14191F]">
                Select a conversation
              </p>
              <p className="mt-1 text-sm text-[#5D6775]">
                Choose a thread on the left or start a new direct or group chat.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewChatModal(false);
          }}
        >
          <div className="z-panel flex max-h-[28rem] w-full max-w-sm flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E3DE] px-5 py-3.5">
              <h3 className="font-heading text-base font-semibold text-[#14191F]">
                Start Direct Chat
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="z-btn z-btn-ghost z-btn-sm"
              >
                Close
              </button>
            </div>
            <div className="flex-1 divide-y divide-[#ECECE8] overflow-y-auto">
              {employees.map((employee) => (
                <button
                  key={employee._id}
                  type="button"
                  onClick={() => createOneOnOneChat(employee._id)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#F7F7F5]"
                >
                  <Avatar
                    src={resolveProfileImageUrl(getProfileImageValue(employee))}
                    name={employee.name}
                  />
                  <span className="text-sm font-medium text-[#14191F]">{employee.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Group Chat Modal */}
      {showGroupChatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowGroupChatModal(false);
              setGroupName("");
              setSelectedParticipants([]);
            }
          }}
        >
          <div className="z-panel w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E3DE] px-5 py-3.5">
              <h3 className="font-heading text-base font-semibold text-[#14191F]">
                Create Group Chat
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowGroupChatModal(false);
                  setGroupName("");
                  setSelectedParticipants([]);
                }}
                className="z-btn z-btn-ghost z-btn-sm"
              >
                Close
              </button>
            </div>

            <div className="p-5">
              <input
                type="text"
                placeholder="Group name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="z-input mb-3"
              />
              <div className="max-h-48 divide-y divide-[#ECECE8] overflow-y-auto rounded-md border border-[#E2E3DE]">
                {employees.map((employee) => (
                  <label
                    key={employee._id}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-[#F7F7F5]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(employee._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedParticipants([...selectedParticipants, employee._id]);
                        } else {
                          setSelectedParticipants(
                            selectedParticipants.filter((id) => id !== employee._id)
                          );
                        }
                      }}
                      className="h-4 w-4 accent-[#0F4C45]"
                    />
                    <span className="text-sm font-medium text-[#14191F]">
                      {employee.name}
                    </span>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowGroupChatModal(false);
                    setGroupName("");
                    setSelectedParticipants([]);
                  }}
                  className="z-btn z-btn-secondary z-btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={createGroupChat}
                  disabled={!groupName.trim() || selectedParticipants.length < 2}
                  className="z-btn z-btn-primary z-btn-sm"
                >
                  Create Group
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
