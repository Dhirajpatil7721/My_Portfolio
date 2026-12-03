import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileCode2,
  FileText,
  Trash2,
  Upload,
  X,
} from "lucide-react";

function stripMongoMeta(item) {
  if (!item || typeof item !== "object") return item;
  const { _id, __v, ...rest } = item;
  void _id;
  void __v;
  return rest;
}

function triggerDownload(content, filename, mimeType = "application/json") {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getApiErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function Backup() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const [contacts, setContacts] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [projects, setProjects] = useState([]);
  const [resumeMeta, setResumeMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const [importData, setImportData] = useState(null);
  const [importFileName, setImportFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [restoreSections, setRestoreSections] = useState({
    contacts: true,
    experiences: true,
    projects: true,
    resume: true,
  });
  const [restoring, setRestoring] = useState(false);
  const jsonInputRef = useRef(null);

  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);
  const [isPdfDragging, setIsPdfDragging] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [confirmDeletePdfInline, setConfirmDeletePdfInline] = useState(false);
  const [resumeError, setResumeError] = useState("");

  const [confirmAction, setConfirmAction] = useState(null);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const [clearingAll, setClearingAll] = useState(false);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [backupRes, metaRes] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/backup`),
        axios.get(`${API_BASE_URL}/resume/meta`),
      ]);

      if (metaRes.status === "fulfilled" && metaRes.value.data?.success) {
        setResumeMeta(
          metaRes.value.data.exists ? metaRes.value.data.resume : null
        );
      } else {
        setResumeMeta(null);
      }

      if (backupRes.status === "fulfilled" && backupRes.value.data?.success) {
        setContacts(backupRes.value.data.contacts || []);
        setExperiences(backupRes.value.data.experiences || []);
        setProjects(backupRes.value.data.projects || []);
        if (metaRes.status !== "fulfilled") {
          const r = backupRes.value.data.resume;
          setResumeMeta(
            r
              ? {
                  filename: r.filename,
                  size: r.size,
                  updatedAt: r.updatedAt,
                }
              : null
          );
        }
        return;
      }

      if (
        backupRes.status === "rejected" &&
        backupRes.reason?.response?.status !== 404
      ) {
        throw backupRes.reason;
      }

      const [contactRes, expRes, projectRes] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/contact`),
        axios.get(`${API_BASE_URL}/experience`),
        axios.get(`${API_BASE_URL}/project`),
      ]);

      if (contactRes.status === "fulfilled") {
        setContacts(contactRes.value.data?.data || []);
      }

      if (expRes.status === "fulfilled") {
        setExperiences(expRes.value.data?.data || expRes.value.data || []);
      }

      if (projectRes.status === "fulfilled") {
        setProjects(projectRes.value.data?.data || []);
      }
    } catch (error) {
      console.error("Backup fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Load PDF preview from backend API when Resume modal is open
  useEffect(() => {
    if (!isResumeModalOpen) return;

    let active = true;
    let objectUrl = null;

    const loadPreview = async () => {
      if (!resumeMeta) {
        setPdfPreviewUrl(null);
        setLoadingPreview(false);
        return;
      }

      setLoadingPreview(true);
      setResumeError("");
      try {
        const res = await axios.get(`${API_BASE_URL}/resume`, {
          responseType: "blob",
        });
        if (!active) return;
        const pdfBlob = new Blob([res.data], { type: "application/pdf" });
        objectUrl = URL.createObjectURL(pdfBlob);
        setPdfPreviewUrl(objectUrl);
      } catch (err) {
        if (!active) return;
        setPdfPreviewUrl(null);
        setResumeError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load PDF preview from backend."
        );
      } finally {
        if (active) setLoadingPreview(false);
      }
    };

    loadPreview();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isResumeModalOpen, resumeMeta, API_BASE_URL]);

  const closeResumeModal = useCallback(() => {
    setIsResumeModalOpen(false);
    setConfirmDeletePdfInline(false);
    setResumeError("");
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (isClearAllModalOpen && !clearingAll) {
        setIsClearAllModalOpen(false);
        setClearConfirmText("");
      } else if (confirmAction && !restoring) {
        setConfirmAction(null);
      } else if (isResumeModalOpen && !uploadingPdf) {
        closeResumeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isClearAllModalOpen,
    clearingAll,
    confirmAction,
    restoring,
    isResumeModalOpen,
    uploadingPdf,
    closeResumeModal,
  ]);

  const totalRecords =
    contacts.length + experiences.length + projects.length + (resumeMeta ? 1 : 0);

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
          resume = null,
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
            resume: resume ? 1 : 0,
          },
          contacts: c,
          experiences: e,
          projects: p,
          resume,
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
            resume: 0,
          },
          contacts: c,
          experiences: e,
          projects: p,
          resume: null,
        };
      }

      triggerDownload(
        JSON.stringify(payload, null, 2),
        `portfolio-backup-${dateStamp}.json`
      );
    } catch (error) {
      console.error("Backup download failed:", error);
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
            !Array.isArray(parsed.projects) &&
            !parsed.resume)
        ) {
          return;
        }
        setImportData({
          contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
          experiences: Array.isArray(parsed.experiences)
            ? parsed.experiences
            : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          resume:
            parsed.resume && typeof parsed.resume === "object"
              ? parsed.resume
              : null,
        });
        setImportFileName(file.name);
      } catch (err) {
        console.error("Failed to parse JSON file:", err);
      }
    };
    reader.readAsText(file);
  };

  const resetRestoreForm = useCallback(() => {
    setImportData(null);
    setImportFileName("");
    setRestoreSections({
      contacts: true,
      experiences: true,
      projects: true,
      resume: true,
    });
    if (jsonInputRef.current) {
      jsonInputRef.current.value = "";
    }
  }, []);

  const handleFileSelect = (e) => {
    processBackupFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processBackupFile(e.dataTransfer.files?.[0]);
  };

  const requestUploadAndReplace = () => {
    if (!importData) return;

    const selectedNames = [
      restoreSections.contacts && "Contacts",
      restoreSections.experiences && "Experiences",
      restoreSections.projects && "Projects",
      restoreSections.resume && importData.resume && "Resume PDF",
    ].filter(Boolean);

    if (selectedNames.length === 0) {
      return;
    }

    setConfirmAction({
      type: "restore",
      title: "Replace backend data?",
      description: `This will overwrite all existing database records in: ${selectedNames.join(", ")}.`,
      confirmLabel: "Replace Data",
    });
  };

  const executeUploadAndReplace = async () => {
    if (!importData) return;
    setConfirmAction(null);
    setRestoring(true);
    try {
      try {
        const res = await axios.post(`${API_BASE_URL}/backup/restore`, {
          contacts: importData.contacts,
          experiences: importData.experiences,
          projects: importData.projects,
          resume: importData.resume,
          sections: {
            ...restoreSections,
            resume: restoreSections.resume && Boolean(importData.resume),
          },
        });

        if (res.data?.success) {
          resetRestoreForm();
          await fetchAllData();
          return;
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          console.error("Failed to replace backend backup:", err);
          return;
        }
      }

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

      resetRestoreForm();
      await fetchAllData();
    } catch (error) {
      console.error("Backup upload failed:", error);
    } finally {
      setRestoring(false);
    }
  };

  const executeClearAllData = async () => {
    if (clearConfirmText.trim() !== "Delete") return;
    setClearingAll(true);
    try {
      let clearedViaRestore = false;
      try {
        const res = await axios.post(`${API_BASE_URL}/backup/restore`, {
          contacts: [],
          experiences: [],
          projects: [],
          resume: null,
          sections: {
            contacts: true,
            experiences: true,
            projects: true,
            resume: true,
          },
        });
        if (res.data?.success) {
          clearedViaRestore = true;
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          throw err;
        }
      }

      if (!clearedViaRestore) {
        for (const existing of contacts) {
          if (existing?.email) {
            await axios.delete(
              `${API_BASE_URL}/contact/email/${encodeURIComponent(existing.email)}`
            );
          }
        }
        for (const existing of experiences) {
          if (existing?._id) {
            await axios.delete(`${API_BASE_URL}/experience/${existing._id}`);
          } else if (existing?.company) {
            await axios.delete(
              `${API_BASE_URL}/experience/company/${encodeURIComponent(existing.company)}`
            );
          }
        }
        for (const existing of projects) {
          if (existing?._id) {
            await axios.delete(`${API_BASE_URL}/project/${existing._id}`);
          } else if (existing?.title) {
            await axios.delete(
              `${API_BASE_URL}/project/title/${encodeURIComponent(existing.title)}`
            );
          }
        }
        if (resumeMeta) {
          await axios.delete(`${API_BASE_URL}/resume`);
        }
      }

      setIsClearAllModalOpen(false);
      setClearConfirmText("");
      resetRestoreForm();
      await fetchAllData();
    } catch (error) {
      console.error("Clear all data failed:", error);
    } finally {
      setClearingAll(false);
    }
  };

  const handleUploadPdfFile = async (file) => {
    if (!file) return;
    setResumeError("");
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setResumeError("Only PDF files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setResumeError("File size exceeds the 10 MB limit.");
      return;
    }

    setUploadingPdf(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await axios.post(`${API_BASE_URL}/resume`, {
        filename: file.name,
        mimeType: "application/pdf",
        dataBase64,
      });

      if (res.data?.success) {
        setResumeMeta(res.data.resume);
        setConfirmDeletePdfInline(false);
      } else {
        setResumeError(res.data?.message || "Failed to upload PDF.");
      }
    } catch (err) {
      console.error("Resume upload failed:", err);
      setResumeError(
        getApiErrorMessage(err, "Failed to upload PDF to backend database.")
      );
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleDownloadActivePdf = async () => {
    if (!resumeMeta) {
      return;
    }
    setResumeError("");
    try {
      const res = await axios.get(`${API_BASE_URL}/resume`, {
        responseType: "blob",
      });
      const filename = resumeMeta?.filename || "Dhiraj_Patil_Resume.pdf";
      triggerDownload(res.data, filename, "application/pdf");
    } catch (err) {
      console.error("Could not download PDF from backend:", err);
      setResumeError(
        getApiErrorMessage(err, "Could not download PDF from backend.")
      );
    }
  };

  const executeDeleteDbPdf = async () => {
    setResumeError("");
    try {
      await axios.delete(`${API_BASE_URL}/resume`);
      setResumeMeta(null);
      setPdfPreviewUrl(null);
      setConfirmDeletePdfInline(false);
    } catch (err) {
      console.error("Failed to remove database resume:", err);
      setResumeError(
        getApiErrorMessage(err, "Failed to remove database resume.")
      );
    }
  };

  const sectionItems = [
    {
      key: "contacts",
      label: "Contacts",
      count: importData?.contacts.length || 0,
    },
    {
      key: "experiences",
      label: "Experiences",
      count: importData?.experiences.length || 0,
    },
    {
      key: "projects",
      label: "Projects",
      count: importData?.projects.length || 0,
    },
    ...(importData?.resume
      ? [{ key: "resume", label: "Resume PDF", count: 1 }]
      : []),
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/90 py-5 px-4 sm:px-6 lg:px-8 mt-16 flex flex-col justify-center">
      <div className="max-w-7xl w-full mx-auto space-y-4">
        {/* Resume Strip */}
        <div className="w-full text-left bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Resume PDF
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                    resumeMeta
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{resumeMeta ? "Database Active" : "Not Uploaded"}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {loading
                  ? "Checking backend database..."
                  : resumeMeta
                    ? `${resumeMeta.filename} · ${formatBytes(resumeMeta.size)} · Click Manage Resume to view, upload, or delete`
                    : "No PDF stored in backend database yet · Click Manage Resume to upload"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setResumeError("");
                setIsResumeModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 hover:border-slate-900 rounded-lg transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Manage Resume</span>
            </button>
          </div>
        </div>

        {/* Export & Restore Side-by-Side (Single-Screen Layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {/* Export JSON Card */}
          <section className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                  <FileCode2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export · JSON</span>
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {loading ? "Syncing..." : `${totalRecords} items ready`}
                  </span>
                  <button
                    type="button"
                    disabled={loading || totalRecords === 0}
                    onClick={() => {
                      setClearConfirmText("");
                      setIsClearAllModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-600 bg-red-50/70 hover:bg-red-100/80 border border-red-200 rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Data</span>
                  </button>
                </div>
              </div>

              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Download Backup JSON
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Export all backend collections (including your database Resume
                PDF if saved) into one portable <code>.json</code> snapshot.
              </p>

              <div className="grid grid-cols-4 gap-2 mb-4">
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                  <p className="text-[11px] text-slate-500">Contacts</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {loading ? "—" : contacts.length}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                  <p className="text-[11px] text-slate-500">Experiences</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {loading ? "—" : experiences.length}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                  <p className="text-[11px] text-slate-500">Projects</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {loading ? "—" : projects.length}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                  <p className="text-[11px] text-slate-500">PDF</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {loading ? "—" : resumeMeta ? 1 : 0}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadJson}
              disabled={loading || downloading}
              className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium py-2.5 px-4 rounded-lg shadow-xs transition-colors disabled:opacity-60"
            >
              <Download className={`w-4 h-4 ${downloading ? "animate-bounce" : ""}`} />
              <span>
                {downloading ? "Generating Backup..." : "Download Backup (.json)"}
              </span>
            </button>
          </section>

          {/* Restore JSON Card */}
          <section className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                  <Upload className="w-3.5 h-3.5 text-slate-500" />
                  <span>Restore · Replace</span>
                </span>
                {importFileName && (
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80 truncate max-w-[180px]">
                    {importFileName}
                  </span>
                )}
              </div>

              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Upload Backup JSON
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Drop or select a backup <code>.json</code> snapshot to replace
                existing backend data across selected collections.
              </p>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center border border-dashed rounded-xl p-4 cursor-pointer transition-all ${
                  isDragging
                    ? "border-slate-900 bg-slate-100/80"
                    : "border-slate-300 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-50"
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-2">
                  <Upload className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-800 text-center">
                  {importFileName
                    ? `Selected: ${importFileName}`
                    : "Drop backup JSON here or click to browse"}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Accepts portfolio-backup-*.json
                </span>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>

              {importData && (
                <div className="mt-3 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Sections to replace
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                      <AlertTriangle className="w-3 h-3" />
                      <span>Overwrites old data</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {sectionItems.map((sec) => {
                      const checked = restoreSections[sec.key];
                      return (
                        <label
                          key={sec.key}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                            checked
                              ? "bg-white border-slate-400 text-slate-900 shadow-xs"
                              : "bg-slate-100/70 border-slate-200 text-slate-500"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setRestoreSections((prev) => ({
                                  ...prev,
                                  [sec.key]: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                            />
                            <span>{sec.label}</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 tabular-nums text-[11px]">
                            {sec.count}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={requestUploadAndReplace}
                    disabled={restoring}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium py-2 px-4 rounded-lg shadow-xs transition-colors disabled:opacity-60"
                  >
                    <Upload className={`w-4 h-4 ${restoring ? "animate-bounce" : ""}`} />
                    <span>
                      {restoring
                        ? "Replacing Backend Data..."
                        : "Upload & Replace Backend Data"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Resume Popup Modal (Simple Upload, View & Delete) */}
      {isResumeModalOpen && (
        <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4">
          <div
            onClick={() => {
              if (!uploadingPdf) {
                closeResumeModal();
              }
            }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Resume PDF Manager"
            className="relative z-10 w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      Resume PDF
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                        resumeMeta
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{resumeMeta ? "Database Active" : "Not Uploaded"}</span>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={uploadingPdf}
                onClick={closeResumeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 bg-white">
              {/* Current Active Resume Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Active File
                </p>
                {resumeMeta ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {resumeMeta.filename}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatBytes(resumeMeta.size)}
                          {resumeMeta.updatedAt
                            ? ` · Updated ${new Date(resumeMeta.updatedAt).toLocaleString()}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        No PDF in backend database
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Upload a PDF below to store it in MongoDB via API
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Upload / Replace PDF Dropzone */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsPdfDragging(true);
                }}
                onDragLeave={() => setIsPdfDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsPdfDragging(false);
                  handleUploadPdfFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center justify-center border border-dashed rounded-xl p-6 cursor-pointer transition-all ${
                  isPdfDragging
                    ? "border-slate-900 bg-slate-100/80"
                    : "border-slate-300 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-50"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-2.5">
                  <Upload
                    className={`w-4 h-4 ${uploadingPdf ? "animate-bounce" : ""}`}
                  />
                </div>
                <span className="text-sm font-medium text-slate-800 text-center">
                  {uploadingPdf
                    ? "Uploading & replacing PDF..."
                    : resumeMeta
                      ? "Upload new PDF to replace current"
                      : "Drop PDF here or click to upload"}
                </span>
                <span className="text-xs text-slate-400 mt-1">
                  PDF only · Max 10 MB · Replaces older DB PDF
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  disabled={uploadingPdf}
                  onChange={(e) => {
                    handleUploadPdfFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>

              {/* Error Message */}
              {resumeError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span className="break-words">{resumeError}</span>
                </div>
              )}

              {/* Inline Delete Confirmation */}
              {resumeMeta && confirmDeletePdfInline && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-red-800 font-medium">
                    Remove resume PDF from backend database?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePdfInline(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={executeDeleteDbPdf}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer: View, Download & Delete */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
              <div>
                {resumeMeta && !confirmDeletePdfInline && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePdfInline(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 bg-white rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!resumeMeta}
                  onClick={handleDownloadActivePdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>

                {loadingPreview ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg opacity-60"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Loading...</span>
                  </button>
                ) : !pdfPreviewUrl ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg opacity-50 cursor-not-allowed"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View PDF</span>
                  </button>
                ) : (
                  <a
                    href={pdfPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View PDF</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
          <div
            onClick={() => !restoring && setConfirmAction(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={confirmAction.title}
            className="relative z-10 w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border bg-amber-50 border-amber-100 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-900">
                  {confirmAction.title}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {confirmAction.description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={executeUploadAndReplace}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-60"
              >
                <span>{confirmAction.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Clear All Data Confirmation Modal */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
          <div
            onClick={() => {
              if (!clearingAll) {
                setIsClearAllModalOpen(false);
                setClearConfirmText("");
              }
            }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Clear all backend data"
            className="relative z-10 w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border bg-red-50 border-red-100 text-red-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-slate-900">
                  Clear all backend data?
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  This will permanently delete all {totalRecords} stored items
                  across Contacts ({contacts.length}), Experiences (
                  {experiences.length}), Projects ({projects.length}), and
                  Resume PDF ({resumeMeta ? 1 : 0}).
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="clear-all-confirm-input"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Type <span className="font-semibold text-red-600">Delete</span>{" "}
                to confirm
              </label>
              <input
                id="clear-all-confirm-input"
                type="text"
                autoFocus
                disabled={clearingAll}
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    clearConfirmText.trim() === "Delete" &&
                    !clearingAll
                  ) {
                    executeClearAllData();
                  }
                }}
                placeholder="Delete"
                className="w-full px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => {
                  setIsClearAllModalOpen(false);
                  setClearConfirmText("");
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearConfirmText.trim() !== "Delete" || clearingAll}
                onClick={executeClearAllData}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                <span>{clearingAll ? "Deleting..." : "Delete All Data"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
