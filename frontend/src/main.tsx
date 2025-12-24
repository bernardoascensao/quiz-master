import { StrictMode } from 'react'
import { GoogleOAuthProvider } from "@react-oauth/google";
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AuthProvider } from './context/authContext';

createRoot(document.getElementById('root')!).render(
  // ATENTION <StrictMode> is used to highlight potential problems in an application.
  // It activates additional checks and warnings for its descendants.
  //  As a result, you may see duplicated logs in the console, because it runs components twice ONLY in development mode.
  // <StrictMode>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID!}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </GoogleOAuthProvider>
  // {/* </StrictMode>, */}
)
