import React from "react";
import { useSearchParams } from "react-router-dom";
import AdminGuard from "./AdminGuard";
import Getinfo from "./Getinfo";
import ExpiTabe from "./ExpiTabe";
import ProjectTable from "./ProjectTable";
import Backup from "./Backup";

const VALID_TABS = new Set(["getinfo", "experience", "projects", "backup"]);

/**
 * Unified /admin page gated behind AdminGuard.
 * Navigation between Get Info, Experience, Projects, and Backup lives in the main Navbar.
 */
export default function AdminPanel() {
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "getinfo";

  return (
    <AdminGuard>
      {activeTab === "getinfo" && <Getinfo />}
      {activeTab === "experience" && <ExpiTabe />}
      {activeTab === "projects" && <ProjectTable />}
      {activeTab === "backup" && <Backup />}
    </AdminGuard>
  );
}
