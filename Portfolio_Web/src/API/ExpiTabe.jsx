import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import ExpiAdd from "../API/ExpiAdd";
import ExpiUpdate from "../API/ExpiUpdate";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  calculateDuration,
  calculateTotalExperience,
  formatDisplayDate,
  normalizeWebsiteUrl,
} from "../utils/experienceUtils";

function getCompanyInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const ExpiTabe = () => {
  const [experienceData, setExperienceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedExperience, setSelectedExperience] = useState(null);
  const [inspectExperience, setInspectExperience] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchExperience = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const response = await axios.get(`${API_BASE_URL}/experience`);
        const rows = response.data?.data || response.data || [];
        setExperienceData(Array.isArray(rows) ? rows : []);
        setLastUpdated(new Date());
      } catch (err) {
        setError(err.message || "Failed to load work experience.");
        if (silent) {
          toast.error("Failed to refresh experiences.");
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [API_BASE_URL]
  );

  useEffect(() => {
    fetchExperience();
  }, [fetchExperience]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !isDeleting) {
        setDeleteTarget(null);
      } else if (inspectExperience) {
        setInspectExperience(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, isDeleting, inspectExperience]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const encodedCompany = encodeURIComponent(deleteTarget.company);
      await axios.delete(`${API_BASE_URL}/experience/company/${encodedCompany}`);
      setExperienceData((prevData) =>
        prevData.filter((exp) =>
          deleteTarget._id
            ? exp._id !== deleteTarget._id
            : exp.company !== deleteTarget.company
        )
      );
      if (
        inspectExperience &&
        ((deleteTarget._id && inspectExperience._id === deleteTarget._id) ||
          inspectExperience.company === deleteTarget.company)
      ) {
        setInspectExperience(null);
      }
      setDeleteTarget(null);
      toast.success("Experience deleted successfully.");
    } catch (err) {
      console.error("Error deleting experience by company:", err);
      toast.error("Failed to delete experience.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddExperience = (newExperience) => {
    setExperienceData((prev) => [...prev, newExperience]);
    toast.success("Experience added successfully.");
  };

  const handleUpdateClick = (exp) => {
    setSelectedExperience(exp);
    setIsUpdateModalOpen(true);
  };

  const handleUpdateExperience = (updatedExp) => {
    setExperienceData((prevData) =>
      prevData.map((exp) => (exp._id === updatedExp._id ? updatedExp : exp))
    );
    setInspectExperience((prev) =>
      prev && prev._id === updatedExp._id ? updatedExp : prev
    );
    toast.success("Experience updated successfully.");
  };

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = [...experienceData].reverse();
    if (!q) return list;
    return list.filter(
      (exp) =>
        exp.company?.toLowerCase().includes(q) ||
        exp.position?.toLowerCase().includes(q) ||
        exp.description?.toLowerCase().includes(q)
    );
  }, [experienceData, searchTerm]);

  const totalExperience = useMemo(
    () => calculateTotalExperience(experienceData),
    [experienceData]
  );

  const currentRolesCount = useMemo(
    () =>
      experienceData.filter(
        (exp) =>
          String(exp.endDate || "").trim().toLowerCase() === "present" ||
          !exp.endDate
      ).length,
    [experienceData]
  );

  const withWebsiteCount = useMemo(
    () =>
      experienceData.filter((exp) => Boolean(normalizeWebsiteUrl(exp.companyWebsite)))
        .length,
    [experienceData]
  );

  const kpiItems = [
    {
      label: "Tenure",
      value: totalExperience.totalMonths > 0 ? totalExperience.formatted : "—",
      icon: Clock,
      iconClass: "text-indigo-600",
    },
    {
      label: "Roles",
      value: experienceData.length,
      icon: Briefcase,
      iconClass: "text-slate-500",
    },
    {
      label: "Active",
      value: currentRolesCount,
      icon: Layers,
      iconClass: "text-emerald-600",
    },
    {
      label: "Links",
      value: withWebsiteCount,
      icon: ExternalLink,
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
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin Workspace</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-700">Experience</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Work Experience
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200/70 text-slate-700 tabular-nums">
                {experienceData.length}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage your professional history, role durations, and organization links.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            {/* Compact Segmented KPI Strip */}
            <div className="bg-white border border-slate-200/90 rounded-lg shadow-xs grid grid-cols-2 sm:flex divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              {kpiItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="px-3 py-1.5 flex items-center gap-2"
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
                onClick={() => fetchExperience({ silent: true })}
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
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Experience</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && !loading && (
          <div
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between gap-4"
            role="alert"
          >
            <div className="flex items-center gap-2.5 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchExperience()}
              className="text-xs font-semibold px-3 py-1.5 bg-white border border-red-200 rounded-lg hover:bg-red-100/50 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by company, role, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs font-medium text-slate-500 tabular-nums">
              {filteredData.length} of {experienceData.length}{" "}
              {experienceData.length === 1 ? "experience" : "experiences"}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="divide-y divide-slate-100">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="flex items-center gap-3 w-1/4">
                    <div className="w-9 h-9 rounded-lg bg-slate-200 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 bg-slate-200 rounded w-32" />
                      <div className="h-2.5 bg-slate-100 rounded w-20" />
                    </div>
                  </div>
                  <div className="h-3.5 bg-slate-100 rounded w-36" />
                  <div className="h-3.5 bg-slate-100 rounded w-28" />
                  <div className="h-6 bg-slate-100 rounded-md w-24" />
                  <div className="h-8 bg-slate-100 rounded w-20" />
                </div>
              ))}
            </div>
          ) : experienceData.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-5 h-5 text-slate-500" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                No work experience added yet
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Add your professional roles to display your career timeline on your portfolio.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Experience</span>
              </button>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3">
                <Search className="w-4 h-4 text-slate-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                No matching roles found
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Try searching with a different company name or title.
              </p>
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Tenure
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredData.map((exp, index) => {
                    const websiteUrl = normalizeWebsiteUrl(exp.companyWebsite);
                    const durationText =
                      calculateDuration(exp.startDate, exp.endDate)?.formatted ||
                      exp.exp;
                    const isCurrent =
                      String(exp.endDate || "").trim().toLowerCase() === "present";

                    return (
                      <tr
                        key={exp._id || `${exp.company}-${index}`}
                        onClick={() => setInspectExperience(exp)}
                        className="group hover:bg-slate-50/90 cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                              {getCompanyInitials(exp.company)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate max-w-[220px]">
                                {exp.company}
                              </div>
                              {websiteUrl ? (
                                <a
                                  href={websiteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 hover:underline mt-0.5"
                                >
                                  <span>Company site</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  No website
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="text-sm font-medium text-slate-800">
                            {exp.position}
                          </div>
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {formatDisplayDate(exp.startDate)} –{" "}
                              {formatDisplayDate(exp.endDate)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
                              isCurrent
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {isCurrent && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            )}
                            <span>{durationText || "—"}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5 max-w-xs">
                          <p className="text-sm text-slate-600 line-clamp-1">
                            {exp.description || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap text-right">
                          <div
                            className="inline-flex items-center justify-end gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setInspectExperience(exp)}
                              title="View details"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateClick(exp)}
                              title="Edit experience"
                              className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(exp)}
                              title="Delete experience"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer */}
          {!loading && experienceData.length > 0 && (
            <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing{" "}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {filteredData.length}
                </span>{" "}
                of {experienceData.length}{" "}
                {experienceData.length === 1 ? "experience" : "experiences"}
              </span>
              <span>
                Last updated:{" "}
                {lastUpdated ? lastUpdated.toLocaleString() : "—"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Experience Inspector */}
      {inspectExperience && (
        <div className="fixed inset-0 z-[9990] flex justify-end">
          <div
            onClick={() => setInspectExperience(null)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Experience details"
            className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>Role Details</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectExperience(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                  {getCompanyInitials(inspectExperience.company)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {inspectExperience.position}
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    {inspectExperience.company}
                  </p>
                  {normalizeWebsiteUrl(inspectExperience.companyWebsite) && (
                    <a
                      href={normalizeWebsiteUrl(inspectExperience.companyWebsite)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline mt-2"
                    >
                      <span>
                        {normalizeWebsiteUrl(inspectExperience.companyWebsite)}
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Timeline
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-1">
                    {formatDisplayDate(inspectExperience.startDate)} –{" "}
                    {formatDisplayDate(inspectExperience.endDate)}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Tenure
                  </p>
                  <p className="text-sm font-medium text-slate-800 mt-1">
                    {calculateDuration(
                      inspectExperience.startDate,
                      inspectExperience.endDate
                    )?.formatted ||
                      inspectExperience.exp ||
                      "—"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Responsibilities & Summary</span>
                </p>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                  {inspectExperience.description || "No description provided."}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(inspectExperience)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = inspectExperience;
                  setInspectExperience(null);
                  handleUpdateClick(target);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit Experience</span>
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
            aria-label="Confirm delete experience"
            className="relative z-10 w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Delete work experience?
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  This will remove{" "}
                  <span className="font-medium text-slate-800">
                    {deleteTarget.position}
                  </span>{" "}
                  at{" "}
                  <span className="font-medium text-slate-800">
                    {deleteTarget.company}
                  </span>{" "}
                  from your portfolio.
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
                <span>{isDeleting ? "Deleting..." : "Delete Experience"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      <ExpiAdd
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddExperience={handleAddExperience}
      />

      {/* Update Modal */}
      <ExpiUpdate
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        existingData={selectedExperience}
        onUpdate={handleUpdateExperience}
      />
    </div>
  );
};

export default ExpiTabe;
