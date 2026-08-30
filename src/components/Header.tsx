import React, { useState } from "react";
import { User, ClearanceLevel } from "../types";
import { APP_VERSION, VERSION_HISTORY, LAST_UPDATE_DATE } from "../version";
import {
  Activity,
  Lock,
  ChevronDown,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Info,
  X,
  CheckCircle2,
  GitCommit,
  Layers,
} from "lucide-react";

interface HeaderProps {
  currentUser: User;
  onSelectUser: (user: User) => void;
  availableUsers: User[];
  onOpenDiagnostics: () => void;
  localOnlyMode: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onSelectUser,
  availableUsers,
  onOpenDiagnostics,
  localOnlyMode,
}) => {
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);

  const getClearanceBadge = (level: ClearanceLevel) => {
    switch (level) {
      case "Confidential":
        return (
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
            <ShieldAlert className="w-3 h-3 text-rose-600 shrink-0" />
            <span>به‌کلی سری</span>
          </span>
        );
      case "Restricted":
        return (
          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
            <Lock className="w-3 h-3 text-amber-600 shrink-0" />
            <span>محرمانه</span>
          </span>
        );
      case "Internal":
        return (
          <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
            <ShieldCheck className="w-3 h-3 text-blue-600 shrink-0" />
            <span>سازمانی</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>عمومی</span>
          </span>
        );
    }
  };

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30 select-none shadow-xs">
        {/* Right Side: Brand & Version */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-black text-base shadow-sm shadow-blue-500/20 shrink-0">
            FAQ
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-extrabold text-sm sm:text-base text-slate-900 tracking-tight">
                سامانه دانش سازمانی (FAQBot)
              </h1>
              {/* Clickable Version Badge */}
              <button
                onClick={() => setIsChangelogOpen(true)}
                className="group flex items-center gap-1.5 bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold transition cursor-pointer shadow-2xs"
                title="مشاهده گزارش تغییرات و تاریخچه نسخه‌ها"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>{APP_VERSION}</span>
                <Sparkles className="w-3 h-3 text-blue-500 opacity-0 group-hover:opacity-100 transition" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
              موتور محلی Ollama • پایگاه برداری Qdrant • فناوری استنتاج RAG
            </p>
          </div>
        </div>

        {/* Left Side: Minimal Status Pill & User Capsule */}
        <div className="flex items-center gap-3">
          {/* Quick System Status & Diagnostics Button */}
          <button
            onClick={onOpenDiagnostics}
            className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
            title="بررسی وضعیت سلامت سرور، پایگاه داده برداری و مدل‌ها"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <Activity className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden md:inline font-bold">پایش سرویس‌ها</span>
          </button>

          {/* Unified Compact User & Role Switcher */}
          <div className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/90 rounded-xl p-1.5 pr-2.5 pl-2 transition shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs shrink-0">
              {currentUser.username.substring(0, 2).toUpperCase()}
            </div>

            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800 leading-tight">
                {currentUser.fullName}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                {currentUser.department}
              </div>
            </div>

            <div className="hidden lg:block shrink-0">
              {getClearanceBadge(currentUser.accessLevel)}
            </div>

            {/* Quick Switch Dropdown */}
            <div className="relative border-r border-slate-200 pr-1.5">
              <select
                value={currentUser.id}
                onChange={(e) => {
                  const u = availableUsers.find((x) => x.id === e.target.value);
                  if (u) onSelectUser(u);
                }}
                className="appearance-none bg-white text-slate-700 text-xs font-bold border border-slate-200 hover:border-slate-300 rounded-lg py-1 pl-6 pr-2 outline-none cursor-pointer shadow-2xs transition"
                title="تغییر نقش فعال جهت شبیه‌سازی RBAC"
              >
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} ({u.role})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>
      </header>

      {/* Changelog & Version History Modal */}
      {isChangelogOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                  <GitCommit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-slate-900 font-extrabold text-base flex items-center gap-2">
                    <span>تاریخچه نسخه‌ها و گزارش تغییرات سامانه</span>
                    <span className="bg-blue-50 text-blue-700 border border-blue-200 text-xs font-mono px-2 py-0.5 rounded-md font-bold">
                      {APP_VERSION}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    آخرین به‌روزرسانی: {LAST_UPDATE_DATE}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsChangelogOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content / Timeline */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {VERSION_HISTORY.map((rel, idx) => (
                <div key={rel.version} className="relative pr-6 border-r-2 border-blue-200 space-y-2">
                  <span className={`absolute -right-[7px] top-0 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                    idx === 0 ? "bg-blue-600 ring-4 ring-blue-100" : "bg-slate-300"
                  }`}></span>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                        {rel.version}
                      </span>
                      <span className="font-bold text-slate-800 text-xs">{rel.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">{rel.date}</span>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70 space-y-1.5">
                    {rel.changes.map((ch, cIdx) => (
                      <div key={cIdx} className="flex items-start gap-2 text-slate-600 leading-relaxed font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{ch}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>سامانه هوشمند مدیریت دانش سازمانی FAQBot</span>
              </div>
              <button
                onClick={() => setIsChangelogOpen(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-xs"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
