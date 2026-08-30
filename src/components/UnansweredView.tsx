import React, { useState, useEffect } from "react";
import {
  HelpCircle,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  PlusCircle,
  FilePlus,
  Filter,
  Info,
  Layers,
  Sparkles,
} from "lucide-react";
import { UnansweredQuestion, User } from "../types";

interface UnansweredViewProps {
  currentUser: User;
  onOpenUploadDocument?: () => void;
}

export const UnansweredView: React.FC<UnansweredViewProps> = ({ currentUser, onOpenUploadDocument }) => {
  const [questions, setQuestions] = useState<UnansweredQuestion[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const fetchUnanswered = async () => {
    try {
      const res = await fetch("/api/unanswered");
      const data = await res.json();
      if (Array.isArray(data)) {
        setQuestions(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUnanswered();
  }, []);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/unanswered/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchUnanswered();
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = questions.filter((q) => statusFilter === "All" || q.status === statusFilter);

  const getStatusBadge = (st: UnansweredQuestion["status"]) => {
    switch (st) {
      case "Resolved":
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">پاسخ‌داده‌شده و حل‌شده</span>;
      case "Reviewed":
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">بررسی‌شده</span>;
      case "Ignored":
        return <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">نادیده‌گرفته‌شده</span>;
      default:
        return <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">جدید (نیازمند سند)</span>;
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">صف بررسی پرسش‌های بی‌پاسخ (Unanswered Queue)</h2>
          <p className="text-xs text-slate-500">
            پرسش‌هایی که به دلیل عدم وجود سند معتبر با امتناع مواجه شده‌اند به همراه علت امتناع جهت غنی‌سازی و بارگذاری اسناد تکمیلی
          </p>
        </div>

        <div className="flex items-center gap-3">
          {onOpenUploadDocument && (
            <button
              onClick={onOpenUploadDocument}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-2xs cursor-pointer"
            >
              <FilePlus className="w-4 h-4" />
              <span>بارگذاری سند برای این پرسش‌ها</span>
            </button>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-300 text-slate-700 text-xs rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium shadow-2xs"
          >
            <option value="All">تمامی وضعیت‌ها</option>
            <option value="New">جدید (New)</option>
            <option value="Reviewed">بررسی‌شده (Reviewed)</option>
            <option value="Resolved">حل‌شده (Resolved)</option>
            <option value="Ignored">نادیده‌گرفته‌شده (Ignored)</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="p-4 font-semibold">متن پرسش مطرح‌شده</th>
              <th className="p-4 font-semibold">دلیل عدم پاسخ‌گویی (Refusal Reason)</th>
              <th className="p-4 font-semibold">کاربر / کانال</th>
              <th className="p-4 font-semibold">بیشترین شباهت</th>
              <th className="p-4 font-semibold">وضعیت</th>
              <th className="p-4 font-semibold text-left">اقدام مدیر دانش</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  هیچ موردی در این وضعیت ثبت نشده است.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4 max-w-xs">
                    <div className="font-bold text-slate-900 leading-relaxed">{item.question}</div>
                    <div className="flex items-center gap-2 mt-1">
                      {item.category && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">
                          {item.category}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(item.created_at).toLocaleString("fa-IR")}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 max-w-sm">
                    <div className="flex items-start gap-2 bg-amber-50/70 border border-amber-200/80 text-amber-900 p-2.5 rounded-xl text-[11px] leading-relaxed">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{item.refusal_reason || "عدم وجود مستند مرتبط با این موضوع در پایگاه داده اسناد"}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-slate-600">{item.user_identifier}</td>
                  <td className="p-4">
                    <span className="font-mono text-amber-600 font-bold">
                      {(item.confidence_score * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="p-4">{getStatusBadge(item.status)}</td>
                  <td className="p-4 text-left">
                    <div className="flex items-center justify-end gap-2">
                      {item.status !== "Resolved" && (
                        <button
                          onClick={() => handleUpdateStatus(item.id, "Resolved")}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 rounded-lg transition font-medium text-[11px] cursor-pointer"
                        >
                          ثبت به عنوان حل‌شده
                        </button>
                      )}
                      {item.status === "New" && (
                        <button
                          onClick={() => handleUpdateStatus(item.id, "Reviewed")}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded-lg transition font-medium text-[11px] cursor-pointer"
                        >
                          بررسی شد
                        </button>
                      )}
                      {item.status !== "Ignored" && (
                        <button
                          onClick={() => handleUpdateStatus(item.id, "Ignored")}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition font-medium text-[11px] cursor-pointer"
                        >
                          رد کردن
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
    </div>
  );
};
