"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { ChatSidebar } from "./ChatSidebar";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { GroupManagementPanel } from "@/components/chat/GroupManagementPanel";
import {
  chatAPI,
  type ChatMessageResponse,
  type ConversationMember,
  type ConversationSummary,
  type FriendRequest,
  type FriendSummary,
  type MessageType,
  type SearchUserResult,
} from "@/lib/api";
import {
  emitMessageDelivered,
  emitMessageSeen,
  emitStopTyping,
  emitTyping,
  joinConversation,
} from "@/lib/socket";

interface Conversation {
  id: string;
  type: "DIRECT" | "GROUP";
  name: string;
  lastMessage?: string;
  unreadCount?: number;
  participants?: Array<{
    id: string;
    userId: string;
    conversationId: string;
    role: string;
  }>;
}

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

interface TypingUser {
  userName: string;
  conversationId: string;
}

function mapConversation(summary: ConversationSummary): Conversation {
  return {
    id: summary.id,
    type: summary.type,
    name: summary.name || `Room: ${summary.id.slice(0, 8)}...`,
    lastMessage: summary.lastMessage?.content ?? undefined,
    unreadCount: summary.unreadCount,
    participants: summary.participants,
  };
}

function mapMessage(message: ChatMessageResponse): Message {
  return {
    id: message.id,
    senderId: message.senderId,
    senderName: message.senderName,
    content: message.content,
    timestamp: new Date(message.timestamp),
    type: message.type,
    fileUrl: message.fileUrl,
    fileName: message.fileName,
    status: message.status === "sent" || message.status === "delivered" || message.status === "seen"
      ? message.status
      : undefined,
  };
}

function inferMessageType(file: File): MessageType {
  const mimeType = file.type.toLowerCase();

  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("video/")) return "VIDEO";
  if (mimeType.startsWith("audio/")) return "AUDIO";

  return "FILE";
}

function isNewerStatus(current?: Message["status"], next?: Message["status"]) {
  const rank: Record<NonNullable<Message["status"]>, number> = {
    sending: 0,
    sent: 1,
    delivered: 2,
    seen: 3,
  };

  if (!current) return true;
  if (!next) return false;

  return rank[next] >= rank[current];
}

