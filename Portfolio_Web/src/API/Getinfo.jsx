import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AlertTriangle,
  Building2,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  Filter,
  Inbox,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSubjectBadgeStyle(subject = "") {
  const s = String(subject).toLowerCase();
  if (s.includes("freelance") || s.includes("project")) {
    return "bg-indigo-50 text-indigo-700 border-indigo-200/80";
  }
  if (s.includes("job") || s.includes("hire") || s.includes("career") || s.includes("opportunity")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
  }
  if (s.includes("consult") || s.includes("collab") || s.includes("partner")) {
    return "bg-sky-50 text-sky-700 border-sky-200/80";
  }
  if (s.includes("support") || s.includes("urgent") || s.includes("issue")) {
    return "bg-amber-50 text-amber-700 border-amber-200/80";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function Getinfo() {
  const [getdata, setGetdata] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(null);

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await axios.get(`${API_BASE_URL}/contact`);
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        setGetdata(rows);
        setLastUpdated(new Date());
      } catch (error) {
        console.error("Error fetching contact messages:", error);
        if (!silent) {
          setGetdata([]);
        }
        toast.error("Failed to fetch contact messages.");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [API_BASE_URL]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !isDeleting) {
        setDeleteTarget(null);
      } else if (selectedMessage) {
        setSelectedMessage(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, isDeleting, selectedMessage]);

  const uniqueSubjects = useMemo(() => {
    return Array.from(
      new Set(
        getdata
          .map((item) => String(item.subject || "").trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [getdata]);

  const uniqueSendersCount = useMemo(() => {
    return new Set(
      getdata
        .map((item) => String(item.email || "").trim().toLowerCase())
        .filter(Boolean)
    ).size;
  }, [getdata]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return getdata.filter((item) => {
      const matchesSubject =
        subjectFilter === "ALL" ||
        String(item.subject || "").trim() === subjectFilter;
      if (!matchesSubject) return false;
      if (!q) return true;

      return (
        String(item.name || "").toLowerCase().includes(q) ||
        String(item.email || "").toLowerCase().includes(q) ||
        String(item.company || "").toLowerCase().includes(q) ||
        String(item.subject || "").toLowerCase().includes(q) ||
        String(item.message || "").toLowerCase().includes(q)
      );
    });
  }, [getdata, searchQuery, subjectFilter]);

  const handleCopyEmail = async (email, e) => {
    if (e) e.stopPropagation();
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      toast.success("Email copied to clipboard");
      setTimeout(() => {
        setCopiedEmail((prev) => (prev === email ? null : prev));
      }, 1800);
    } catch {
      toast.error("Could not copy email");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/contact/email/${encodeURIComponent(deleteTarget.email)}`,
        { method: "DELETE" }
      );

      if (response.ok) {
        toast.success("Inquiry deleted successfully.");
        setGetdata((prev) =>
          prev.filter((item) =>
            deleteTarget._id
              ? item._id !== deleteTarget._id
              : item.email !== deleteTarget.email
          )
        );
        if (
          selectedMessage &&
          ((deleteTarget._id && selectedMessage._id === deleteTarget._id) ||
            selectedMessage.email === deleteTarget.email)
        ) {
          setSelectedMessage(null);
        }
        setDeleteTarget(null);
      } else {
        toast.error("Failed to delete inquiry.");
      }
    } catch (err) {
      console.error("Delete failed", err);
      toast.error("Error deleting inquiry.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredMessages.length === 0) return;
    const headers = ["Name", "Email", "Company", "Subject", "Message"];
    const lines = [
      headers.join(","),
      ...filteredMessages.map((item) =>
        [
          escapeCsvCell(item.name),
          escapeCsvCell(item.email),
          escapeCsvCell(item.company || ""),
          escapeCsvCell(item.subject),
          escapeCsvCell(item.message),
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `contact-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Exported inquiries to CSV");
  };

  const kpiItems = [
    {
      label: "Inquiries",
      value: getdata.length,
      icon: Mail,
      iconClass: "text-slate-500",
    },
    {
      label: "Contacts",
      value: uniqueSendersCount,
      icon: Users,
      iconClass: "text-indigo-600",
    },
    {
      label: "Subjects",
      value: uniqueSubjects.length,
      icon: Tag,
      iconClass: "text-emerald-600",
    },
    {
      label: "Synced",
      value: lastUpdated
        ? lastUpdated.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "—",
      icon: Clock,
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
              <Inbox className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin Workspace</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-700">Inbox</span>
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Contact Messages
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200/70 text-slate-700 tabular-nums">
                {getdata.length}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Review, filter, and respond to incoming client and recruiter inquiries.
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
                    className="px-3 py-1.5 flex items-center gap-2 min-w-[100px]"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconClass}`} />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-1 leading-none tabular-nums whitespace-nowrap">
                        {isLoading ? "—" : item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {getdata.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 shadow-xs transition-colors"
                >
                  <Download className="w-4 h-4 text-slate-500" />
                  <span>Export CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => fetchData({ silent: true })}
                disabled={isLoading || isRefreshing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
                <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Inbox Card */}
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
                  placeholder="Search sender, email, company, or message..."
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

              <div className="relative sm:w-56">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm text-slate-700 bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 transition-all"
                >
                  <option value="ALL">All Subjects ({getdata.length})</option>
                  {uniqueSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs font-medium text-slate-500 tabular-nums">
              {filteredMessages.length} of {getdata.length}{" "}
              {getdata.length === 1 ? "inquiry" : "inquiries"}
            </div>
          </div>

          {/* Content Area */}
          {isLoading ? (
            <div className="divide-y divide-slate-100">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="flex items-center gap-3 w-1/4">
                    <div className="w-9 h-9 rounded-full bg-slate-200 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 bg-slate-200 rounded w-28" />
                      <div className="h-2.5 bg-slate-100 rounded w-20" />
                    </div>
                  </div>
                  <div className="h-3.5 bg-slate-100 rounded w-44" />
                  <div className="h-6 bg-slate-100 rounded-full w-32" />
                  <div className="h-3.5 bg-slate-100 rounded w-48" />
                  <div className="h-8 bg-slate-100 rounded w-20" />
                </div>
              ))}
            </div>
          ) : getdata.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-4">
                <Inbox className="w-5 h-5 text-slate-500" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                No inquiries in your inbox
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Messages submitted through your portfolio contact form will appear here for review.
              </p>
              <button
                type="button"
                onClick={() => fetchData({ silent: true })}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Check for new messages</span>
              </button>
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3">
                <Search className="w-4 h-4 text-slate-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                No matching inquiries
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search term or subject filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSubjectFilter("ALL");
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                Clear all filters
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
                      Sender
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Subject
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Message
                    </th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredMessages.map((item, index) => (
                    <tr
                      key={item._id || `${item.email}-${index}`}
                      onClick={() => setSelectedMessage(item)}
                      className="group hover:bg-slate-50/90 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs font-medium text-slate-400 tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(item.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate max-w-[180px]">
                              {item.name}
                            </div>
                            {item.company ? (
                              <div className="text-xs text-slate-500 flex items-center gap-1 truncate max-w-[180px]">
                                <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{item.company}</span>
                              </div>
                            ) : (
                              <div className="text-xs text-slate-400">
                                Direct Inquiry
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <a
                            href={`mailto:${item.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-sm text-slate-700 hover:text-indigo-600 transition-colors"
                          >
                            {item.email}
                          </a>
                          <button
                            type="button"
                            onClick={(e) => handleCopyEmail(item.email, e)}
                            title="Copy email address"
                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                          >
                            {copiedEmail === item.email ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border ${getSubjectBadgeStyle(
                            item.subject
                          )}`}
                        >
                          {item.subject}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="text-sm text-slate-600 line-clamp-1">
                          {item.message}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div
                          className="inline-flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedMessage(item)}
                            title="View message"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={`mailto:${item.email}?subject=${encodeURIComponent(
                              `Re: ${item.subject || "Your Inquiry"}`
                            )}`}
                            title="Reply via email"
                            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <Send className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Delete inquiry"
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
          {!isLoading && getdata.length > 0 && (
            <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing{" "}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {filteredMessages.length}
                </span>{" "}
                {filteredMessages.length === 1 ? "message" : "messages"}
                {filteredMessages.length !== getdata.length &&
                  ` (filtered from ${getdata.length} total)`}
              </span>
              <span>
                Last updated:{" "}
                {lastUpdated ? lastUpdated.toLocaleString() : "—"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Message Inspector */}
      {selectedMessage && (
        <div className="fixed inset-0 z-[9990] flex justify-end">
          <div
            onClick={() => setSelectedMessage(null)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] transition-opacity"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Inquiry details"
            className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <span>Inquiry Details</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                  {getInitials(selectedMessage.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedMessage.name}
                  </h2>
                  {selectedMessage.company && (
                    <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedMessage.company}</span>
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <a
                      href={`mailto:${selectedMessage.email}`}
                      className="text-sm text-indigo-600 hover:text-indigo-700 hover:underline truncate"
                    >
                      {selectedMessage.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(selectedMessage.email)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      title="Copy email"
                    >
                      {copiedEmail === selectedMessage.email ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Subject
                </p>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-medium border ${getSubjectBadgeStyle(
                    selectedMessage.subject
                  )}`}
                >
                  {selectedMessage.subject}
                </span>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Message
                </p>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                  {selectedMessage.message}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedMessage)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>

              <a
                href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                  `Re: ${selectedMessage.subject || "Your Inquiry"}`
                )}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Reply via Email</span>
              </a>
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
            aria-label="Confirm delete inquiry"
            className="relative z-10 w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Delete inquiry?
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  This will permanently remove the message from{" "}
                  <span className="font-medium text-slate-800">
                    {deleteTarget.name}
                  </span>{" "}
                  ({deleteTarget.email}). This action cannot be undone.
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
                <span>{isDeleting ? "Deleting..." : "Delete Inquiry"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Getinfo;
