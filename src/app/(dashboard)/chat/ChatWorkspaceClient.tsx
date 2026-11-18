"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Search,
  Plus,
  Send,
  Users,
  User,
  Clock,
  Check,
  CheckCheck,
  Phone,
  Paperclip,
  MoreVertical,
  Smile,
  Shield,
  Briefcase,
  X,
  FileText,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  designation?: string;
  department?: string;
}

interface Participant {
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  joinedAt: string;
  lastReadAt: string;
}

interface RoomItem {
  id: string;
  type: "DIRECT" | "GROUP";
  name?: string | null;
  description?: string | null;
  displayTitle: string;
  displayRole: string;
  lastMessageAt: string;
  hasUnread: boolean;
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
    senderName: string;
    fileUrl?: string | null;
  } | null;
  participants: Participant[];
}

interface MessageItem {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  createdAt: string;
}

interface Props {
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  initialRooms: RoomItem[];
  teamUsers: UserItem[];
}

export default function ChatWorkspaceClient({
  currentUser,
  initialRooms,
  teamUsers,
}: Props) {
  const [rooms, setRooms] = useState<RoomItem[]>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(
    initialRooms.length > 0 ? initialRooms[0].id : null
  );
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "DIRECT" | "GROUP">("ALL");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  // Modals
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);
  const [newGroupModalOpen, setNewGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [creatingChat, setCreatingChat] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeRoom = rooms.find((r) => r.id === activeRoomId);

  // Auto-scroll to bottom of messages
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  // Fetch messages whenever activeRoom changes
  useEffect(() => {
    if (!activeRoomId) {
      setMessages([]);
      return;
    }

    let isMounted = true;
    setLoadingMessages(true);

    fetch(`/api/chat/rooms/${activeRoomId}/messages`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.messages) {
          setMessages(data.messages);
          setTimeout(() => scrollToBottom("auto"), 50);

          // Clear unread indicator locally
          setRooms((prev) =>
            prev.map((r) => (r.id === activeRoomId ? { ...r, hasUnread: false } : r))
          );
        }
      })
      .catch((err) => console.error("Error loading messages:", err))
      .finally(() => {
        if (isMounted) setLoadingMessages(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeRoomId]);

  // Background polling for new messages & updated room list every 3.5s
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        // Refresh room list
        const roomsRes = await fetch("/api/chat/rooms");
        const roomsData = await roomsRes.json();
        if (roomsData.rooms) {
          setRooms(roomsData.rooms);
        }

        // Refresh current room messages if one is selected
        if (activeRoomId) {
          const msgsRes = await fetch(`/api/chat/rooms/${activeRoomId}/messages`);
          const msgsData = await msgsRes.json();
          if (msgsData.messages) {
            setMessages((prev) => {
              if (msgsData.messages.length !== prev.length) {
                setTimeout(() => scrollToBottom("smooth"), 50);
              }
              return msgsData.messages;
            });
          }
        }
      } catch (err) {
        // Silent poll error handling
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [activeRoomId]);

  // Send message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeRoomId || !inputText.trim() || sending) return;

    const content = inputText.trim();
    setInputText("");
    setSending(true);

    // Optimistic message append
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: MessageItem = {
      id: tempId,
      roomId: activeRoomId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => scrollToBottom("smooth"), 50);

    try {
      const res = await fetch(`/api/chat/rooms/${activeRoomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok) throw new Error("Failed to send");
      const data = await res.json();

      // Replace optimistic message
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? data.message : m))
      );

      // Update room last message locally
      setRooms((prev) =>
        prev.map((r) =>
          r.id === activeRoomId
            ? {
                ...r,
                lastMessageAt: data.message.createdAt,
                lastMessage: data.message,
              }
            : r
        )
      );
    } catch (err) {
      console.error("Send error:", err);
      // Remove failed optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      alert("Failed to send message. Please retry.");
    } finally {
      setSending(false);
    }
  };

  // Start direct chat with user
  const handleStartDirectChat = async (targetUserId: string) => {
    setCreatingChat(true);
    try {
      const res = await fetch("/api/chat/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "DIRECT",
          targetUserId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start chat");

      const refreshRooms = await fetch("/api/chat/rooms");
      const roomsData = await refreshRooms.json();
      if (roomsData.rooms) {
        setRooms(roomsData.rooms);
      }

      setActiveRoomId(data.room.id);
      setNewChatModalOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create chat");
    } finally {
      setCreatingChat(false);
    }
  };

  // Create team group
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || creatingChat) return;

    setCreatingChat(true);
    try {
      const res = await fetch("/api/chat/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "GROUP",
          name: groupName.trim(),
          description: groupDesc.trim() || null,
          participantIds: selectedGroupMembers,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create group");

      const refreshRooms = await fetch("/api/chat/rooms");
      const roomsData = await refreshRooms.json();
      if (roomsData.rooms) {
        setRooms(roomsData.rooms);
      }

      setActiveRoomId(data.room.id);
      setGroupName("");
      setGroupDesc("");
      setSelectedGroupMembers([]);
      setNewGroupModalOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create group");
    } finally {
      setCreatingChat(false);
    }
  };

  // Filter rooms
  const filteredRooms = rooms.filter((r) => {
    if (filterType === "DIRECT" && r.type !== "DIRECT") return false;
    if (filterType === "GROUP" && r.type !== "GROUP") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = r.displayTitle.toLowerCase().includes(q);
      const matchLastMsg = r.lastMessage?.content.toLowerCase().includes(q);
      return matchTitle || matchLastMsg;
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-64px)] md:h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Top Bar Banner */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-xs z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Staff & Team Chat
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Live Presence
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Direct peer communication & department team channels
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setNewChatModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-xs cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-blue-600" />
            New Direct Chat
          </button>
          <button
            onClick={() => setNewGroupModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition shadow-sm shadow-blue-500/20 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            Create Team Group
          </button>
        </div>
      </div>

      {/* Main Split Body: Left Conversation List, Right Chat Room View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Conversation Queue & Contacts */}
        <aside className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
          {/* Search & Filter */}
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search chats, staff, messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:bg-white transition"
              />
            </div>

            {/* Type tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setFilterType("ALL")}
                className={`flex-1 py-1 text-[11px] font-semibold rounded-md transition ${
                  filterType === "ALL"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All ({rooms.length})
              </button>
              <button
                onClick={() => setFilterType("DIRECT")}
                className={`flex-1 py-1 text-[11px] font-semibold rounded-md transition ${
                  filterType === "DIRECT"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Direct
              </button>
              <button
                onClick={() => setFilterType("GROUP")}
                className={`flex-1 py-1 text-[11px] font-semibold rounded-md transition ${
                  filterType === "GROUP"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Groups
              </button>
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredRooms.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mb-3">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h4 className="text-xs font-semibold text-slate-800">No conversations yet</h4>
                <p className="text-[11px] text-slate-500 mt-1 mb-3">
                  Start a direct chat with a colleague or create a team group.
                </p>
                <button
                  onClick={() => setNewChatModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Start First Chat
                </button>
              </div>
            ) : (
              filteredRooms.map((room) => {
                const isActive = room.id === activeRoomId;
                const isGroup = room.type === "GROUP";

                return (
                  <div
                    key={room.id}
                    onClick={() => setActiveRoomId(room.id)}
                    className={`p-3.5 flex items-start gap-3 cursor-pointer transition relative hover:bg-slate-50 ${
                      isActive ? "bg-blue-50/70 border-l-4 border-l-blue-600" : ""
                    }`}
                  >
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                          isGroup
                            ? "bg-gradient-to-tr from-indigo-500 to-purple-600 text-white"
                            : "bg-blue-100 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {isGroup ? (
                          <Users className="w-5 h-5" />
                        ) : (
                          room.displayTitle.charAt(0).toUpperCase()
                        )}
                      </div>
                      {!isGroup && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span
                          className={`text-xs font-semibold truncate ${
                            isActive ? "text-blue-900" : "text-slate-900"
                          }`}
                        >
                          {room.displayTitle}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal ml-2 flex-shrink-0">
                          {format(new Date(room.lastMessageAt), "hh:mm a")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-slate-500 truncate pr-2">
                          {room.lastMessage ? (
                            <>
                              <span className="font-medium text-slate-600">
                                {room.lastMessage.senderId === currentUser.id
                                  ? "You: "
                                  : isGroup
                                  ? `${room.lastMessage.senderName.split(" ")[0]}: `
                                  : ""}
                              </span>
                              {room.lastMessage.content}
                            </>
                          ) : (
                            <span className="italic text-slate-400">No messages yet</span>
                          )}
                        </p>
                        {room.hasUnread && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 ring-2 ring-blue-100" />
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-600">
                          {room.displayRole}
                        </span>
                        {isGroup && (
                          <span className="text-[10px] text-slate-400">
                            • {room.participants.length} members
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Side: Active Chat Area */}
        <main className="flex-1 flex flex-col bg-slate-100/60 overflow-hidden">
          {activeRoom ? (
            <>
              {/* Chat Header */}
              <div className="bg-white px-6 py-3 border-b border-slate-200 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                      activeRoom.type === "GROUP"
                        ? "bg-gradient-to-tr from-indigo-500 to-purple-600 text-white"
                        : "bg-blue-100 text-blue-700 border border-blue-200"
                    }`}
                  >
                    {activeRoom.type === "GROUP" ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      activeRoom.displayTitle.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                      {activeRoom.displayTitle}
                      {activeRoom.type === "DIRECT" && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                      )}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {activeRoom.type === "GROUP"
                        ? `${activeRoom.participants.length} participants: ${activeRoom.participants
                            .map((p) => p.name.split(" ")[0])
                            .join(", ")}`
                        : `${activeRoom.displayRole} • Active on EstateCore`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    Internal Agency Channel
                  </span>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
                {loadingMessages ? (
                  <div className="flex items-center justify-center h-48">
                    <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-12">
                    <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">No messages yet</h3>
                    <p className="text-xs text-slate-500 max-w-sm mt-1">
                      Say hello to {activeRoom.displayTitle}! Coordinate updates, property site visits, customer leads, and tasks directly.
                    </p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe = msg.senderId === currentUser.id;
                    const prevMsg = messages[idx - 1];
                    const isSameSender = prevMsg && prevMsg.senderId === msg.senderId;

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                      >
                        {!isSameSender && !isMe && (
                          <div className="flex items-center gap-2 mb-1 px-1">
                            <span className="text-[11px] font-bold text-slate-800">
                              {msg.senderName}
                            </span>
                            <span className="text-[9px] uppercase font-semibold text-slate-400 bg-slate-200/80 px-1.5 py-0.2 rounded-sm">
                              {msg.senderRole}
                            </span>
                          </div>
                        )}

                        <div
                          className={`max-w-[78%] sm:max-w-md rounded-2xl px-4 py-2.5 shadow-xs relative break-words text-xs ${
                            isMe
                              ? "bg-blue-600 text-white rounded-br-xs"
                              : "bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs"
                          }`}
                        >
                          <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                              isMe ? "text-blue-100" : "text-slate-400"
                            }`}
                          >
                            <span>{format(new Date(msg.createdAt), "hh:mm a")}</span>
                            {isMe && <CheckCheck className="w-3 h-3 text-blue-200" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <div className="bg-white border-t border-slate-200 p-3 sm:p-4">
                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2 max-w-5xl mx-auto"
                >
                  <div className="flex-1 flex items-center bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition">
                    <textarea
                      rows={1}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={`Message ${activeRoom.displayTitle}... (Enter to send)`}
                      className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 resize-none outline-hidden py-1 max-h-28"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!inputText.trim() || sending}
                    className="h-10 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition cursor-pointer flex-shrink-0"
                  >
                    <span>Send</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 shadow-sm border border-blue-100">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h2 className="text-base font-bold text-slate-900">EstateCore Staff Chat</h2>
              <p className="text-xs text-slate-500 max-w-sm mt-1.5 mb-6">
                Connect and coordinate directly with agents, telecallers, field executives, and managers in real-time.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setNewChatModalOpen(true)}
                  className="px-4 py-2 bg-blue-600 text-white font-semibold text-xs rounded-lg hover:bg-blue-700 transition shadow-sm"
                >
                  Start Direct Message
                </button>
                <button
                  onClick={() => setNewGroupModalOpen(true)}
                  className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-semibold text-xs rounded-lg hover:bg-slate-50 transition"
                >
                  Create Team Channel
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal: New Direct Chat */}
      {newChatModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">New Direct Message</h3>
              </div>
              <button
                onClick={() => setNewChatModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <p className="text-xs text-slate-500 mb-2">
                Select an active colleague to begin messaging:
              </p>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {teamUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No other active users found.
                </div>
              ) : (
                teamUsers.map((u) => (
                  <div
                    key={u.id}
                    onClick={() => handleStartDirectChat(u.id)}
                    className="p-3 flex items-center justify-between rounded-lg hover:bg-blue-50/70 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900">{u.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {u.designation} • {u.department}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                      Message
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setNewChatModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Group Chat */}
      {newGroupModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Create Team Channel</h3>
              </div>
              <button
                onClick={() => setNewGroupModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-5 space-y-4 border-b border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Group Channel Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sales Team Pune, Telecallers Ops"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Channel Purpose / Description
                  </label>
                  <input
                    type="text"
                    placeholder="Brief description of the channel topics"
                    value={groupDesc}
                    onChange={(e) => setGroupDesc(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="px-5 pt-3 pb-2">
                <label className="block text-xs font-bold text-slate-700">
                  Select Members ({selectedGroupMembers.length} selected)
                </label>
              </div>

              <div className="flex-1 overflow-y-auto px-5 divide-y divide-slate-100">
                {teamUsers.map((u) => {
                  const isChecked = selectedGroupMembers.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 px-2 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedGroupMembers((prev) => [...prev, u.id]);
                            } else {
                              setSelectedGroupMembers((prev) =>
                                prev.filter((id) => id !== u.id)
                              );
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                        />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{u.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {u.designation} • {u.department}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-sm">
                        {u.role}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewGroupModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!groupName.trim() || creatingChat}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {creatingChat ? "Creating..." : "Create Channel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
