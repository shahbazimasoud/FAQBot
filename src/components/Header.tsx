import React from "react";
import { User, ClearanceLevel } from "../types";
import { ShieldCheck, Cpu, Database, Activity, Lock, UserCircle, LogOut } from "lucide-react";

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
  const getClearanceBadge = (level: ClearanceLevel) => {
    switch (level) {
      case "Confidential":
        return <span className="bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">به‌کلی سری (Confidential)</span>;
      case "Restricted":
        return <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">محرمانه محدود (Restricted)</span>;
      case "Internal":
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">داخلی سازمان (Internal)</span>;
      default:
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">عمومی (Public)</span>;
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-30 select-none shadow-xs">
      {/* Brand & Organization Title */}
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 font-black text-lg">
          FAQ
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-lg text-slate-900 tracking-tight">سامانه هوشمند دانش سازمانی (FAQBot)</h1>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-mono px-2 py-0.5 rounded-md font-semibold">
              v1.0 Local On-Premise
            </span>
          </div>
          <p className="text-xs text-slate-500">مبتنی بر Ollama، پایگاه برداری Qdrant و RAG ضدتوهم</p>
        </div>
      </div>

      {/* Center Status Indicators */}
      <div className="hidden lg:flex items-center gap-3">
        {localOnlyMode && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-1 rounded-full shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-medium">شبکه محلی امن (Local-Only Air-Gapped)</span>
          </div>
        )}

        <button
          onClick={onOpenDiagnostics}
          className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 text-xs px-3.5 py-1 rounded-full transition cursor-pointer font-medium"
          title="بررسی سلامت زیرسیستم‌ها"
        >
          <Activity className="w-3.5 h-3.5 text-blue-600" />
          <span>پایش وضعیت سرویس‌ها</span>
        </button>
      </div>

      {/* User Switcher & Clearance Level */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          {getClearanceBadge(currentUser.accessLevel)}
        </div>

        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/90 rounded-xl p-1.5 pl-3">
          <div className="w-8 h-8 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-sm">
            {currentUser.username.substring(0, 2).toUpperCase()}
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-slate-800">{currentUser.fullName}</div>
            <div className="text-[10px] text-slate-500">{currentUser.role} • {currentUser.department}</div>
          </div>

          {/* Quick User Simulation Switcher */}
          <select
            value={currentUser.id}
            onChange={(e) => {
              const u = availableUsers.find((x) => x.id === e.target.value);
              if (u) onSelectUser(u);
            }}
            className="bg-white text-slate-700 text-xs border border-slate-300 rounded-lg px-2 py-1 outline-none hover:border-slate-400 focus:border-blue-500 cursor-pointer shadow-2xs font-medium"
            title="تغییر کاربر جهت آزمودن RBAC"
          >
            {availableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.role} - {u.accessLevel})
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};
