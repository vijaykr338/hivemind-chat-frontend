import type { AuthResponse } from "@/lib/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface ConversationSummary {
  id: string;
  type: "DIRECT" | "GROUP";
  name: string | null;
  unreadCount: number;
  lastMessage?: {
    id: string;
    content: string | null;
    createdAt: string;
    senderId: string;
    type: string;
  } | null;
  participants?: Array<{
    id: string;
    userId: string;
    conversationId: string;
    role: string;
  }>;
}

export interface ConversationSearchResult extends ConversationSummary {
  participants?: Array<{
    id: string;
    userId: string;
    conversationId: string;
    role: string;
    user: {
      id: string;
      username: string;
      email: string;
    };
  }>;
}

export interface ChatMessageResponse {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  type: "TEXT" | "IMAGE" | "VIDEO" | "AUDIO" | "FILE";
  timestamp: string;
  status?: "sent" | "delivered" | "seen";
}

export type MessageType = "TEXT" | "IMAGE" | "VIDEO" | "AUDIO" | "FILE";

export interface SearchUserResult {
  id: string;
  username: string;
  email?: string;
}

export interface FriendRequestUser {
  id: string;
  username: string;
  email: string;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  sender: FriendRequestUser;
  receiver: FriendRequestUser;
}

export interface FriendRequestsResponse {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

export interface FriendSummary {
  id: string;
  username: string;
  email: string;
}

export interface ConversationMember {
  id: string;
  userId: string;
  conversationId: string;
  role: "ADMIN" | "MEMBER";
  user: {
    id: string;
    username: string;
    email: string;
  };
}

export interface ConversationMembersResponse {
  conversationId: string;
  type: "DIRECT" | "GROUP";
  members: ConversationMember[];
}

export async function apiCall<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const headers = new Headers(options?.headers);
    headers.set("Content-Type", "application/json");

    // Add token to headers if it exists
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("authToken");
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: data.error || "An error occurred",
      };
    }

    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Network error",
    };
  }
}

export const authAPI = {
  register: async (username: string, email: string, password: string) => {
    return apiCall<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  },

  login: async (email: string, password: string) => {
    return apiCall<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
};

export const chatAPI = {
  searchUsers: async (query: string) => {
    return apiCall<SearchUserResult[]>(`/search/users?q=${encodeURIComponent(query)}`);
  },

  searchConversations: async (query: string, type?: "DIRECT" | "GROUP") => {
    const params = new URLSearchParams({ q: query });
    if (type) {
      params.set("type", type);
    }

    return apiCall<ConversationSearchResult[]>(`/search/conversations?${params.toString()}`);
  },

  getConversations: async () => {
    return apiCall<ConversationSummary[]>("/conversations");
  },

  createConversation: async (payload: {
    type: "DIRECT" | "GROUP";
    name?: string;
    userIds: string[];
  }) => {
    return apiCall<{ id: string }>("/conversations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMessages: async (conversationId: string) => {
    return apiCall<ChatMessageResponse[]>(`/conversations/${conversationId}/messages`);
  },

  markConversationSeen: async (conversationId: string) => {
    return apiCall<{ success: boolean }>(`/conversations/${conversationId}/seen`, {
      method: "POST",
    });
  },

  getConversationMembers: async (conversationId: string) => {
    return apiCall<ConversationMembersResponse>(`/conversations/${conversationId}/members`);
  },

  addConversationMembers: async (conversationId: string, userIds: string[]) => {
    return apiCall<{ addedCount: number }>(`/conversations/${conversationId}/members`, {
      method: "POST",
      body: JSON.stringify({ userIds }),
    });
  },

  removeConversationMember: async (conversationId: string, memberUserId: string) => {
    return apiCall<{ removedUserId: string }>(`/conversations/${conversationId}/members/${memberUserId}`, {
      method: "DELETE",
    });
  },

  updateConversationMemberRole: async (
    conversationId: string,
    memberUserId: string,
    role: "ADMIN" | "MEMBER"
  ) => {
    return apiCall<{ role: "ADMIN" | "MEMBER" }>(`/conversations/${conversationId}/members/${memberUserId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
  },

  sendFriendRequest: async (receiverId: string) => {
    return apiCall<{ request: FriendRequest }>("/friends/requests", {
      method: "POST",
      body: JSON.stringify({ receiverId }),
    });
  },

  getFriendRequests: async () => {
    return apiCall<FriendRequestsResponse>("/friends/requests");
  },

  acceptFriendRequest: async (requestId: string) => {
    return apiCall<{ request: FriendRequest }>(`/friends/requests/${requestId}/accept`, {
      method: "POST",
    });
  },

  rejectFriendRequest: async (requestId: string) => {
    return apiCall<{ request: FriendRequest }>(`/friends/requests/${requestId}/reject`, {
      method: "POST",
    });
  },

  getFriends: async () => {
    return apiCall<{ friends: FriendSummary[] }>("/friends");
  },

  uploadFile: async (file: File): Promise<ApiResponse<{ url: string; public_id: string }>> => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const headers = new Headers();
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("authToken");
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
      }

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          error: data.error || "Upload failed",
        };
      }

      return { data };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Network error",
      };
    }
  },
};
