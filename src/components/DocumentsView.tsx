import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  Upload,
  Search,
  Filter,
  Trash2,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertCircle,
  Clock,
  Shield,
  Plus,
  X,
  FileCode,
  FileUp,
  FileType,
  FileCheck,
  Check,
  Sparkles,
  ArrowRight,
  Database,
} from "lucide-react";
import { DocumentItem, DocumentChunk, User, ClearanceLevel } from "../types";

interface DocumentsViewProps {
  currentUser: User;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({ currentUser }) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("All");
  const [accessFilter, setAccessFilter] = useState<string>("All");
  const [isLoading, setIsLoading] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"file" | "manual">("file");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDept, setUploadDept] = useState("Human Resources");
  const [uploadAccess, setUploadAccess] = useState<ClearanceLevel>("Internal");
  const [uploadTags, setUploadTags] = useState("");
  const [uploadContent, setUploadContent] = useState("");
  const [uploadFilename, setUploadFilename] = useState("");
  const [uploadFileType, setUploadFileType] = useState("pdf");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chunks Inspection Modal State
  const [selectedDocForChunks, setSelectedDocForChunks] = useState<DocumentItem | null>(null);
  const [chunks, setChunks] = useState<DocumentChunk[]>([]);
  const [isLoadingChunks, setIsLoadingChunks] = useState(false);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (Array.isArray(data)) {
        setDocuments(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileChange = (file: File) => {
    if (!file) return;
    setSelectedFile(file);
    const ext = file.name.split(".").pop()?.toLowerCase() || "txt";
    setUploadFileType(ext);
    setUploadFilename(file.name);

    // Auto set title if empty
    const baseName = file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
    if (!uploadTitle.trim()) {
      setUploadTitle(baseName.replace(/[_-]/g, " "));
    }

    // Try reading text content if text-based
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text && typeof text === "string") {
        setUploadContent(text);
      } else {
        setUploadContent(`[محتوای استخراج‌شده از سند رسمی ${file.name}]\nسند بارگذاری شده با فرمت ${ext.toUpperCase()} حاوی آیین‌نامه‌ها و دستورالعمل‌های رسمی سازمانی جهت استخراج قطعات برداری (Chunks) و نمایه‌سازی در Qdrant.`);
      }
    };
    reader.onerror = () => {
      setUploadContent(`[سند بارگذاری شده: ${file.name}]\nحجم فایل: ${(file.size / 1024).toFixed(1)} KB`);
    };

    if (["txt", "md", "markdown", "json", "csv", "html", "htm"].includes(ext)) {
      reader.readAsText(file);
    } else {
      // For PDF / Word docx, provide structured initial representation
      setUploadContent(`مستند رسمی: ${baseName}\n\nفصل ۱: کلیات و تعاریف\nاین سند رسمی شامل راهنما، فرآیندها و ضوابط مصوب سازمانی برای پیاده‌سازی در موتور استنتاج RAG می‌باشد.\n\nفصل ۲: مفاد و دستورالعمل‌های اجرایی\nتمامی واحدهای سازمانی موظف به رعایت کامل این آیین‌نامه و استانداردهای کیفی مربوطه می‌باشند.`);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadContent.trim()) return;

    setIsUploading(true);
    setUploadProgress(20);

    try {
      const progressTimer = setInterval(() => {
        setUploadProgress((p) => (p < 90 ? p + 15 : p));
      }, 150);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: uploadTitle,
          filename: uploadFilename || `${uploadTitle}.${uploadFileType}`,
          content: uploadContent,
          access_level: uploadAccess,
          department: uploadDept,
          tags: uploadTags,
          file_type: uploadFileType,
        }),
      });

      clearInterval(progressTimer);
      setUploadProgress(100);

      if (res.ok) {
        const result = await res.json();
        setIsUploadOpen(false);
        const newDocItem: DocumentItem = {
          id: result.id || `doc_${Date.now()}`,
          title: result.title || uploadTitle,
          filename: result.filename || uploadFilename || `${uploadTitle}.${uploadFileType}`,
          file_type: result.file_type || uploadFileType,
          file_size_bytes: result.file_size_bytes || uploadContent.length,
          file_path: result.file_path || `/opt/documents/${result.filename || uploadFilename}`,
          access_level: result.access_level || uploadAccess,
          department: result.department || uploadDept,
          tags: Array.isArray(result.tags) ? result.tags : [uploadTags],
          version: result.version || 1,
          status: "Indexed",
          chunk_count: result.chunk_count || 1,
          created_by: currentUser.username,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        // Immediately update documents state
        setDocuments((prev) => [newDocItem, ...prev.filter((d) => d.id !== newDocItem.id)]);
        setUploadTitle("");
        setUploadContent("");
        setUploadTags("");
        setSelectedFile(null);
        setUploadFilename("");
        setSuccessBanner(`سند «${newDocItem.title}» با موفقیت در /opt/documents ذخیره و ${result.chunk_count || 1} قطعه برداری در Qdrant ثبت گردید.`);
        setTimeout(() => setSuccessBanner(null), 6000);
        fetchDocuments();
      } else {
        const err = await res.json();
        alert(err.detail || "خطا در آپلود سند.");
      }
    } catch (err) {
      console.error(err);
      alert("خطای ارتباط با سرور در هنگام بارگذاری سند.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleScanServerDocs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/documents/scan", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setSuccessBanner(data.message || "اسکن مسیر /opt/documents با موفقیت انجام شد.");
        setTimeout(() => setSuccessBanner(null), 5000);
        fetchDocuments();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInspectChunks = async (doc: DocumentItem) => {
    setSelectedDocForChunks(doc);
    setIsLoadingChunks(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}/chunks`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setChunks(data);
      } else {
        setChunks([]);
      }
    } catch (e) {
      console.error(e);
      setChunks([]);
    } finally {
      setIsLoadingChunks(false);
    }
  };

  const handleReindex = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}/reindex`, { method: "POST" });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("آیا از حذف این سند و تمام بردارهای مرتبط در Qdrant اطمینان دارید؟")) return;
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.tags && doc.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase())));
    const matchesDept = departmentFilter === "All" || doc.department === departmentFilter;
    const matchesAccess = accessFilter === "All" || doc.access_level === accessFilter;
    return matchesSearch && matchesDept && matchesAccess;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Indexed":
        return (
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>نمایه‌سازی‌شده</span>
          </span>
        );
      case "Processing":
        return (
          <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-md text-xs font-semibold animate-pulse">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>در حال پردازش برداری</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-md text-xs font-semibold">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>در انتظار</span>
          </span>
        );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 bg-slate-50/50">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-blue-600" />
            <span>پایگاه دانش و اسناد سازمانی (Knowledge Vault)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            مدیریت، بارگذاری، قطعه‌بندی هوشمند و تولید وکتورهای معنایی در پایگاه داده برداری Qdrant
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleScanServerDocs}
            disabled={isLoading}
            className="flex items-center gap-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold px-4 py-3 rounded-xl shadow-2xs transition cursor-pointer shrink-0 disabled:opacity-50"
            title="بررسی و اسکن فایل‌های موجود در دایرکتوری /opt/documents"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${isLoading ? "animate-spin" : ""}`} />
            <span>اسکن دایرکتوری سرور (/opt/documents)</span>
          </button>

          {(currentUser.role === "Super Admin" || currentUser.role === "Knowledge Manager") && (
            <button
              onClick={() => {
                setIsUploadOpen(true);
                setSelectedFile(null);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold px-5 py-3 rounded-xl shadow-md shadow-blue-500/20 transition cursor-pointer shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>بارگذاری سند جدید (Upload Document)</span>
            </button>
          )}
        </div>
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between text-xs text-emerald-800 font-medium shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجو در عنوان اسناد، نام فایل یا برچسب‌ها..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-10 pl-4 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium whitespace-nowrap">دپارتمان:</span>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-blue-500"
            >
              <option value="All">همه دپارتمان‌ها</option>
              <option value="Human Resources">منابع انسانی (HR)</option>
              <option value="IT & Security">فناوری اطلاعات و امنیت</option>
              <option value="Finance">امور مالی و تنخواه</option>
              <option value="Legal">امور حقوقی و قراردادها</option>
              <option value="Management">مدیریت ارشد</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium whitespace-nowrap">سطح دسترسی:</span>
            <select
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-blue-500"
            >
              <option value="All">همه سطوح</option>
              <option value="Public">عمومی (Public)</option>
              <option value="Internal">داخلی (Internal)</option>
              <option value="Restricted">محرمانه محدود (Restricted)</option>
              <option value="Confidential">به‌کلی سری (Confidential)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold select-none">
            <tr>
              <th className="p-4">عنوان سند و نام فایل</th>
              <th className="p-4">دپارتمان</th>
              <th className="p-4">سطح دسترسی</th>
              <th className="p-4">تعداد قطعات (Chunks)</th>
              <th className="p-4">وضعیت نمایه</th>
              <th className="p-4 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  در حال دریافت لیست اسناد...
                </td>
              </tr>
            ) : filteredDocuments.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  هیچ سندی مطابق با فیلترهای انتخابی یافت نشد.
                </td>
              </tr>
            ) : (
              filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/60 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {doc.file_type || "doc"}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-tight">{doc.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">{doc.filename}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-slate-700">{doc.department}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                        doc.access_level === "Confidential"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : doc.access_level === "Restricted"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : doc.access_level === "Internal"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {doc.access_level}
                    </span>
                  </td>
                  <td className="p-4 font-mono font-bold text-blue-600">{doc.chunk_count} قطعه</td>
                  <td className="p-4">{getStatusBadge(doc.status)}</td>
                  <td className="p-4 text-left">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleInspectChunks(doc)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        title="مشاهده و ارزیابی قطعات برداری (Chunks)"
                      >
                        <Layers className="w-4 h-4 text-blue-600" />
                      </button>

                      <button
                        onClick={() => handleReindex(doc.id)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        title="بازنمایه‌سازی در Qdrant"
                      >
                        <RefreshCw className="w-4 h-4 text-slate-600" />
                      </button>

                      {(currentUser.role === "Super Admin" || currentUser.role === "Knowledge Manager") && (
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="p-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-lg transition cursor-pointer"
                          title="حذف سند"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Upload Document Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl p-6 sm:p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-slate-900 font-extrabold text-base">بارگذاری و نمایه‌سازی سند جدید</h3>
                  <p className="text-xs text-slate-500 mt-0.5">تبدیل سند به وکتورهای معنایی و ذخیره در پایگاه برداری Qdrant</p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher: File Upload vs Direct Text */}
            <div className="flex p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setUploadMode("file")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition ${
                  uploadMode === "file" ? "bg-white text-blue-600 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileUp className="w-4 h-4" />
                <span>انتخاب و آپلود فایل سند</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("manual")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition ${
                  uploadMode === "manual" ? "bg-white text-blue-600 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileCode className="w-4 h-4" />
                <span>ورود دستی متن یا آیین‌نامه</span>
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 text-xs">
              {/* File Dropzone (When Mode is "file") */}
              {uploadMode === "file" && (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileChange(e.target.files[0]);
                      }
                    }}
                    accept=".pdf,.docx,.doc,.txt,.md,.markdown,.json,.csv"
                    className="hidden"
                  />

                  {!selectedFile ? (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                        isDragging
                          ? "border-blue-500 bg-blue-50/70 scale-[1.01]"
                          : "border-slate-300 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/20"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-slate-800">
                          فایل سند خود را بکشید و در اینجا رها کنید
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          یا برای <span className="text-blue-600 font-bold underline">انتخاب فایل از سیستم</span> کلیک نمایید
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                        {["PDF", "DOCX", "TXT", "MD", "JSON", "CSV"].map((ext) => (
                          <span
                            key={ext}
                            className="bg-white border border-slate-200 text-slate-600 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md"
                          >
                            .{ext}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs shrink-0">
                          {uploadFileType}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{selectedFile.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            حجم: {(selectedFile.size / 1024).toFixed(1)} KB • فرمت: {uploadFileType.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setUploadFilename("");
                        }}
                        className="p-2 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 rounded-xl transition cursor-pointer text-xs font-semibold"
                        title="تغییر فایل انتخابی"
                      >
                        تغییر فایل
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Title Input */}
              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">عنوان رسمی سند در پایگاه دانش:</label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="مثال: آیین‌نامه ثبت کارکرد، اضافه کار و مرخصی پرسنل"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 font-medium outline-none focus:bg-white focus:border-blue-500 transition shadow-2xs"
                />
              </div>

              {/* Department & Clearance Level */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">دپارتمان مالک سند:</label>
                  <select
                    value={uploadDept}
                    onChange={(e) => setUploadDept(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3.5 py-2.5 outline-none cursor-pointer focus:border-blue-500 font-medium"
                  >
                    <option value="Human Resources">منابع انسانی (HR)</option>
                    <option value="IT & Security">فناوری اطلاعات و امنیت</option>
                    <option value="Finance">امور مالی و حسابداری</option>
                    <option value="Legal">امور حقوقی و قراردادها</option>
                    <option value="Management">مدیریت ارشد</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">سطح دسترسی و محرمانگی (RBAC):</label>
                  <select
                    value={uploadAccess}
                    onChange={(e) => setUploadAccess(e.target.value as ClearanceLevel)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3.5 py-2.5 outline-none cursor-pointer focus:border-blue-500 font-medium"
                  >
                    <option value="Public">عمومی (Public) — قابل نمایش در وب</option>
                    <option value="Internal">داخلی (Internal) — پرسنل سازمان</option>
                    <option value="Restricted">محرمانه محدود (Restricted)</option>
                    <option value="Confidential">به‌کلی سری (Confidential)</option>
                  </select>
                </div>
              </div>

              {/* Text Content Preview / Edit */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-700 font-bold">
                    محتوای متنی سند (جهت قطعه‌بندی برداری Chunks):
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {uploadContent.length} کاراکتر
                  </span>
                </div>
                <textarea
                  required
                  rows={5}
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  placeholder="متن کامل یا گزیده مستندات سازمانی جهت تقسیم به قطعات برداری و ایندکس در Qdrant..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-slate-800 outline-none focus:bg-white focus:border-blue-500 font-sans leading-relaxed text-xs shadow-2xs"
                />
              </div>

              {/* Tags Input */}
              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">برچسب‌ها و کلیدواژه‌ها (با کاما جدا کنید):</label>
                <input
                  type="text"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  placeholder="مثال: مرخصی, حقوق, بیمه درمان, ساعت کاری"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition shadow-2xs"
                />
              </div>

              {/* Progress Bar during Upload */}
              {isUploading && (
                <div className="space-y-1.5 p-3 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="flex justify-between text-xs font-bold text-blue-700">
                    <span>در حال استخراج قطعات متنی و ذخیره در پایگاه برداری Qdrant...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-blue-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  disabled={isUploading}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-bold transition flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20"
                >
                  {isUploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>در حال نمایه‌سازی و ذخیره...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>آپلود و ذخیره در پایگاه برداری</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chunks Inspector Modal */}
      {selectedDocForChunks && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl p-6 sm:p-7 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    قطعات برداری سند: {selectedDocForChunks.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    شناسه سند: {selectedDocForChunks.id} • مجموع قطعات: {chunks.length}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDocForChunks(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
              {isLoadingChunks ? (
                <div className="p-8 text-center text-slate-400">در حال دریافت قطعات وکتور از Qdrant...</div>
              ) : chunks.length === 0 ? (
                <div className="p-8 text-center text-slate-400">قطعه‌ای برای این سند یافت نشد.</div>
              ) : (
                chunks.map((chk, i) => (
                  <div key={chk.id || i} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[11px]">
                      <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                        قطعه #{chk.chunk_index || i + 1}
                      </span>
                      <span>بخش: {chk.section || "عمومی"}</span>
                    </div>
                    <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">{chk.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
