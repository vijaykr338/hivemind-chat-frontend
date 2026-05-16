"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronRight,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  RefreshCw,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  chatAPI,
  type ConversationSearchResult,
  type FriendRequest,
  type FriendSummary,
  type SearchUserResult,
} from "@/lib/api";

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

interface ChatSidebarProps {
  conversations: Conversation[];
  activeConversationId?: string;
  activeConversationType?: "DIRECT" | "GROUP";
  isCurrentUserAdmin: boolean;
  groupActionLoading?: boolean;
  onSelectConversation: (id: string) => void;
  onAddRoom: (roomId: string) => boolean;
  onStartConversation: (userId: string, username: string) => Promise<string | null>;
  onCreateGroupConversation: (groupName: string, members: SearchUserResult[]) => Promise<string | null>;
  onAddMembersToActiveGroup: (members: SearchUserResult[]) => Promise<boolean>;
  onRefreshConversations: () => Promise<void>;
  currentUserId?: string;
  isLoading?: boolean;
}

export function ChatSidebar({
  conversations,
  activeConversationId,
  activeConversationType,
  isCurrentUserAdmin,
  groupActionLoading = false,
  onSelectConversation,
  onAddRoom,
  onStartConversation,
  onCreateGroupConversation,
  onAddMembersToActiveGroup,
  onRefreshConversations,
  currentUserId,
  isLoading = false,
}: ChatSidebarProps) {
  const [activePanel, setActivePanel] = useState<"join" | "create" | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"chats" | "friends" | "requests">("chats");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [roomInput, setRoomInput] = useState("");
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<"people" | "groups">("people");
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [groupSearchResults, setGroupSearchResults] = useState<ConversationSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [startingUserId, setStartingUserId] = useState<string | null>(null);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<SearchUserResult[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  const outgoingRequestUserIds = new Set(outgoingRequests.map((request) => request.receiverId));
  const incomingRequestBySender = new Map(incomingRequests.map((request) => [request.senderId, request]));
  const friendRequestCount = incomingRequests.length + outgoingRequests.length;
  const isGroupSearch = searchScope === "groups";

  const loadFriendRequests = useCallback(async () => {
    if (!currentUserId) {
      setIncomingRequests([]);
      setOutgoingRequests([]);
      return;
    }

    setRequestsLoading(true);
    setRequestError("");
    try {
      const response = await chatAPI.getFriendRequests();
      if (response.error) {
        setRequestError(response.error);
        return;
      }

      if (response.data) {
        setIncomingRequests(response.data.incoming);
        setOutgoingRequests(response.data.outgoing);
      }
    } finally {
      setRequestsLoading(false);
    }
  }, [currentUserId]);

  const loadFriends = useCallback(async () => {
    if (!currentUserId) {
      setFriends([]);
      return;
    }

    setFriendsLoading(true);
    try {
      const response = await chatAPI.getFriends();
      if (response.data?.friends) {
        setFriends(response.data.friends);
      }
    } finally {
      setFriendsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setGroupSearchResults([]);
      setSearchLoading(false);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        if (searchScope === "groups") {
          const response = await chatAPI.searchConversations(searchQuery.trim(), "GROUP");
          const groups = response.data ?? [];
          setGroupSearchResults(groups);
          setSearchResults([]);
        } else {
          const response = await chatAPI.searchUsers(searchQuery.trim());
          const users = response.data ?? [];
          setSearchResults(users.filter((user) => user.id !== currentUserId));
          setGroupSearchResults([]);
        }
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery, searchScope, currentUserId]);

  useEffect(() => {
    void loadFriendRequests();
  }, [currentUserId, loadFriendRequests]);

  useEffect(() => {
    void loadFriends();
  }, [currentUserId, loadFriends]);

  const handleAddRoom = () => {
    if (!roomInput.trim()) {
      setError("Room ID cannot be empty");
      return;
    }

    const joined = onAddRoom(roomInput.trim());
    if (!joined) {
      setError("That room is not in your conversation list");
      return;
    }

    setRoomInput("");
    setActivePanel(null);
    setError("");
  };

  const handleStartConversation = async (user: SearchUserResult) => {
    setStartingUserId(user.id);
    try {
      const conversationId = await onStartConversation(user.id, user.username);
      if (!conversationId) {
        setError("Unable to start conversation");
        return;
      }

      setSearchQuery("");
      setSearchResults([]);
      setError("");
    } finally {
      setStartingUserId(null);
    }
  };

  const handleSendFriendRequest = async (user: SearchUserResult) => {
    setRequestError("");
    const response = await chatAPI.sendFriendRequest(user.id);
    if (response.error) {
      setRequestError(response.error);
      return;
    }

    if (response.data?.request) {
      setOutgoingRequests((prev) => {
        if (prev.some((request) => request.id === response.data!.request.id)) {
          return prev;
        }

        return [response.data!.request, ...prev];
      });
    }
  };

  const handleAcceptRequest = async (request: FriendRequest) => {
    setRequestError("");
    const response = await chatAPI.acceptFriendRequest(request.id);
    if (response.error) {
      setRequestError(response.error);
      return;
    }

    setIncomingRequests((prev) => prev.filter((item) => item.id !== request.id));
    await onStartConversation(request.senderId, request.sender.username);
  };

  const handleRejectRequest = async (request: FriendRequest) => {
    setRequestError("");
    const response = await chatAPI.rejectFriendRequest(request.id);
    if (response.error) {
      setRequestError(response.error);
      return;
    }

    setIncomingRequests((prev) => prev.filter((item) => item.id !== request.id));
  };

  const toggleGroupMemberSelection = (user: SearchUserResult) => {
    setSelectedGroupMembers((prev) => {
      const exists = prev.some((member) => member.id === user.id);
      if (exists) {
        return prev.filter((member) => member.id !== user.id);
      }
      return [...prev, user];
    });
  };

  const handleCreateGroup = async () => {
    if (!selectedGroupMembers.length) {
      setError("Please select at least one member before creating a group");
      return;
    }

    const conversationId = await onCreateGroupConversation(groupName, selectedGroupMembers);
    if (!conversationId) {
      setError("Unable to create group conversation");
      return;
    }

    setGroupName("");
    setSelectedGroupMembers([]);
    setActivePanel(null);
    setSearchQuery("");
    setSearchResults([]);
    setError("");
  };

  const handleRefreshConversations = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshConversations();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAddMembersToGroup = async () => {
    if (!selectedGroupMembers.length) {
      setError("Select at least one user to add");
      return;
    }

    const success = await onAddMembersToActiveGroup(selectedGroupMembers);
    if (!success) {
      setError("Unable to add members to group");
      return;
    }

    setSelectedGroupMembers([]);
    setSearchQuery("");
    setSearchResults([]);
    setError("");
  };

  const isConversationMember = (conversation: ConversationSearchResult) =>
    Boolean(currentUserId && conversation.participants?.some((participant) => participant.userId === currentUserId));

  return (
    <div className="flex h-full w-full flex-col overflow-hidden border-r border-slate-200 bg-[#f4f6f8] dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 bg-white/90 px-3 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
              Inbox
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white">
              Messages
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeConversationId
                ? `${activeConversationType === "GROUP" ? "Group" : "Direct"} chat open`
                : "Select a conversation to begin"}
            </p>
          </div>
          <button
            onClick={() => void handleRefreshConversations()}
            disabled={isRefreshing || isLoading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-900 disabled:translate-y-0 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Refresh conversations"
            aria-label="Refresh conversations"
          >
            <RefreshCw size={17} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => setActivePanel(activePanel === "join" ? null : "join")}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium shadow-sm transition ${
              activePanel === "join"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "border border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Users size={16} />
            Join group
          </button>
          <button
            onClick={() => setActivePanel(activePanel === "create" ? null : "create")}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium shadow-sm transition ${
              activePanel === "create"
                ? "bg-blue-600 text-white"
                : "border border-blue-200 bg-blue-50 text-blue-700 hover:-translate-y-0.5 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950"
            }`}
          >
            <Plus size={16} />
            New group
          </button>
        </div>
      </div>

      {activePanel === "join" && (
        <div className="border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Enter a group ID to jump directly into a room.</p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="Group ID"
              value={roomInput}
              onChange={(e) => {
                setRoomInput(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAddRoom();
                }
              }}
              className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
            />
            <button
              onClick={handleAddRoom}
              className="rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              Join
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
      )}

      {activePanel === "create" && (
        <div className="border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Create a group with people you select from search.</p>
          <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                Group name
              </label>
              <input
                type="text"
                placeholder="Optional name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-green-400 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <button
              onClick={() => void handleCreateGroup()}
              disabled={selectedGroupMembers.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus size={16} />
              Create group ({selectedGroupMembers.length})
            </button>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>
        </div>
      )}

      <div className="border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-4">
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchScope === "groups" ? "Search group name" : "Search people"}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
          />
        </div>
        <div className="mt-3 inline-flex w-full rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSearchScope("people")}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              searchScope === "people"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            People
          </button>
          <button
            type="button"
            onClick={() => setSearchScope("groups")}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              searchScope === "groups"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Groups by name
          </button>
        </div>

        {searchLoading ? (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="animate-spin" size={14} />
            Searching...
          </div>
        ) : isGroupSearch ? (
          groupSearchResults.length > 0 ? (
            <div className="mt-3 space-y-2">
              {groupSearchResults.map((conversation) => {
                const isMember = isConversationMember(conversation);

                return (
                  <div
                    key={conversation.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                        {conversation.name}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                          Group conversation
                        </span>
                        <span className="truncate">
                          {isMember ? "In your chats" : "Discoverable"}
                        </span>
                      </div>
                    </div>
                    {isMember ? (
                      <button
                        onClick={() => onAddRoom(conversation.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                      >
                        Open
                        <ChevronRight size={14} />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Not joined
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : searchQuery.trim() ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">No group conversations found</p>
          ) : null
        ) : searchResults.length > 0 ? (
          <div className="mt-3 space-y-2">
            {searchResults.map((user) => {
              const hasOutgoingRequest = outgoingRequestUserIds.has(user.id);
              const hasIncomingRequest = incomingRequestBySender.has(user.id);
              const isSelected = selectedGroupMembers.some((member) => member.id === user.id);

              return (
                <div
                  key={user.id}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                        {user.username}
                      </p>
                      {user.email && (
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {user.email}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => void handleStartConversation(user)}
                        disabled={startingUserId === user.id || groupActionLoading}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                      >
                        Chat
                        <MessageCircle size={14} />
                      </button>
                      <button
                        onClick={() => void handleSendFriendRequest(user)}
                        disabled={hasOutgoingRequest || hasIncomingRequest}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium transition ${
                          hasOutgoingRequest
                            ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                            : hasIncomingRequest
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
                              : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        {hasOutgoingRequest ? "Pending" : hasIncomingRequest ? "Incoming" : "Request"}
                      </button>
                      <button
                        onClick={() => toggleGroupMemberSelection(user)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium transition ${
                          isSelected
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        {isSelected ? <Check size={14} /> : <User size={14} />}
                        {isSelected ? "Selected" : "Select"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : searchQuery.trim() ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {isGroupSearch ? "No group conversations found" : "No users found"}
          </p>
        ) : null}

        {activeConversationType === "GROUP" && isCurrentUserAdmin && (
          <div className="mt-3">
            <button
              onClick={() => void handleAddMembersToGroup()}
              disabled={!selectedGroupMembers.length || groupActionLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UserCheck size={16} />
              Add selected to group ({selectedGroupMembers.length})
            </button>
          </div>
        )}
      </div>

      <div className="border-b border-slate-200 bg-white px-2 py-2 dark:border-slate-800 dark:bg-slate-950 sm:px-3">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
          <button
            onClick={() => setSidebarTab("chats")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              sidebarTab === "chats"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Chats
          </button>
          <button
            onClick={() => setSidebarTab("friends")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              sidebarTab === "friends"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Friends
          </button>
          <button
            onClick={() => setSidebarTab("requests")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              sidebarTab === "requests"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Requests{friendRequestCount > 0 ? ` (${friendRequestCount})` : ""}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 sm:p-4">
        {sidebarTab === "friends" ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  Friends
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {friends.length} connected contacts
                </p>
              </div>
              <button
                onClick={() => void loadFriends()}
                disabled={friendsLoading}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Refresh friends"
              >
                <RefreshCw size={14} className={friendsLoading ? "animate-spin" : ""} />
              </button>
            </div>

            {friendsLoading ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="animate-spin" size={14} />
                Loading friends...
              </div>
            ) : friends.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">No friends yet.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                        {friend.username}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {friend.email}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        void handleStartConversation({
                          id: friend.id,
                          username: friend.username,
                          email: friend.email,
                        })
                      }
                      disabled={groupActionLoading}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      Chat
                      <MessageCircle size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : sidebarTab === "requests" ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  Friend requests
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Incoming and outgoing requests
                </p>
              </div>
              <button
                onClick={() => void loadFriendRequests()}
                disabled={requestsLoading}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Refresh friend requests"
              >
                <RefreshCw size={14} className={requestsLoading ? "animate-spin" : ""} />
              </button>
            </div>

            {requestError && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{requestError}</p>}

            {requestsLoading ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="animate-spin" size={14} />
                Loading requests...
              </div>
            ) : incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">No pending requests.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {incomingRequests.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-300">
                      Incoming ({incomingRequests.length})
                    </p>
                    <div className="space-y-2">
                      {incomingRequests.map((request) => (
                        <div
                          key={request.id}
                          className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3 py-3 dark:border-emerald-900/40 dark:bg-emerald-950/30"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                                {request.sender.username}
                              </p>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                wants to connect
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => void handleAcceptRequest(request)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                                title="Accept request"
                                aria-label="Accept request"
                              >
                                <Check size={15} />
                              </button>
                              <button
                                onClick={() => void handleRejectRequest(request)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                                title="Decline request"
                                aria-label="Decline request"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outgoingRequests.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300">
                      Outgoing ({outgoingRequests.length})
                    </p>
                    <div className="space-y-2">
                      {outgoingRequests.map((request) => (
                        <div
                          key={request.id}
                          className="rounded-2xl border border-blue-200 bg-blue-50/70 px-3 py-3 dark:border-blue-900/40 dark:bg-blue-950/30"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                                {request.receiver.username}
                              </p>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                Request sent
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/10 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-400/10 dark:text-blue-200">
                              <UserCheck size={13} />
                              Pending
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-3 py-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-4">
            <Loader2 className="mb-2 animate-spin text-slate-400" size={32} />
            <p className="text-sm text-slate-600 dark:text-slate-400">Loading conversations...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-3 py-10 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:px-4">
            <MessageCircle className="mb-2 text-slate-400" size={32} />
            <p className="text-sm text-slate-600 dark:text-slate-400">No conversations yet</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
              Search for a user to start a new chat
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`group w-full rounded-3xl border px-3 py-3 text-left shadow-sm transition ${
                  activeConversationId === conv.id
                    ? "border-blue-200 bg-blue-50/90 dark:border-blue-900/60 dark:bg-blue-950/30"
                    : "border-slate-200 bg-white hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      activeConversationId === conv.id
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {conv.type === "GROUP" ? <Users size={18} /> : <User size={18} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-950 dark:text-white">{conv.name}</p>
                      {conv.unreadCount && conv.unreadCount > 0 && (
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500 px-2 text-xs font-semibold text-white">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{conv.type}</span>
                      <span className="truncate">{conv.lastMessage || "No recent messages"}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
