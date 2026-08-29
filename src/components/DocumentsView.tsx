import React, { useState, useEffect } from "react";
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

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDept, setUploadDept] = useState("Human Resources");
  const [uploadAccess, setUploadAccess] = useState<ClearanceLevel>("Internal");
  const [uploadTags, setUploadTags] = useState("");
  const [uploadContent, setUploadContent] = useState("");
  const [uploadFilename, setUploadFilename] = useState("");
  const [uploadFileType, setUploadFileType] = useState("pdf");
  const [isUploading, setIsUploading] = useState(false);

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

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadContent.trim()) return;

    setIsUploading(true);
    try {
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

      if (res.ok) {
        setIsUploadOpen(false);
        setUploadTitle("");
        setUploadContent("");
        setUploadTags("");
        fetchDocuments();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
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
      await fetch(`/api/documents/${docId}/reindex`, { method: "POST" });
      fetchDocuments();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("آیا از حذف این سند و تمامی قطعات برداری آن اطمینان دارید؟")) return;
    try {
      await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      fetchDocuments();
    } catch (e) {
      console.error(e);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchDept = departmentFilter === "All" || doc.department === departmentFilter;
    const matchAccess = accessFilter === "All" || doc.access_level === accessFilter;

    return matchSearch && matchDept && matchAccess;
  });

  const getStatusBadge = (status: DocumentItem["status"]) => {
    switch (status) {
      case "Indexed":
        return (
          <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-medium">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>نمایه‌شده (Indexed)</span>
          </span>
        );
      case "Processing":
        return (
          <span className="flex items-center gap-1 text-blue-700 bg-blue-50 border border-blue-200 text-xs px-2.5 py-0.5 rounded-full animate-pulse font-medium">
            <Clock className="w-3 h-3 text-blue-600" />
            <span>در حال پردازش</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-red-700 bg-red-50 border border-red-200 text-xs px-2.5 py-0.5 rounded-full font-medium">
            <AlertCircle className="w-3 h-3 text-red-600" />
            <span>خطا</span>
          </span>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 p-6 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">پایگاه دانش و اسناد سازمانی</h2>
          <p className="text-xs text-slate-500">
            مدیریت، نمایه‌سازی برداری در Qdrant و تعریف سطوح دسترسی RBAC برای اسناد رسمی
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDocuments}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-800 transition cursor-pointer shadow-2xs"
            title="بروزرسانی لیست"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-blue-600" : ""}`} />
          </button>

          {(currentUser.role === "Super Admin" || currentUser.role === "Knowledge Manager") && (
            <button
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>بارگذاری سند جدید</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجو در عنوان، نام فایل یا برچسب‌ها..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pr-10 pl-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-blue-500 transition shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">دپارتمان:</span>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium"
            >
              <option value="All">تمامی بخش‌ها</option>
              <option value="Human Resources">منابع انسانی (HR)</option>
              <option value="IT & Security">فناوری اطلاعات و امنیت</option>
              <option value="Finance">امور مالی و حسابداری</option>
              <option value="Management">مدیریت ارشد</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">سطح محرمانگی:</span>
            <select
              value={accessFilter}
              onChange={(e) => setAccessFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium"
            >
              <option value="All">تمامی سطوح</option>
              <option value="Public">عمومی (Public)</option>
              <option value="Internal">داخلی (Internal)</option>
              <option value="Restricted">محرمانه محدود (Restricted)</option>
              <option value="Confidential">به‌کلی سری (Confidential)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Documents Grid Table */}
      <div className="flex-1 overflow-y-auto bg-white border border-slate-200/90 rounded-2xl shadow-xs">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="p-4 font-semibold">عنوان سند و نام فایل</th>
              <th className="p-4 font-semibold">دپارتمان</th>
              <th className="p-4 font-semibold">سطح دسترسی (Clearance)</th>
              <th className="p-4 font-semibold">تعداد قطعات (Chunks)</th>
              <th className="p-4 font-semibold">وضعیت نمایه</th>
              <th className="p-4 font-semibold text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredDocs.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  هیچ سندی با معیارهای انتخابی یافت نشد.
                </td>
              </tr>
            ) : (
              filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0 shadow-2xs">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 max-w-md truncate">{doc.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                          <span>{doc.filename}</span>
                          <span>•</span>
                          <span>{(doc.file_size_bytes / 1024).toFixed(1)} KB</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{doc.department}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${
                        doc.access_level === "Confidential"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : doc.access_level === "Restricted"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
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
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        title="مشاهده و ارزیابی قطعات برداری (Chunks)"
                      >
                        <Layers className="w-4 h-4 text-blue-600" />
                      </button>

                      <button
                        onClick={() => handleReindex(doc.id)}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        title="بازنمایه‌سازی در Qdrant"
                      >
                        <RefreshCw className="w-4 h-4 text-slate-600" />
                      </button>

                      {(currentUser.role === "Super Admin" || currentUser.role === "Knowledge Manager") && (
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-lg transition cursor-pointer"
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
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Upload className="w-4 h-4 text-blue-600" />
                <span>بارگذاری و نمایه‌سازی سند در پایگاه دانش</span>
              </div>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 mb-1 font-medium">عنوان رسمی سند:</label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="مثال: دستورالعمل ثبت کارکرد و مرخصی سال ۱۴۰۵"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">دپارتمان مربوطه:</label>
                  <select
                    value={uploadDept}
                    onChange={(e) => setUploadDept(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3 py-2.5 outline-none cursor-pointer focus:border-blue-500"
                  >
                    <option value="Human Resources">منابع انسانی (HR)</option>
                    <option value="IT & Security">فناوری اطلاعات و امنیت</option>
                    <option value="Finance">امور مالی و حسابداری</option>
                    <option value="Legal">امور حقوقی و قراردادها</option>
                    <option value="Management">مدیریت ارشد</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-medium">سطح محرمانگی (RBAC):</label>
                  <select
                    value={uploadAccess}
                    onChange={(e) => setUploadAccess(e.target.value as ClearanceLevel)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-3 py-2.5 outline-none cursor-pointer focus:border-blue-500"
                  >
                    <option value="Public">عمومی (Public) — قابل نمایش در وب</option>
                    <option value="Internal">داخلی (Internal) — پرسنل سازمان</option>
                    <option value="Restricted">محرمانه محدود (Restricted)</option>
                    <option value="Confidential">به‌کلی سری (Confidential)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1 font-medium">نوع فایل:</label>
                <div className="flex gap-2">
                  {["pdf", "docx", "md", "txt"].map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => setUploadFileType(ft)}
                      className={`px-3 py-1.5 rounded-lg uppercase font-mono font-bold text-[11px] transition ${
                        uploadFileType === ft
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {ft}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1 font-medium">
                  محتوای متنی سند (جهت قطعه‌بندی و استخراج بردارها):
                </label>
                <textarea
                  required
                  rows={6}
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  placeholder="متن کامل آیین‌نامه یا مستند سازمانی را در اینجا وارد یا جای‌گذاری نمایید..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:bg-white focus:border-blue-500 font-sans leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1 font-medium">برچسب‌ها (با کاما جدا کنید):</label>
                <input
                  type="text"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  placeholder="مثال: مرخصی, بیمه, ساعت کاری"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  {isUploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>در حال نمایه‌سازی...</span>
                    </>
                  ) : (
                    <span>شروع نمایه‌سازی در Qdrant</span>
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
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[85vh] p-6 flex flex-col justify-between shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>بررسی قطعات برداری (Chunks): {selectedDocForChunks.title}</span>
              </div>
              <button
                onClick={() => setSelectedDocForChunks(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {isLoadingChunks ? (
                <div className="p-8 text-center text-slate-500 text-xs">در حال بارگذاری قطعات...</div>
              ) : chunks.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">هیچ قطعه‌ای استخراج نشده است.</div>
              ) : (
                chunks.map((chk) => (
                  <div key={chk.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-200 pb-1.5">
                      <span className="font-mono text-blue-600 font-bold">قطعه #{chk.chunk_index}</span>
                      <div className="flex items-center gap-3">
                        {chk.page_number && <span>صفحه: {chk.page_number}</span>}
                        {chk.section && <span className="text-slate-700 font-medium">بخش: {chk.section}</span>}
                      </div>
                    </div>
                    <div className="text-slate-700 leading-relaxed whitespace-pre-wrap">{chk.text}</div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-right">
              <button
                onClick={() => setSelectedDocForChunks(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
