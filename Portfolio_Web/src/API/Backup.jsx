import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  FaDatabase,
  FaDownload,
  FaUpload,
  FaSyncAlt,
  FaEnvelope,
  FaBriefcase,
  FaProjectDiagram,
  FaCheckCircle,
  FaFileCode,
  FaExclamationTriangle,
} from "react-icons/fa";

function stripMongoMeta(item) {
  if (!item || typeof item !== "object") return item;
  const { _id, __v, ...rest } = item;
  void _id;
  void __v;
  return rest;
}

function triggerDownload(content, filename) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function Backup() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const [contacts, setContacts] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const [importData, setImportData] = useState(null);
  const [importFileName, setImportFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [restoreSections, setRestoreSections] = useState({
    contacts: true,
    experiences: true,
    projects: true,
  });
  const [restoring, setRestoring] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      try {
        const res = await axios.get(`${API_BASE_URL}/backup`);
        if (res.data?.success) {
          setContacts(res.data.contacts || []);
          setExperiences(res.data.experiences || []);
          setProjects(res.data.projects || []);
          return;
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          throw err;
        }
      }

      const [contactRes, expRes, projectRes] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/contact`),
        axios.get(`${API_BASE_URL}/experience`),
        axios.get(`${API_BASE_URL}/project`),
      ]);

      let failedCount = 0;

      if (contactRes.status === "fulfilled") {
        setContacts(contactRes.value.data?.data || []);
      } else {
        failedCount += 1;
      }

      if (expRes.status === "fulfilled") {
        setExperiences(expRes.value.data?.data || expRes.value.data || []);
      } else {
        failedCount += 1;
      }

      if (projectRes.status === "fulfilled") {
        setProjects(projectRes.value.data?.data || []);
      } else {
        failedCount += 1;
      }

      if (failedCount > 0) {
        toast.warn(`Loaded with ${failedCount} endpoint error(s).`);
      }
    } catch (error) {
      console.error("Backup fetch error:", error);
      toast.error("Failed to load backend data.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const totalRecords = contacts.length + experiences.length + projects.length;

  const handleDownloadJson = async () => {
    setDownloading(true);
    const dateStamp = new Date().toISOString().slice(0, 10);
    try {
      let payload;
      try {
        const res = await axios.get(`${API_BASE_URL}/backup`);
        const {
          contacts: c = [],
          experiences: e = [],
          projects: p = [],
          exportedAt,
          version = 1,
          counts,
        } = res.data || {};
        payload = {
          exportedAt: exportedAt || new Date().toISOString(),
          version,
          counts: counts || {
            contacts: c.length,
            experiences: e.length,
            projects: p.length,
          },
          contacts: c,
          experiences: e,
          projects: p,
        };
      } catch (err) {
        if (err?.response?.status !== 404) {
          throw err;
        }
        const [contactRes, expRes, projectRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/contact`),
          axios.get(`${API_BASE_URL}/experience`),
          axios.get(`${API_BASE_URL}/project`),
        ]);
        const c = contactRes.data?.data || [];
        const e = expRes.data?.data || expRes.data || [];
        const p = projectRes.data?.data || [];
        payload = {
          exportedAt: new Date().toISOString(),
          version: 1,
          counts: {
            contacts: c.length,
            experiences: e.length,
            projects: p.length,
          },
          contacts: c,
          experiences: e,
          projects: p,
        };
      }

      triggerDownload(
        JSON.stringify(payload, null, 2),
        `portfolio-backup-${dateStamp}.json`
      );
      toast.success("Backend backup JSON downloaded!");
    } catch (error) {
      console.error("Backup download failed:", error);
      toast.error("Failed to download backend backup.");
    } finally {
      setDownloading(false);
    }
  };

  const processBackupFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (
          !parsed ||
          typeof parsed !== "object" ||
          (!Array.isArray(parsed.contacts) &&
            !Array.isArray(parsed.experiences) &&
            !Array.isArray(parsed.projects))
        ) {
          toast.error("Invalid backup JSON format.");
          return;
        }
        setImportData({
          contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
          experiences: Array.isArray(parsed.experiences) ? parsed.experiences : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        });
        setImportFileName(file.name);
        toast.info("Backup JSON loaded. Click Upload & Replace to overwrite backend data.");
      } catch {
        toast.error("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  };

  const handleFileSelect = (e) => {
    processBackupFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processBackupFile(e.dataTransfer.files?.[0]);
  };

  const handleUploadAndReplace = async () => {
    if (!importData) return;

    const selectedNames = [
      restoreSections.contacts && "Contacts",
      restoreSections.experiences && "Experiences",
      restoreSections.projects && "Projects",
    ].filter(Boolean);

    if (selectedNames.length === 0) {
      toast.warn("Select at least one section to upload.");
      return;
    }

    const confirmed = window.confirm(
      `This will replace all existing backend data in: ${selectedNames.join(", ")}. Continue?`
    );
    if (!confirmed) return;

    setRestoring(true);
    try {
      try {
        const res = await axios.post(`${API_BASE_URL}/backup/restore`, {
          contacts: importData.contacts,
          experiences: importData.experiences,
          projects: importData.projects,
          sections: restoreSections,
        });

        if (res.data?.success) {
          await fetchAllData();
          toast.success("Backend data replaced with uploaded backup JSON!");
          return;
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          const msg = err?.response?.data?.message || "Failed to replace backend backup.";
          toast.error(msg);
          return;
        }
      }

      // Fallback when remote server has not yet deployed /api/backup/restore
      if (restoreSections.contacts) {
        for (const existing of contacts) {
          if (existing?.email) {
            await axios.delete(
              `${API_BASE_URL}/contact/email/${encodeURIComponent(existing.email)}`
            );
          }
        }
        for (const item of importData.contacts) {
          await axios.post(`${API_BASE_URL}/contact`, stripMongoMeta(item));
        }
      }

      if (restoreSections.experiences) {
        for (const existing of experiences) {
          if (existing?._id) {
            await axios.delete(`${API_BASE_URL}/experience/${existing._id}`);
          } else if (existing?.company) {
            await axios.delete(
              `${API_BASE_URL}/experience/company/${encodeURIComponent(existing.company)}`
            );
          }
        }
        for (const item of importData.experiences) {
          await axios.post(`${API_BASE_URL}/experience`, stripMongoMeta(item));
        }
      }

      if (restoreSections.projects) {
        for (const existing of projects) {
          if (existing?._id) {
            await axios.delete(`${API_BASE_URL}/project/${existing._id}`);
          } else if (existing?.title) {
            await axios.delete(
              `${API_BASE_URL}/project/title/${encodeURIComponent(existing.title)}`
            );
          }
        }
        for (const item of importData.projects) {
          await axios.post(`${API_BASE_URL}/project`, stripMongoMeta(item));
        }
      }

      await fetchAllData();
      toast.success("Backend data replaced with uploaded backup JSON!");
    } catch (error) {
      console.error("Backup upload failed:", error);
      toast.error("Error replacing backend data.");
    } finally {
      setRestoring(false);
    }
  };

  const statCards = [
    {
      label: "Contact Messages",
      value: contacts.length,
      icon: FaEnvelope,
      iconWrap: "bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-blue-500/25",
      accent: "from-blue-500 to-cyan-500",
    },
    {
      label: "Work Experiences",
      value: experiences.length,
      icon: FaBriefcase,
      iconWrap: "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-emerald-500/25",
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Projects",
      value: projects.length,
      icon: FaProjectDiagram,
      iconWrap: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/25",
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: "Total Records",
      value: totalRecords,
      icon: FaCheckCircle,
      iconWrap: "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-500/25",
      accent: "from-indigo-500 to-purple-600",
    },
  ];

  const sectionItems = [
    { key: "contacts", label: "Contacts", count: importData?.contacts.length || 0 },
    { key: "experiences", label: "Experiences", count: importData?.experiences.length || 0 },
    { key: "projects", label: "Projects", count: importData?.projects.length || 0 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/35 to-indigo-50/45 py-8 px-4 sm:px-6 lg:px-8 mt-16">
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
        theme="colored"
        className="!mt-20 !z-[9999]"
      />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 blur-md opacity-35" />
              <div className="relative w-13 h-13 p-3.5 bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                <FaDatabase className="text-white text-xl" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                Data Backup & Restore
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Convert your entire backend into JSON or upload JSON to replace existing data
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchAllData}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 font-semibold py-2.5 px-5 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 group disabled:opacity-60"
          >
            <FaSyncAlt
              className={
                loading
                  ? "animate-spin"
                  : "group-hover:rotate-180 transition-transform duration-500"
              }
            />
            <span>Refresh Data</span>
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="group relative overflow-hidden bg-white/90 backdrop-blur-sm p-5 rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-0.5 border border-gray-100 transition-all duration-300"
              >
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.accent}`} />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                      {card.label}
                    </p>
                    <p className="text-3xl font-extrabold text-gray-900 mt-1">
                      {card.value}
                    </p>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${card.iconWrap} group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="text-lg" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Download & Upload Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Download Card */}
          <div className="relative overflow-hidden bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600" />
            <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-blue-500/10 blur-2xl" />

            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
                  <FaFileCode className="text-xs" />
                  <span>Export • JSON</span>
                </span>
                <span className="text-xs font-medium text-gray-400">
                  {totalRecords} records ready
                </span>
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FaDownload />
                </span>
                <span>Download Backup JSON</span>
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed mb-6">
                Export all backend collections into one structured <code>.json</code> file for safe storage or migration.
              </p>

              <div className="grid grid-cols-3 gap-2.5 mb-6">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                  <p className="text-xs text-gray-500">Contacts</p>
                  <p className="text-lg font-bold text-gray-800">{contacts.length}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                  <p className="text-xs text-gray-500">Experiences</p>
                  <p className="text-lg font-bold text-gray-800">{experiences.length}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                  <p className="text-xs text-gray-500">Projects</p>
                  <p className="text-lg font-bold text-gray-800">{projects.length}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadJson}
              disabled={loading || downloading}
              className="w-full inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:via-indigo-700 hover:to-blue-800 text-white font-semibold py-3.5 px-5 rounded-2xl shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/30 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              <FaDownload className={downloading ? "animate-bounce" : ""} />
              <span>{downloading ? "Generating Backup..." : "Download Backup (.json)"}</span>
            </button>
          </div>

          {/* Upload Card */}
          <div className="relative overflow-hidden bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500" />
            <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-indigo-500/10 blur-2xl" />

            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                  <FaUpload className="text-xs" />
                  <span>Restore • Replace</span>
                </span>
                {importFileName && (
                  <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 truncate max-w-[180px]">
                    {importFileName}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <FaUpload />
                </span>
                <span>Upload Backup JSON</span>
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed mb-5">
                Drop or select a backup <code>.json</code> file to replace old backend data with the new JSON.
              </p>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 cursor-pointer transition-all mb-4 ${
                  isDragging
                    ? "border-indigo-600 bg-indigo-50/70 scale-[1.01]"
                    : "border-gray-300 hover:border-indigo-500 bg-slate-50/70 hover:bg-indigo-50/30"
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md mb-3">
                  <FaUpload className="text-lg" />
                </div>
                <span className="text-sm font-semibold text-gray-800 text-center">
                  {importFileName ? `Selected: ${importFileName}` : "Drop backup JSON here or click to browse"}
                </span>
                <span className="text-xs text-gray-400 mt-1">
                  Accepts portfolio-backup-*.json
                </span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>

              {importData && (
                <div className="space-y-4 bg-slate-50/90 border border-slate-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Sections to replace
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <FaExclamationTriangle className="text-[10px]" />
                      Overwrites old data
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {sectionItems.map((sec) => {
                      const checked = restoreSections[sec.key];
                      return (
                        <label
                          key={sec.key}
                          className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                            checked
                              ? "bg-white border-indigo-400 text-indigo-700 shadow-sm"
                              : "bg-slate-100/70 border-gray-200 text-gray-500"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setRestoreSections((prev) => ({
                                  ...prev,
                                  [sec.key]: e.target.checked,
                                }))
                              }
                              className="rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>{sec.label}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                            {sec.count}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleUploadAndReplace}
                    disabled={restoring}
                    className="w-full inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-700 hover:via-purple-700 hover:to-indigo-800 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/25 hover:shadow-xl active:scale-[0.99] transition-all disabled:opacity-60"
                  >
                    <FaUpload className={restoring ? "animate-bounce" : ""} />
                    <span>
                      {restoring ? "Replacing Backend Data..." : "Upload & Replace Backend Data"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
