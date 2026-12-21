import { useAuth } from "../context/authContext";
import { GoogleLogin } from "@react-oauth/google";

export default function LoginPage() {
  const { login } = useAuth(); // Get the login function from auth context

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 to-indigo-200 p-4">
      <div className="bg-white shadow-xl rounded-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Login
        </h1>

        {/* Google Login Button */}
        <div className="flex justify-center">
          <GoogleLogin onSuccess={login} onError={() => console.log("Login Failed")} />
        </div>
      </div>
    </div>
  );
}