export function ChatContainer() {
  const { user } = useAuth();
  const { socket } = useSocket(user?.id);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<Map<string, Message[]>>(new Map());
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser>>(new Map());
  const [conversationMembers, setConversationMembers] = useState<Map<string, ConversationMember[]>>(new Map());
  const [groupActionLoading, setGroupActionLoading] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isGroupPanelOpen, setIsGroupPanelOpen] = useState(false);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [friendActionLoading, setFriendActionLoading] = useState(false);

  const loadFriendData = useCallback(async () => {
    if (!user?.id) {
      setFriends([]);
      setIncomingRequests([]);
      setOutgoingRequests([]);
      return;
    }

    const [friendsResponse, requestsResponse] = await Promise.all([
      chatAPI.getFriends(),
      chatAPI.getFriendRequests(),
    ]);

    if (friendsResponse.data?.friends) {
      setFriends(friendsResponse.data.friends);
    }

    if (requestsResponse.data) {
      setIncomingRequests(requestsResponse.data.incoming);
      setOutgoingRequests(requestsResponse.data.outgoing);
    }
  }, [user?.id]);

  const loadConversations = useCallback(async () => {
    if (!user?.id) {
      setConversations([]);
      setActiveConversationId(undefined);
      setMessages(new Map());
      return;
    }

    setLoadingConversations(true);
    try {
      const response = await chatAPI.getConversations();

      if (response.data) {
        const mappedConversations = response.data.map(mapConversation);

        setConversations(mappedConversations);

        setActiveConversationId((current) => {
          if (current && mappedConversations.some((conversation) => conversation.id === current)) {
            return current;
          }

          return mappedConversations[0]?.id;
        });
      }
    } finally {
      setLoadingConversations(false);
    }
  }, [user?.id]);

  const loadMessages = useCallback(
    async (conversationId: string) => {
      setLoadingMessages(true);
      try {
        const response = await chatAPI.getMessages(conversationId);
        const fetchedMessages = response.data;

        if (!fetchedMessages) {
          return;
        }

        setMessages((prev) => new Map(prev).set(conversationId, fetchedMessages.map(mapMessage).reverse()));
      } finally {
        setLoadingMessages(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    void loadFriendData();
  }, [loadFriendData]);

  useEffect(() => {
    if (!socket || !activeConversationId) return;

    joinConversation(activeConversationId);
    void loadMessages(activeConversationId);

    if (user?.id) {
      emitMessageSeen(activeConversationId, user.id);
    }

    // Clear stale typing state when switching conversations.
    setTypingUsers(new Map());
  }, [socket, activeConversationId, loadMessages, user?.id]);

  const loadActiveConversationMembers = useCallback(async () => {
    if (!activeConversationId) return;

    const response = await chatAPI.getConversationMembers(activeConversationId);
    if (response.data?.members) {
      setConversationMembers((prev) => new Map(prev).set(activeConversationId, response.data!.members));
    }
  }, [activeConversationId]);

  useEffect(() => {
    const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId);

    if (!activeConversation || activeConversation.type !== "GROUP") {
      return;
    }

    void loadActiveConversationMembers();
  }, [activeConversationId, conversations, loadActiveConversationMembers]);

  /**
   * STEP 3: Handle adding a new room
   *
   * Flow:
   * 1. User enters room ID in sidebar
   * 2. Frontend joins the socket room
   * 3. Backend accepts the join and stores which room the socket is in
   * 4. We add the conversation to our local state if needed
   */
  const handleAddRoom = useCallback(
    (roomId: string) => {
      if (!socket) return false;

      const conversationExists = conversations.some((conversation) => conversation.id === roomId);

      if (!conversationExists) {
        return false;
      }

      setActiveConversationId(roomId);
      return true;
    },
    [socket, conversations]
  );

  const handleStartConversation = useCallback(
    async (userId: string, username: string) => {
      if (!user?.id) return null;

      const response = await chatAPI.createConversation({
        type: "DIRECT",
        name: username,
        userIds: [userId],
      });

      if (!response.data?.id) {
        return null;
      }

      await loadConversations();
      setActiveConversationId(response.data.id);

      return response.data.id;
    },
    [user?.id, loadConversations]
  );

  const handleCreateGroupConversation = useCallback(
    async (groupName: string, members: SearchUserResult[]) => {
      if (!user?.id || !members.length) return null;

      const response = await chatAPI.createConversation({
        type: "GROUP",
        name: groupName.trim() || undefined,
        userIds: members.map((member) => member.id),
      });

      if (!response.data?.id) {
        return null;
      }

      await loadConversations();
      setActiveConversationId(response.data.id);

      return response.data.id;
    },
    [user?.id, loadConversations]
  );

  const handleAddMembersToActiveGroup = useCallback(
    async (members: SearchUserResult[]) => {
      if (!activeConversationId || !members.length) {
        return false;
      }

      setGroupActionLoading(true);
      try {
        const response = await chatAPI.addConversationMembers(
          activeConversationId,
          members.map((member) => member.id)
        );

        if (response.error) {
          return false;
        }

        await Promise.all([loadConversations(), loadActiveConversationMembers()]);
        return true;
      } finally {
        setGroupActionLoading(false);
      }
    },
    [activeConversationId, loadConversations, loadActiveConversationMembers]
  );

  const handleRemoveMemberFromActiveGroup = useCallback(
    async (memberUserId: string) => {
      if (!activeConversationId) {
        return false;
      }

      setGroupActionLoading(true);
      try {
        const response = await chatAPI.removeConversationMember(activeConversationId, memberUserId);
        if (response.error) {
          return false;
        }

        await Promise.all([loadConversations(), loadActiveConversationMembers()]);
        return true;
      } finally {
        setGroupActionLoading(false);
      }
    },
    [activeConversationId, loadConversations, loadActiveConversationMembers]
  );

  const handleUpdateMemberRole = useCallback(
    async (memberUserId: string, role: "ADMIN" | "MEMBER") => {
      if (!activeConversationId) {
        return false;
      }

      setGroupActionLoading(true);
      try {
        const response = await chatAPI.updateConversationMemberRole(activeConversationId, memberUserId, role);
        if (response.error) {
          return false;
        }

        await loadActiveConversationMembers();
        return true;
      } finally {
        setGroupActionLoading(false);
      }
    },
    [activeConversationId, loadActiveConversationMembers]
  );

  /**
   * STEP 4: Handle sending messages
   *
   * Flow:
   * 1. User types message and hits Send
   * 2. Message is added to local state immediately (optimistic update)
   * 3. Socket emits "send_message" event to backend
   * 4. Backend persists the message and broadcasts it to the room
   * 5. Delivery and seen receipts update the sender's message status
   */
  const handleSendMessage = useCallback(
    async (payload: SendMessagePayload) => {
      if (!socket || !user || !activeConversationId) return;

      const content = payload.content?.trim() || "";
      const file = payload.file;

      if (!content && !file) return;

      let uploadedFileUrl: string | undefined;
      let messageType: MessageType = "TEXT";

      if (file) {
        messageType = inferMessageType(file);

        const uploadResponse = await chatAPI.uploadFile(file);
        if (uploadResponse.error || !uploadResponse.data?.url) {
          console.error("File upload failed:", uploadResponse.error);
          return;
        }

        uploadedFileUrl = uploadResponse.data.url;
      }

      const tempMessage: Message = {
        id: `temp-${Date.now()}`,
        senderId: user.id,
        senderName: user.username,
        content,
        timestamp: new Date(),
        type: messageType,
        fileUrl: uploadedFileUrl,
        fileName: file?.name,
        status: "sending",
      };

      setMessages((prev) => {
        const convMessages = prev.get(activeConversationId) || [];
        return new Map(prev).set(activeConversationId, [...convMessages, tempMessage]);
      });

      socket.emit("send_message", {
        conversationId: activeConversationId,
        content,
        type: messageType,
        fileUrl: uploadedFileUrl,
        senderId: user.id,
        senderName: user.username,
      });
    },
    [socket, user, activeConversationId]
  );

  /**
   * STEP 5: Handle real-time socket events
   *
   * These listeners handle incoming messages, typing indicators,
   * and message status updates.
   */
  useEffect(() => {
    if (!socket) return;

    socket.on("message_received", (data: any) => {
      const { conversationId, message } = data;

      setMessages((prev) => {
        const convMessages = prev.get(conversationId) || [];
        const nextMessage: Message = {
          id: message.id,
          senderId: message.senderId,
          senderName: message.senderName,
          content: message.content,
          timestamp: new Date(message.timestamp),
          type: message.type,
          fileUrl: message.fileUrl,
          fileName: message.fileName,
          status: message.senderId === user?.id ? "sent" : "delivered",
        };

        const matchingOptimisticIndex = convMessages.findIndex(
          (existingMessage) =>
            existingMessage.id.startsWith("temp-") &&
            existingMessage.senderId === nextMessage.senderId &&
            existingMessage.content === nextMessage.content &&
            existingMessage.type === nextMessage.type &&
            Math.abs(existingMessage.timestamp.getTime() - nextMessage.timestamp.getTime()) < 3000
        );

        if (matchingOptimisticIndex !== -1) {
          const nextMessages = [...convMessages];
          nextMessages[matchingOptimisticIndex] = nextMessage;
          return new Map(prev).set(conversationId, nextMessages);
        }

        const alreadyExists = convMessages.some((existingMessage) => existingMessage.id === nextMessage.id);

        if (alreadyExists) {
          return prev;
        }

        return new Map(prev).set(conversationId, [...convMessages, nextMessage]);
      });

      if (message.senderId !== user?.id && user?.id) {
        emitMessageDelivered(message.id, user.id);

        if (conversationId === activeConversationId) {
          emitMessageSeen(conversationId, user.id);
        }
      }

      // Update conversations list so sidebar reflects latest message and unread counts
      if (conversationId) {
        const existsInList = conversations.some((c) => c.id === conversationId);

        if (existsInList) {
          setConversations((prev) => {
            // update the matching conversation and move it to the top
            const updated = prev.map((c) => {
              if (c.id !== conversationId) return c;

              const isActive = conversationId === activeConversationId;
              const increment = message.senderId === user?.id ? 0 : 1;
              const newUnread = isActive ? 0 : ((c.unreadCount ?? 0) + increment);

              return {
                ...c,
                lastMessage: message.content,
                unreadCount: newUnread,
              };
            });

            const updatedConv = updated.find((c) => c.id === conversationId)!;
            const others = updated.filter((c) => c.id !== conversationId);
            return [updatedConv, ...others];
          });
        } else {
          // conversation not in list (new or discoverable), refresh conversations
          void loadConversations();
        }
      }
    });
    //comes from BACKEND
    socket.on("message_status_updated", (data: any) => {
      const { messageId } = data;

      setMessages((prev) => {
        let changed = false;
        const next = new Map<string, Message[]>();

        for (const [conversationId, convMessages] of prev.entries()) {
          const nextMessages = convMessages.map((message) => {
            if (message.id !== messageId || message.senderId !== user?.id) {
              return message;
            }

            changed = true;
            return {
              ...message,
              status: isNewerStatus(message.status, "delivered") ? "delivered" : message.status,
            };
          });

          next.set(conversationId, nextMessages);
        }

        return changed ? next : prev;
      });
    });

    socket.on("conversation_seen", (data: any) => {
      const { conversationId, seenBy } = data;

      if (!user?.id || seenBy === user.id) {
        return;
      }

      setMessages((prev) => {
        const convMessages = prev.get(conversationId);

        if (!convMessages) {
          return prev;
        }

        let changed = false;
        const nextMessages = convMessages.map((message) => {
          if (message.senderId !== user.id || message.status === "seen") {
            return message;
          }

          changed = true;
          return {
            ...message,
            status: "seen" as const,
          };
        });

        if (!changed) {
          return prev;
        }

        return new Map(prev).set(conversationId, nextMessages);
      });
    });

    socket.on("message_error", (data: any) => {
      console.error("Message error:", data?.error);
    });

    socket.on("user_typing", (data: any) => {
      const { conversationId, userId, userName } = data;
      if (userId !== user?.id) {
        setTypingUsers((prev) =>
          new Map(prev).set(userId, {
            userName,
            conversationId,
          })
        );
      }
    });

    socket.on("user_stop_typing", (data: any) => {
      const { userId, conversationId } = data;
      setTypingUsers((prev) => {
        const next = new Map(prev);

        const typingUser = next.get(userId);
        if (!typingUser || typingUser.conversationId === conversationId) {
          next.delete(userId);
        }

        return next;
      });
    });

    socket.on("user_online", (data: any) => {
      const { userId } = data;
      console.log(`User ${userId} is online`);
    });

    socket.on("user_offline", (data: any) => {
      const { userId } = data;
      console.log(`User ${userId} went offline`);
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(userId);
        return next;
      });
    });

    return () => {
      socket.off("message_received");
      socket.off("message_status_updated");
      socket.off("conversation_seen");
      socket.off("message_error");
      socket.off("user_typing");
      socket.off("user_stop_typing");
      socket.off("user_online");
      socket.off("user_offline");
    };
  }, [socket, activeConversationId, user?.id]);

  /**
   * STEP 6: Handle typing indicators
   *
   * The chat window notifies us when the user starts or stops typing.
   */
  const handleTyping = useCallback(() => {
    if (!socket || !activeConversationId || !user?.id) return;

    emitTyping(activeConversationId, user.id, user.username);
  }, [socket, activeConversationId, user]);

  const handleStopTyping = useCallback(() => {
    if (!socket || !activeConversationId || !user?.id) return;

    emitStopTyping(activeConversationId, user.id);
  }, [socket, activeConversationId, user?.id]);

  const currentMessages = activeConversationId ? messages.get(activeConversationId) || [] : [];
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId);
  const activeMembers = activeConversationId ? conversationMembers.get(activeConversationId) || [] : [];
  const isCurrentUserAdmin = Boolean(
    user?.id && activeMembers.some((member) => member.userId === user.id && member.role === "ADMIN")
  );

  const activeTypingUsers = activeConversationId
    ? Array.from(typingUsers.values()).filter(
        (typingUser) => typingUser.conversationId === activeConversationId
      )
    : [];

  const typingUserName = activeTypingUsers[0]?.userName;
  const isGroupConversation = activeConversation?.type === "GROUP";
  const otherParticipantId =
    activeConversation?.type === "DIRECT"
      ? activeConversation.participants?.find((participant) => participant.userId !== user?.id)?.userId
      : undefined;
  const isAlreadyFriend = Boolean(otherParticipantId && friends.some((friend) => friend.id === otherParticipantId));
  const outgoingRequest = outgoingRequests.find((request) => request.receiverId === otherParticipantId);
  const incomingRequest = incomingRequests.find((request) => request.senderId === otherParticipantId);
  const friendActionLabel = isAlreadyFriend
    ? "Friends"
    : incomingRequest
      ? "Accept request"
      : outgoingRequest
        ? "Request sent"
        : "Add friend";
  const canTriggerFriendAction = Boolean(otherParticipantId) && !isAlreadyFriend && !outgoingRequest;

  const handleFriendAction = useCallback(async () => {
    if (!otherParticipantId) return;

    setFriendActionLoading(true);
    try {
      if (incomingRequest) {
        const response = await chatAPI.acceptFriendRequest(incomingRequest.id);
        if (!response.error) {
          await loadFriendData();
        }
        return;
      }

      const response = await chatAPI.sendFriendRequest(otherParticipantId);
      if (!response.error) {
        await loadFriendData();
      }
    } finally {
      setFriendActionLoading(false);
    }
  }, [incomingRequest, loadFriendData, otherParticipantId]);

  useEffect(() => {
    if (!isGroupConversation) {
      setIsGroupPanelOpen(false);
    }
  }, [isGroupConversation, activeConversationId]);

  return (
    <div className="relative flex h-full min-h-0 flex-row overflow-hidden">
      {/* Sidebar (left) */}
      <div
        className={`${activeConversationId ? "hidden md:block" : "block"} h-full min-h-0 w-full overflow-hidden border-r border-gray-200 dark:border-gray-800 md:w-full md:max-w-sm md:rounded-l-lg`}
      >
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          activeConversationType={activeConversation?.type}
          isCurrentUserAdmin={isCurrentUserAdmin}
          groupActionLoading={groupActionLoading}
          onSelectConversation={setActiveConversationId}
          onAddRoom={handleAddRoom}
          onStartConversation={handleStartConversation}
          onCreateGroupConversation={handleCreateGroupConversation}
          onAddMembersToActiveGroup={handleAddMembersToActiveGroup}
          onRefreshConversations={loadConversations}
          currentUserId={user?.id}
          isLoading={loadingConversations}
        />
      </div>

      {/* Chat window (center) */}
      <div className={`${activeConversationId ? "block" : "hidden md:block"} h-full min-h-0 w-full flex-1 overflow-hidden`}>
        <ChatWindow
          conversationId={activeConversationId}
          conversationName={conversations.find((conversation) => conversation.id === activeConversationId)?.name}
          messages={currentMessages}
          currentUserId={user?.id || ""}
          showFriendButton={Boolean(otherParticipantId)}
          friendActionLabel={friendActionLabel}
          friendActionDisabled={!canTriggerFriendAction || friendActionLoading}
          onFriendAction={handleFriendAction}
          showMembersButton={isGroupConversation}
          onOpenMembersPanel={() => setIsGroupPanelOpen(true)}
          onSendMessage={handleSendMessage}
          isLoading={loadingMessages}
          isTyping={activeTypingUsers.length > 0}
          typingUser={typingUserName}
          onTyping={handleTyping}
          onStopTyping={handleStopTyping}
          onBackToList={() => setActiveConversationId(undefined)}
        />
      </div>

      {/* Group management panel (right) */}
      {isGroupConversation && (
        <GroupManagementPanel
          members={activeMembers}
          isCurrentUserAdmin={isCurrentUserAdmin}
          currentUserId={user?.id || ""}
          loading={groupActionLoading}
          isOpen={isGroupPanelOpen}
          onClose={() => setIsGroupPanelOpen(false)}
          onAddMembers={handleAddMembersToActiveGroup}
          onRemoveMember={handleRemoveMemberFromActiveGroup}
          onUpdateMemberRole={handleUpdateMemberRole}
        />
      )}
    </div>
  );
}