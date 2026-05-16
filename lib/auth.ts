export interface User {
  id: string;
  username: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export function setAuthToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("authToken", token);
  }
}

export function getAuthToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("authToken");
  }
  return null;
}

export function clearAuthToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
  }
}

export function setAuthUser(user: User) {
  if (typeof window !== "undefined") {
    localStorage.setItem("authUser", JSON.stringify(user));
  }
}

export function getAuthUser(): User | null {
  if (typeof window !== "undefined") {
    const user = localStorage.getItem("authUser");
    return user ? JSON.parse(user) : null;
  }
  return null;
}

export function isAuthenticated(): boolean {
  return getAuthToken() !== null;
}
