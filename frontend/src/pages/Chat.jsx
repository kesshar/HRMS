import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import API, { BACKEND_URL, SOCKET_URL } from "../services/api";
import { format } from "date-fns";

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
          ...prev.filter((u) => u !== data.userName),
          data.userName,
        ]);
      }
    });

    newSocket.on("user-stop-typing", (data) => {
      if (selectedChat && data.chatId === selectedChat._id) {
        setTypingUsers((prev) => prev.filter((u) => u !== data.userName));
      }
    });

    return () => newSocket.close();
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
      const filteredChats = (response.data || []).filter(
        (chat) => !chat.linkedReport
      );
      setChats(filteredChats);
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
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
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

  const createAdminChat = async () => {
    try {
      const myId = localStorage.getItem("userId");
      const response = await API.post("/chat/one-on-one", {
        participantId: myId,
        isAdminChat: true,
      });
      setSelectedChat(response.data);
      fetchChats();
    } catch (error) {
      console.error("Error creating admin chat:", error);
    }
  };

  const createGroupChat = async () => {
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
      socket.emit("typing", { chatId: selectedChat._id, userName: "You" });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (socket && selectedChat) {
        socket.emit("stop-typing", { chatId: selectedChat._id, userName: "You" });
      }
      setIsTyping(false);
    }, 1000);
  };

  const getChatName = (chat) => {
    if (!chat) return "Unknown";
    if (chat.linkedReport) return `Report: ${chat.linkedReport.reason || "Issue"}`;
    if (chat.isAdminChat) {
      const userRole = localStorage.getItem("userRole")?.toUpperCase();
      if (userRole === "ADMIN" || userRole === "HR") {
        return chat.participants?.[0]?.name || "Team Member";
      }
      return "HR Support";
    }
    if (chat.isGroupChat) return chat.groupName || "Group Chat";
    const currentUserId = localStorage.getItem("userId");
    const otherParticipant = chat.participants?.find(
      (p) => p._id !== currentUserId
    );
    return otherParticipant?.name || "Team Member";
  };

  const getProfileImageValue = (person) =>
    person?.profilePic || person?.profileImage || person?.avatar || person?.photo || null;

  const resolveProfileImageUrl = (profileImage) => {
    if (!profileImage) return null;
    const value = String(profileImage).trim().replace(/\\/g, "/");
    if (!value) return null;
    if (/^(https?:|data:|blob:)/i.test(value)) return value;
    const path = value.startsWith("/") ? value : `/${value}`;
    return `${baseURL}${path}`;
  };

  const getInitials = (name) => {
    const safe = String(name || "").trim();
    if (!safe) return "?";
    const parts = safe.split(/\s+/).filter(Boolean);
    return `${parts[0]?.[0] || "?"}${parts.length > 1 ? parts[parts.length - 1]?.[0] : ""}`.toUpperCase();
  };

  const Avatar = ({ src, name, className, fallbackClassName }) => {
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      setFailed(false);
    }, [src]);

    if (!src || failed) {
      return (
        <div className={fallbackClassName || className} aria-hidden="true">
          {getInitials(name)}
        </div>
      );
    }

    return (
      <img
        src={src}
        alt={name || "User avatar"}
        className={`${className} bg-white`}
        onError={() => setFailed(true)}
      />
    );
  };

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
    const otherParticipant = chat.participants?.find(
      (p) => p._id !== currentUserId
    );
    return resolveProfileImageUrl(getProfileImageValue(otherParticipant));
  };

  const getMessageSender = (message) => {
    const senderId = message?.sender?._id || message?.sender;
    if (!senderId) return null;
    if (message?.sender && typeof message.sender === "object") return message.sender;
    return selectedChat?.participants?.find((p) => p._id === senderId) || null;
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

  const userRoleUpper = localStorage.getItem("userRole")?.toUpperCase();
  const isAdminUser = userRoleUpper === "ADMIN" || userRoleUpper === "HR";

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-8.5rem)] min-h-[520px] bg-white border border-[#E2E8F0] rounded-lg flex overflow-hidden">
      {/* Conversations List */}
      <aside
        className={`${
          selectedChat ? "hidden md:flex" : "flex"
        } w-full md:w-80 border-r border-[#E2E8F0] flex-col bg-white flex-shrink-0`}
        aria-label="Conversations"
      >
        <div className="px-4 py-3.5 border-b border-[#E2E8F0] bg-[#F1F5F9] flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-[#0F172A]">Messages</h1>
            <p className="text-xs text-[#475569] tabular-nums">
              {chats.length} conversation{chats.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              title="New message"
              aria-label="Start new conversation"
              className="w-9 h-9 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setShowGroupChatModal(true)}
              title="New group chat"
              aria-label="Create group chat"
              className="w-9 h-9 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white flex items-center justify-center"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            {!isAdminUser && (
              <button
                type="button"
                onClick={createAdminChat}
                title="Contact HR Support"
                aria-label="Contact HR Support"
                className="px-2.5 h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
              >
                HR
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
          {chats.length === 0 ? (
            <p className="p-6 text-center text-sm text-[#475569]">
              No conversations yet.
            </p>
          ) : (
            chats.map((chat) => {
              const active = selectedChat?._id === chat._id;
              const name = getChatName(chat);
              return (
                <button
                  key={chat._id}
                  type="button"
                  onClick={() => setSelectedChat(chat)}
                  className={`w-full text-left flex items-center gap-3 px-4 py-3 border-l-[3px] transition-colors min-h-[60px] ${
                    active
                      ? "bg-[#EFF6FF] border-[#1D4ED8]"
                      : "bg-white border-transparent hover:bg-[#F8FAFC]"
                  }`}
                >
                  <Avatar
                    src={getChatImage(chat)}
                    name={name}
                    className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] flex-shrink-0"
                    fallbackClassName="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-xs font-semibold flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold truncate ${
                          active ? "text-[#1D4ED8]" : "text-[#0F172A]"
                        }`}
                      >
                        {name}
                      </span>
                      {chat.lastMessage?.timestamp &&
                        !isNaN(new Date(chat.lastMessage.timestamp)) && (
                          <span className="text-xs text-[#64748B] tabular-nums flex-shrink-0">
                            {format(new Date(chat.lastMessage.timestamp), "HH:mm")}
                          </span>
                        )}
                    </div>
                    <p className="text-xs text-[#475569] truncate mt-0.5">
                      {chat.lastMessage ? chat.lastMessage.content : "No messages yet"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Conversation */}
      <div
        className={`${
          selectedChat ? "flex" : "hidden md:flex"
        } flex-1 flex-col min-w-0 bg-[#F8FAFC]`}
      >
        {selectedChat ? (
          <>
            <div className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 h-16 flex items-center gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => setSelectedChat(null)}
                aria-label="Back to conversations"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#CBD5E1] text-[#0F172A]"
              >
                ←
              </button>
              <Avatar
                src={getChatImage(selectedChat)}
                name={getChatName(selectedChat)}
                className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] flex-shrink-0"
                fallbackClassName="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-xs font-semibold flex-shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#0F172A] truncate">
                  {getChatName(selectedChat)}
                </h2>
                {typingUsers.length > 0 ? (
                  <p className="text-xs text-[#1D4ED8]">
                    {typingUsers.join(", ")} typing...
                  </p>
                ) : (
                  <p className="text-xs text-[#047857]">Active</p>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3">
              {messages.map((message, index) => {
                const mine = isMyMessage(message);
                const senderName =
                  message.senderRole === "ADMIN" || message.senderRole === "HR"
                    ? "HR Admin"
                    : getMessageSender(message)?.name || getChatName(selectedChat);
                return (
                  <div
                    key={message._id || index}
                    className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                  >
                    {!mine && (
                      <span className="mb-1 text-[11px] font-medium text-[#475569]">
                        {senderName}
                      </span>
                    )}
                    <div
                      className={`max-w-[82%] sm:max-w-md px-4 py-2.5 rounded-lg text-sm leading-relaxed ${
                        mine
                          ? "bg-[#1D4ED8] text-white"
                          : "bg-white text-[#1E293B] border border-[#E2E8F0]"
                      }`}
                    >
                      <p>{message.content}</p>
                    </div>
                    {message.timestamp && !isNaN(new Date(message.timestamp)) && (
                      <span className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                        {format(new Date(message.timestamp), "HH:mm")}
                      </span>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="bg-white border-t border-[#E2E8F0] p-3 sm:p-4 flex items-center gap-2.5">
              <label htmlFor="chat-msg-input" className="sr-only">
                Type a message
              </label>
              <input
                id="chat-msg-input"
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
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center max-w-xs">
              <p className="text-base font-semibold text-[#0F172A]">
                Select a conversation
              </p>
              <p className="text-sm text-[#475569] mt-1">
                Choose an existing conversation or start a new message.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-chat-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewChatModal(false);
          }}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-sm max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 id="new-chat-title" className="text-base font-semibold text-[#0F172A]">
                Start Conversation
              </h2>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                aria-label="Close"
                className="w-8 h-8 rounded text-[#475569] hover:bg-white"
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto flex-1 divide-y divide-[#E2E8F0]">
              {employees.map((emp) => (
                <button
                  key={emp._id}
                  type="button"
                  onClick={() => createOneOnOneChat(emp._id)}
                  className="w-full text-left px-5 py-3 hover:bg-[#F8FAFC] flex items-center gap-3 min-h-[48px]"
                >
                  <Avatar
                    src={resolveProfileImageUrl(getProfileImageValue(emp))}
                    name={emp.name}
                    className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]"
                    fallbackClassName="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center text-xs font-semibold"
                  />
                  <span className="text-sm font-medium text-[#0F172A]">{emp.name}</span>
                </button>
              ))}
            </div>
            <div className="p-4 border-t border-[#E2E8F0] flex justify-end">
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="z-btn z-btn-secondary w-full"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Chat Modal */}
      {showGroupChatModal && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="group-chat-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowGroupChatModal(false);
              setGroupName("");
              setSelectedParticipants([]);
            }
          }}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 id="group-chat-title" className="text-base font-semibold text-[#0F172A]">
                Create Group Chat
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowGroupChatModal(false);
                  setGroupName("");
                  setSelectedParticipants([]);
                }}
                aria-label="Close"
                className="w-8 h-8 rounded text-[#475569] hover:bg-white"
              >
                ×
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label htmlFor="gc-name" className="z-label">
                  Group name
                </label>
                <input
                  id="gc-name"
                  type="text"
                  placeholder="e.g., Product Team"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="z-input"
                />
              </div>

              <div>
                <span className="z-label">Select participants (at least 2)</span>
                <div className="max-h-48 overflow-y-auto border border-[#CBD5E1] rounded-lg divide-y divide-[#E2E8F0]">
                  {employees.map((employee) => (
                    <label
                      key={employee._id}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-[#F8FAFC] cursor-pointer text-sm text-[#1E293B]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedParticipants.includes(employee._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedParticipants([
                              ...selectedParticipants,
                              employee._id,
                            ]);
                          } else {
                            setSelectedParticipants(
                              selectedParticipants.filter((id) => id !== employee._id)
                            );
                          }
                        }}
                        className="w-4 h-4 accent-[#1D4ED8]"
                      />
                      <span>{employee.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowGroupChatModal(false);
                    setGroupName("");
                    setSelectedParticipants([]);
                  }}
                  className="z-btn z-btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={createGroupChat}
                  disabled={!groupName.trim() || selectedParticipants.length < 2}
                  className="z-btn z-btn-primary flex-1"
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
