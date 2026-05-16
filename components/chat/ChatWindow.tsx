"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, ChevronLeft, FileText, Loader, Paperclip, Send, Users, X } from "lucide-react";
import type { MessageType } from "@/lib/api";

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  type?: MessageType;
  fileUrl?: string | null;
  fileName?: string | null;
  status?: "sending" | "sent" | "delivered" | "seen";
}

interface SendMessagePayload {
  content?: string;
  file?: File;
}

interface ChatWindowProps {
  conversationId?: string;
  conversationName?: string;
  messages: Message[];
  currentUserId: string;
  showFriendButton?: boolean;
  friendActionLabel?: string;
  friendActionDisabled?: boolean;
  onFriendAction?: () => void;
  onSendMessage: (payload: SendMessagePayload) => Promise<void>;
  isLoading?: boolean;
  isTyping?: boolean;
  typingUser?: string;
  onTyping?: () => void;
  onStopTyping?: () => void;
  onBackToList?: () => void;
  showMembersButton?: boolean;
  onOpenMembersPanel?: () => void;
}

export function ChatWindow({
  conversationId,
  conversationName,
  messages,
  currentUserId,
  showFriendButton = false,
  friendActionLabel = "Add friend",
  friendActionDisabled = false,
  onFriendAction,
  onSendMessage,
  isLoading = false,
  isTyping = false,
  typingUser,
  onTyping,
  onStopTyping,
  onBackToList,
  showMembersButton = false,
  onOpenMembersPanel,
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stopTypingTimerRef = useRef<number | null>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (stopTypingTimerRef.current) {
        window.clearTimeout(stopTypingTimerRef.current);
      }

      onStopTyping?.();
    };
  }, [onStopTyping]);

  const handleInputChange = (value: string) => {
    setInput(value);

    if (!conversationId) return;

    if (value.trim()) {
      onTyping?.();

      if (stopTypingTimerRef.current) {
        window.clearTimeout(stopTypingTimerRef.current);
      }

      stopTypingTimerRef.current = window.setTimeout(() => {
        onStopTyping?.();
      }, 900);
    } else {
      onStopTyping?.();
    }
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && !selectedFile) || !conversationId) return;

    setSending(true);
    try {
      await onSendMessage({
        content: input.trim(),
        file: selectedFile || undefined,
      });
      setInput("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onStopTyping?.();
    } finally {
      setSending(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getMessageStatusIcon = (status?: Message["status"]) => {
    switch (status) {
      case "seen":
        return <CheckCheck size={12} className="text-emerald-400" />;
      case "delivered":
        return <CheckCheck size={12} className="text-slate-400" />;
      case "sent":
        return <Check size={12} className="text-blue-200" />;
      case "sending":
        return <Loader size={12} className="animate-spin text-blue-200" />;
      default:
        return null;
    }
  };

  const renderMessageBody = (message: Message) => {
    if (message.type === "IMAGE" && message.fileUrl) {
      return (
        <div className="space-y-2">
          <img
            src={message.fileUrl}
            alt={message.fileName || "Image attachment"}
            className="block max-h-[420px] w-full object-cover"
          />
          {message.content && <p className="break-words text-sm">{message.content}</p>}
        </div>
      );
    }

    if ((message.type === "VIDEO" || message.type === "AUDIO") && message.fileUrl) {
      return (
        <div className="space-y-2">
          {message.type === "VIDEO" ? (
            <video controls className="max-h-64 w-full rounded-md">
              <source src={message.fileUrl} />
            </video>
          ) : (
            <audio controls className="w-full">
              <source src={message.fileUrl} />
            </audio>
          )}
          {message.content && <p className="break-words text-sm">{message.content}</p>}
        </div>
      );
    }

    if (message.type === "FILE" && message.fileUrl) {
      return (
        <div className="space-y-2">
          <a
            href={message.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-white/20 px-2 py-1 text-xs font-medium underline"
          >
            <FileText size={14} />
            {message.fileName || "Open file"}
          </a>
          {message.content && <p className="break-words text-sm">{message.content}</p>}
        </div>
      );
    }

    return <p className="break-words text-sm">{message.content}</p>;
  };

  if (!conversationId) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <div className="mb-4 text-5xl">💬</div>
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            Select a conversation
          </p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Choose a room from the sidebar to start chatting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="border-b border-gray-200 px-3 py-3 dark:border-gray-800 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <button
              onClick={onBackToList}
              className="mb-2 inline-flex items-center gap-1 rounded-md px-1 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            >
              <ChevronLeft size={14} />
              Chats
            </button>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {conversationName || "Conversation"}
            </h3>
            <p className="mt-1 truncate text-xs text-gray-600 dark:text-gray-400">
              Room ID: {conversationId}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {showFriendButton && (
              <button
                type="button"
                onClick={onFriendAction}
                disabled={friendActionDisabled}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  friendActionDisabled
                    ? "bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                {friendActionLabel}
              </button>
            )}
            {showMembersButton && (
              <button
                type="button"
                onClick={onOpenMembersPanel}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 md:hidden"
              >
                <Users size={14} />
                Members
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-6 sm:py-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader className="animate-spin text-gray-400" size={32} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 text-4xl">👋</div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              No messages yet
            </p>
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
              Start the conversation!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isCurrentUser = message.senderId === currentUserId;
              const isImageMessage = message.type === "IMAGE" && Boolean(message.fileUrl);

              return (
                <div
                  key={message.id}
                  className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={isImageMessage
                      ? "max-w-[92%] text-gray-900 sm:max-w-lg md:max-w-xl dark:text-white"
                      : `max-w-[85%] rounded-lg px-3 py-2 sm:max-w-xs sm:px-4 ${
                          isCurrentUser
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-white"
                        }`}
                  >
                    {!isCurrentUser && (
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                        {message.senderName}
                      </p>
                    )}
                    {renderMessageBody(message)}
                    <div className={`mt-1 flex items-center gap-1 text-xs ${
                      isImageMessage
                        ? "text-gray-500 dark:text-gray-400"
                        : isCurrentUser
                          ? "text-blue-100"
                          : "text-gray-500 dark:text-gray-500"
                    }`}>
                      <span>
                        {new Date(message.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {isCurrentUser && getMessageStatusIcon(message.status)}
                    </div>
                  </div>
                </div>
              );
            })}
            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-gray-100 px-4 py-2 dark:bg-gray-800">
                  <p className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <span className="font-semibold">{typingUser}</span> is typing
                    <span className="flex gap-1">
                      <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400"></span>
                      <span
                        className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400"
                        style={{ animationDelay: "0.1s" }}
                      ></span>
                      <span
                        className="inline-block h-2 w-2 animate-bounce rounded-full bg-gray-400"
                        style={{ animationDelay: "0.2s" }}
                      ></span>
                    </span>
                  </p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 px-3 py-3 dark:border-gray-800 sm:px-6 sm:py-4">
        {selectedFile && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
            <p className="truncate text-xs text-gray-700 dark:text-gray-300">
              Attached: {selectedFile.name}
            </p>
            <button
              onClick={clearSelectedFile}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              aria-label="Remove selected file"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex gap-2 sm:gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
            className="hidden"
            onChange={handleFileSelect}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
            className="flex items-center justify-center rounded-lg border border-gray-300 bg-white px-2.5 py-2.5 text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 sm:px-3"
            aria-label="Attach file"
          >
            <Paperclip size={18} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onBlur={() => onStopTyping?.()}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Type a message..."
            disabled={sending}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:disabled:bg-gray-700 sm:px-4"
          />
          <button
            onClick={handleSendMessage}
            disabled={sending || (!input.trim() && !selectedFile)}
            className="flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2.5 text-white transition-colors hover:bg-blue-700 disabled:bg-gray-400 sm:px-4"
          >
            {sending ? (
              <Loader size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
