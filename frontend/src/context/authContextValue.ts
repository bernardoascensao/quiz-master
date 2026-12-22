import { createContext } from "react";
import { CredentialResponse } from "@react-oauth/google";
import { User } from "../types/user";

// What the auth context provides to the app
export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null; // message of the last failed login attempt
  login: (credentialResponse: CredentialResponse) => Promise<void>;
  logout: () => Promise<void>;
}

// The initial value is undefined because it will only have value within the Provider
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
