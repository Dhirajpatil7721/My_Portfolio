import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaLock,
  FaEye,
  FaEyeSlash,
  FaTimes,
  FaArrowRight,
  FaShieldAlt,
} from "react-icons/fa";
import { AdminAuthContext } from "./adminAuth";

/**
 * Protects admin routes behind a styled password popup modal.
 * Children are only mounted after the user enters the valid password.
 */
export default function AdminGuard({ children }) {
  const navigate = useNavigate();
  const { isAuthenticated, unlock, lock } = useContext(AdminAuthContext);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isShaking, setIsShaking] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (unlock(password)) {
      setError("");
      setPassword("");
      return;
    }

    setError("Incorrect password. Please try again.");
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 400);
  };

  const handleCancel = () => {
    navigate("/");
  };

  if (isAuthenticated) {
    return typeof children === "function" ? children({ onLock: lock }) : children;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50">
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-slate-950/75 via-slate-900/70 to-indigo-950/75 backdrop-blur-md p-4">
        <div
          className={`relative w-full max-w-md overflow-hidden rounded-3xl bg-white/95 backdrop-blur-xl shadow-[0_25px_70px_-15px_rgba(37,99,235,0.35)] border border-white/60 transition-transform duration-200 ${
            isShaking ? "-translate-x-1.5" : "translate-x-0"
          }`}
        >
          {/* Top gradient accent bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

          {/* Subtle background glow */}
          <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-44 w-44 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative p-6 sm:p-8">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Close password popup"
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 p-2 rounded-xl hover:bg-gray-100/80 transition-all"
            >
              <FaTimes className="text-sm" />
            </button>

            <div className="flex flex-col items-center text-center mb-7">
              <div className="relative mb-4">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 blur-lg opacity-40 animate-pulse" />
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg">
                  <FaLock className="text-white text-2xl" />
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100 mb-2.5">
                <FaShieldAlt className="text-[10px]" />
                <span>Protected Area</span>
              </span>

              <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent">
                Admin Access
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Enter your passcode to unlock the dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2"
                >
                  Passcode
                </label>
                <div className="relative group">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors text-sm" />
                  <input
                    id="admin-password-input"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter passcode"
                    autoFocus
                    autoComplete="current-password"
                    className={`w-full pl-11 pr-11 py-3.5 rounded-xl border bg-slate-50/70 focus:bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 transition-all ${
                      error
                        ? "border-red-400 focus:ring-red-500/15 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/15 focus:border-blue-600"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {error && (
                  <p className="mt-2 text-xs font-medium text-red-600 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                    {error}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 py-3 px-4 rounded-xl border border-gray-200 bg-white text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-300 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:via-indigo-700 hover:to-blue-800 text-white font-semibold shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/30 active:scale-[0.98] transition-all"
                >
                  <span>Unlock</span>
                  <FaArrowRight className="text-xs" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
