import { useState, useEffect, useCallback, ReactNode } from "react";
import { CredentialResponse } from "@react-oauth/google";
import { User } from "../types/user";
import { AuthContext } from "./authContextValue";
import { API_URL } from "../config";

// Maps the user returned by the backend (JWT payload) to our User type
function toUser(data: { sub: string; name: string; email: string; picture?: string }): User {
  return {
    id: data.sub, // 'sub' is the user ID from Google
    name: data.name,
    email: data.email,
    picture: data.picture || "", // Fallback to empty string if no picture
  };
}

// The "Provider" is the component that manages and provides the auth state
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Starts as true for initial verification
  const [authError, setAuthError] = useState<string | null>(null);

  // Check if the user already has an active session in the backend
  useEffect(() => {
    fetch(`${API_URL}/auth/check`, {
      method: "GET",
      credentials: "include",
    })
      .then((res) => {
        if (res.ok) return res.json();
        // If the response is not OK (e.g.: 401), we consider not logged in
        throw new Error("Not authenticated");
      })
      .then((data) => {
        // Assuming the backend responds with { loggedIn: true, user: { ... } }
        if (data && data.loggedIn) {
          setUser(toUser(data.user));
        }
      })
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false)); // Finish loading
  }, []);

  // Login Function
  const login = useCallback(async (credentialResponse: CredentialResponse) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      setAuthError("Google did not return a credential. Please try again.");
      return;
    }

    setAuthError(null);
    try {
      const res = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);

      const data = await res.json();
      // Assuming the backend responds with the user object after login
      if (!data || !data.user) throw new Error("Unexpected server response");
      setUser(toUser(data.user));
    } catch (error) {
      console.error("Login failed:", error);
      setUser(null);
      setAuthError("Login failed. Please try again.");
    }
  }, []);

  // Logout Function (stable reference, so it can be used in effect dependencies)
  const logout = useCallback(async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null); // Remove the user from state anyway
    }
  }, []);

  const value = {
    user,
    isAuthenticated: !!user, // Convert the 'user' object to a boolean
    isLoading,
    authError,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}