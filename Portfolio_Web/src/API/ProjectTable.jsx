import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Projectadd from "./Projectadd";
import ProjectUpdate from "./ProjectUpdate";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AlertTriangle,
  ExternalLink,
  Eye,
  Filter,
  FolderKanban,
  Github,
  Globe,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";

function getProjectMonogram(title = "") {
  const parts = String(title).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const ProjectTable = () => {
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [currentProject, setCurrentProject] = useState(null);
  const [inspectProject, setInspectProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchProjects = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await axios.get(`${API_BASE_URL}/project`);
        const rows = Array.isArray(response.data?.data) ? response.data.data : [];
        setProjects(rows);
        setLastUpdated(new Date());
      } catch (error) {
        console.error("Error fetching projects:", error);
        if (!silent) {
          setProjects([]);
        }
        toast.error("Failed to fetch projects.");
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [API_BASE_URL]
  );

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !isDeleting) {
        setDeleteTarget(null);
      } else if (inspectProject) {
        setInspectProject(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, isDeleting, inspectProject]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await axios.delete(
        `${API_BASE_URL}/project/title/${encodeURIComponent(deleteTarget.title)}`
      );
      toast.success("Project deleted successfully.");
      if (
        inspectProject &&
        ((deleteTarget._id && inspectProject._id === deleteTarget._id) ||
          inspectProject.title === deleteTarget.title)
      ) {
        setInspectProject(null);
      }
      setDeleteTarget(null);
      await fetchProjects({ silent: true });
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdate = (project) => {
    setCurrentProject(project);
    setShowUpdateModal(true);
  };

  const stats = useMemo(() => {
    return {
      total: projects.length,
      github: projects.filter((p) => Boolean(p.git)).length,
      live: projects.filter((p) => Boolean(p.host)).length,
      mobile: projects.filter((p) => Boolean(p.android || p.ios)).length,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...projects].reverse().filter((pro) => {
      if (platformFilter === "LIVE" && !pro.host) return false;
      if (platformFilter === "GITHUB" && !pro.git) return false;
      if (platformFilter === "MOBILE" && !pro.android && !pro.ios) return false;
      if (!q) return true;

      return (
        String(pro.title || "").toLowerCase().includes(q) ||
        String(pro.description || "").toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, platformFilter]);

  const kpiItems = [
    {
      label: "Projects",
      value: stats.total,
      icon: FolderKanban,
      iconClass: "text-slate-500",
    },
    {
      label: "GitHub",
      value: stats.github,
      icon: Github,
      iconClass: "text-indigo-600",
    },
    {
      label: "Live Web",
      value: stats.live,
      icon: Globe,
      iconClass: "text-emerald-600",
    },
    {
      label: "Mobile",
      value: stats.mobile,
      icon: Smartphone,
      iconClass: "text-amber-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/90 py-6 px-4 sm:px-6 lg:px-8 mt-16">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        className="!mt-20 !z-[9999]"
      />

      <div className="max-w-7xl mx-auto space-y-5">
        {/* Page Header with Inline Compact KPI Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              <FolderKanban className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin Workspace</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-700">Projects</span>
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Project Portfolio
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200/70 text-slate-700 tabular-nums">
                {projects.length}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage shipped web applications, mobile releases, and repository links.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            {/* Compact Segmented KPI Strip */}
            <div className="bg-white border border-slate-200/90 rounded-lg shadow-xs grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              {kpiItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="px-3 py-1.5 flex items-center gap-2 min-w-[96px]"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconClass}`} />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-1 leading-none tabular-nums whitespace-nowrap">
                        {loading ? "—" : item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => fetchProjects({ silent: true })}
                disabled={loading || isRefreshing}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 shadow-xs transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 text-slate-500 ${
                    isRefreshing ? "animate-spin" : ""
                  }`}
                />
                <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by title or description..."
                  className="w-full pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="relative sm:w-52">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm text-slate-700 bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all"
                >
                  <option value="ALL">All Platforms ({projects.length})</option>
                  <option value="LIVE">Live Web ({stats.live})</option>
                  <option value="GITHUB">GitHub ({stats.github})</option>
                  <option value="MOBILE">Mobile Apps ({stats.mobile})</option>
                </select>
              </div>
            </div>

            <div className="text-xs font-medium text-slate-500 tabular-nums">
              {filteredProjects.length} of {projects.length}{" "}
              {projects.length === 1 ? "project" : "projects"}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="divide-y divide-slate-100">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="flex items-center gap-3 w-1/4">
                    <div className="w-9 h-9 rounded-lg bg-slate-200 shrink-0" />
                    <div className="h-3.5 bg-slate-200 rounded w-32" />
                  </div>
                  <div className="h-3.5 bg-slate-100 rounded w-64" />
                  <div className="flex gap-2">
                    <div className="h-6 bg-slate-100 rounded-md w-20" />
                    <div className="h-6 bg-slate-100 rounded-md w-16" />
                  </div>
                  <div className="h-8 bg-slate-100 rounded w-20" />
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-4">
                <FolderKanban className="w-5 h-5 text-slate-500" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                No projects added yet
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Add your first project to showcase your engineering work and deployment links.
              </p>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3">
                <Search className="w-4 h-4 text-slate-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                No matching projects
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query or platform filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPlatformFilter("ALL");
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="w-14 px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Project
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Distribution Links
                    </th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredProjects.map((pro, index) => (
                    <tr
                      key={pro._id || `${pro.title}-${index}`}
                      onClick={() => setInspectProject(pro)}
                      className="group hover:bg-slate-50/90 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs font-medium text-slate-400 tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                            {getProjectMonogram(pro.title)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate max-w-[200px]">
                              {pro.title}
                            </div>
                            <div className="text-xs text-slate-400">
                              {pro.android || pro.ios
                                ? "Mobile & Cross-Platform"
                                : pro.host
                                  ? "Web Application"
                                  : "Software Project"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 max-w-md">
                        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                          {pro.description || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        <div
                          className="flex flex-wrap items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {pro.host && (
                            <a
                              href={pro.host}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 hover:bg-emerald-100/70 transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Live</span>
                            </a>
                          )}
                          {pro.git && (
                            <a
                              href={pro.git}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200/70 transition-colors"
                            >
                              <Github className="w-3 h-3" />
                              <span>GitHub</span>
                            </a>
                          )}
                          {pro.android && (
                            <a
                              href={pro.android}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100/70 transition-colors"
                            >
                              <Smartphone className="w-3 h-3" />
                              <span>Android</span>
                            </a>
                          )}
                          {pro.ios && (
                            <a
                              href={pro.ios}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200/80 hover:bg-sky-100/70 transition-colors"
                            >
                              <Smartphone className="w-3 h-3" />
                              <span>iOS</span>
                            </a>
                          )}
                          {!pro.git && !pro.host && !pro.android && !pro.ios && (
                            <span className="text-xs text-slate-400">
                              No links
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div
                          className="inline-flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setInspectProject(pro)}
                            title="View project"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdate(pro)}
                            title="Edit project"
                            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(pro)}
                            title="Delete project"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer */}
          {!loading && projects.length > 0 && (
            <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing{" "}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {filteredProjects.length}
                </span>{" "}
                {filteredProjects.length === 1 ? "project" : "projects"}
                {filteredProjects.length !== projects.length &&
                  ` (filtered from ${projects.length} total)`}
              </span>
              <span>
                Last updated:{" "}
                {lastUpdated ? lastUpdated.toLocaleString() : "—"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Project Inspector */}
      {inspectProject && (
        <div className="fixed inset-0 z-[9990] flex justify-end">
          <div
            onClick={() => setInspectProject(null)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Project details"
            className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <FolderKanban className="w-4 h-4 text-indigo-600" />
                <span>Project Details</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectProject(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                  {getProjectMonogram(inspectProject.title)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {inspectProject.title}
                  </h2>
                  {inspectProject.ico && (
                    <p className="text-xs text-slate-500 mt-1">
                      Icon key: <code className="text-slate-700">{inspectProject.ico}</code>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Overview
                </p>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                  {inspectProject.description || "No description provided."}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Links & Channels
                </p>
                <div className="space-y-2">
                  {[
                    { label: "Live Deployment", url: inspectProject.host, icon: Globe },
                    { label: "GitHub Repository", url: inspectProject.git, icon: Github },
                    { label: "Android Release", url: inspectProject.android, icon: Smartphone },
                    { label: "iOS Release", url: inspectProject.ios, icon: Smartphone },
                  ]
                    .filter((entry) => Boolean(entry.url))
                    .map((entry) => {
                      const EntryIcon = entry.icon;
                      return (
                        <a
                          key={entry.label}
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <EntryIcon className="w-4 h-4 text-slate-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800">
                                {entry.label}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {entry.url}
                              </p>
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </a>
                      );
                    })}
                  {!inspectProject.host &&
                    !inspectProject.git &&
                    !inspectProject.android &&
                    !inspectProject.ios && (
                      <p className="text-xs text-slate-400 italic">
                        No external links configured for this project.
                      </p>
                    )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(inspectProject)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = inspectProject;
                  setInspectProject(null);
                  handleUpdate(target);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit Project</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
          <div
            onClick={() => !isDeleting && setDeleteTarget(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete project"
            className="relative z-10 w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Delete project?
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  This will permanently remove{" "}
                  <span className="font-medium text-slate-800">
                    {deleteTarget.title}
                  </span>{" "}
                  from your portfolio. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? "Deleting..." : "Delete Project"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add & Update Modals */}
      {showModal && (
        <Projectadd
          onClose={() => setShowModal(false)}
          onProjectAdded={fetchProjects}
        />
      )}

      {showUpdateModal && currentProject && (
        <ProjectUpdate
          project={currentProject}
          onClose={() => setShowUpdateModal(false)}
          onProjectUpdated={fetchProjects}
        />
      )}
    </div>
  );
};

export default ProjectTable;
