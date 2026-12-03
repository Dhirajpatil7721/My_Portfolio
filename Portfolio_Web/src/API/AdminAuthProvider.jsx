import React, { useState, useCallback } from "react";
import {
  ADMIN_PASSCODE,
  AdminAuthContext,
  readAdminAuth,
  writeAdminAuth,
} from "./adminAuth";

export default function AdminAuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => readAdminAuth());

  const unlock = useCallback((passcode) => {
    if (passcode.trim() === ADMIN_PASSCODE) {
      writeAdminAuth(true);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  }, []);

  const lock = useCallback(() => {
    writeAdminAuth(false);
    setIsAuthenticated(false);
  }, []);

  return (
    <AdminAuthContext.Provider value={{ isAuthenticated, unlock, lock }}>
      {children}
    </AdminAuthContext.Provider>
  );
}
