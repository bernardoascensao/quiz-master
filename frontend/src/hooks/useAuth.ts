import { useContext } from "react";
import { AuthContext } from "../context/authContextValue";

// Custom hook to make using the auth context easier
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
