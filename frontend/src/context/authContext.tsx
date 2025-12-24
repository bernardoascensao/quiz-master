import { createContext, useState, useEffect, useContext, ReactNode } from "react";
import { CredentialResponse } from "@react-oauth/google";
import { User } from "../types/user";

// 2. Define what our context will provide
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentialResponse: CredentialResponse) => Promise<void>;
  logout: () => Promise<void>;
}

// 3. Create the Context
// The initial value is undefined because it will only have value within the Provider
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 4. Create the "Provider" (the component that will manage and provide the state)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Starts as true for initial verification

  // Check if the user already has an active session in the backend
  useEffect(() => {
    fetch("http://localhost:5000/auth/check", {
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
          setUser(
            {
              id: data.user.sub, // 'sub' is the user ID from Google
              name: data.user.name,
              email: data.user.email,
              picture: data.user.picture || "", // Fallback to empty string if no picture
            }
          );
        }
      })
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false)); // Finish loading
  }, []);

  // Login Function
  const login = async (credentialResponse: CredentialResponse) => {
    const idToken = credentialResponse.credential;
    if (!idToken) return;

    try {
      const res = await fetch("http://localhost:5000/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        credentials: "include",
      });
      const data = await res.json();
      // Assuming the backend responds with the user object after login
      if (data && data.user) {
        setUser(
          {
            id: data.user.sub, // 'sub' is the user ID from Google
            name: data.user.name,
            email: data.user.email,
            picture: data.user.picture || "", // Fallback to empty string if no picture
          }
        );
      }
    } catch (error) {
      console.error("Login failed:", error);
      setUser(null);
    }
  };

  // Logout Function
  const logout = async () => {
    try {
      await fetch("http://localhost:5000/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null); // Remove the user from state anyway
    }
  };

  const value = {
    user,
    isAuthenticated: !!user, // Convert the 'user' object to a boolean
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// 5. Create a custom Hook to make using the context easier
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}