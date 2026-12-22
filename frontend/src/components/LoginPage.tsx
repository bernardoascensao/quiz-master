import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { GoogleLogin } from "@react-oauth/google";

export default function LoginPage() {
  const { login, authError } = useAuth(); // Get the login function from auth context
  const [widgetError, setWidgetError] = useState<string | null>(null); // Errors from the Google button itself

  const message = authError ?? widgetError;

  return (
    <div className="flex items-center justify-center min-h-screen bg-linear-to-br from-blue-100 to-indigo-200 p-4">
      <div className="bg-white shadow-xl rounded-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Login
        </h1>

        {/* Google Login Button */}
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={(credentialResponse) => {
              setWidgetError(null);
              void login(credentialResponse);
            }}
            onError={() => setWidgetError("Google sign-in failed. Please try again.")}
          />
        </div>

        {message && (
          <p role="alert" className="mt-4 text-center text-sm text-red-700">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}