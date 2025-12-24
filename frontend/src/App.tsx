import Lobby from "./components/Lobby";
import { useAuth } from "./context/authContext";
import LoginPage from "./components/LoginPage";

export default function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <p>Loading...</p>; // loading state
  }

  return (
    <div className="app-container">
      {!isAuthenticated ? (
        <LoginPage />
      ) : (
        <Lobby />
      )}
    </div>
  );
}