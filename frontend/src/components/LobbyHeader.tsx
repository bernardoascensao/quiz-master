import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";

export default function LobbyHeader({ user, logout }: { user: { name: string; picture: string; email: string }; logout: () => void }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <header className="fixed top-0 w-full z-50 bg-white shadow-md px-4 py-3">
      <div className="max-w-5xl mx-auto flex justify-between items-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-indigo-600">Quiz Master</h1>

        {/* USER PROFILE WITH DROPDOWN */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            aria-haspopup="menu"
            aria-expanded={isDropdownOpen}
            className="flex items-center gap-4 rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span className="font-semibold text-gray-700 text-lg hidden sm:block">
              Welcome, {user.name}!
            </span>
            <Avatar
              name={user.name}
              picture={user.picture}
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 border-indigo-500 shadow-md transition-transform hover:scale-105"
            />
          </button>

          {isDropdownOpen && (
            <div role="menu" className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-20 border border-gray-200">
              <div className="px-4 py-2 border-b">
                <p className="text-sm font-semibold text-gray-800">{user.name}</p>
                <p className="text-xs text-gray-600 truncate">{user.email}</p>
              </div>
              <button
                role="menuitem"
                onClick={logout}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-red-600 hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}