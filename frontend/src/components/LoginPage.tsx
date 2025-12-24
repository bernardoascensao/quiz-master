import { useState } from "react";
import { useAuth } from "../context/authContext";
import { GoogleLogin } from "@react-oauth/google";

export default function LoginPage() {
  const { login } = useAuth(); // Get the login function from auth context
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 to-indigo-200 p-4">
      <div className="bg-white shadow-xl rounded-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Login
        </h1>

        {/* Email/Password Form */}
        <form onSubmit={ () => { } }>
          {error && (
            <p className="mb-4 text-red-600 font-semibold text-center">{error}</p>
          )}
          <label className="block mb-2 font-medium text-gray-700" htmlFor="email">
            Email
          </label>
          <input
            type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 mb-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="exemplo@dominio.com" required
          />
          <label className="block mb-2 font-medium text-gray-700" htmlFor="password">
            Password
          </label>
          <input
            type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 mb-6 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="••••••••" required
          />
          <button
            type="submit"
            className="w-full px-4 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition cursor-pointer"
          >
            Login with Email
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center my-6">
          <div className="flex-grow border-t border-gray-300"></div>
          <span className="mx-4 text-gray-500 font-medium">OR</span>
          <div className="flex-grow border-t border-gray-300"></div>
        </div>

        {/* Google Login Button */}
        <GoogleLogin onSuccess={login} onError={() => console.log("Login Failed")} />
      </div>
    </div>
  );
}