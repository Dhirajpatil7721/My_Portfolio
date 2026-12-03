import { createContext } from "react";

export const ADMIN_AUTH_KEY = "portfolio_admin_authenticated";
export const ADMIN_PASSCODE = "7721";

export const ADMIN_ROUTES = new Set([
  "/admin",
  "/getinfo",
  "/expitable",
  "/expiadd",
  "/expiupdate",
  "/projecttable",
  "/projectadd",
  "/projectupdate",
  "/backup",
]);

export function isAdminRoute(pathname) {
  return ADMIN_ROUTES.has(pathname);
}

export function readAdminAuth() {
  try {
    return sessionStorage.getItem(ADMIN_AUTH_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeAdminAuth(authenticated) {
  try {
    if (authenticated) {
      sessionStorage.setItem(ADMIN_AUTH_KEY, "true");
    } else {
      sessionStorage.removeItem(ADMIN_AUTH_KEY);
    }
  } catch {
    // Ignore storage failures in restricted browsing contexts
  }
}

export const AdminAuthContext = createContext({
  isAuthenticated: false,
  unlock: () => false,
  lock: () => {},
});
