import React from "react";
import {
  MessageSquare,
  FileText,
  Cpu,
  Users,
  Sliders,
  BarChart3,
  HelpCircle,
  ShieldAlert,
  FlaskConical,
  Code2,
  Lock,
} from "lucide-react";
import { SystemRole } from "../types";

export type NavTab =
  | "chat"
  | "documents"
  | "providers"
  | "users"
  | "settings"
  | "analytics"
  | "unanswered"
  | "audit"
  | "eval"
  | "widget";

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userRole: SystemRole;
  unansweredCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  userRole,
  unansweredCount,
}) => {
  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    roles?: SystemRole[];
  }> = [
    { id: "chat", label: "گفتگو و RAG مستند", icon: MessageSquare },
    { id: "documents", label: "پایگاه دانش و اسناد", icon: FileText },
    { id: "providers", label: "موتور هوش مصنوعی و Ollama", icon: Cpu, roles: ["Super Admin", "AI Manager"] },
    { id: "users", label: "کاربران و سطوح دسترسی", icon: Users, roles: ["Super Admin", "Auditor"] },
    { id: "settings", label: "تنظیمات RAG و ضدتوهم", icon: Sliders, roles: ["Super Admin", "AI Manager"] },
    { id: "analytics", label: "داشبورد و آمار تحلیلی", icon: BarChart3 },
    { id: "unanswered", label: "پرسش‌های بی‌پاسخ", icon: HelpCircle, badge: unansweredCount },
    { id: "eval", label: "ارزیابی و بنچمارک ضدتوهم", icon: FlaskConical, roles: ["Super Admin", "AI Manager"] },
    { id: "audit", label: "لاگ‌های امنیتی و رویدادها", icon: ShieldAlert, roles: ["Super Admin", "Auditor"] },
    { id: "widget", label: "ویجت سازمانی و اسکریپت", icon: Code2 },
  ];

  return (
    <aside className="w-64 bg-white border-l border-slate-200/80 flex flex-col justify-between p-3 select-none shadow-2xs">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          بخش‌های مدیریت سامانه
        </div>

        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          const isAllowed = !item.roles || item.roles.includes(userRole);
          const Icon = item.icon;

          if (!isAllowed) {
            return (
              <div
                key={item.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-slate-400 text-xs cursor-not-allowed opacity-60"
                title="عدم کفایت سطح دسترسی RBAC"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-slate-400" />
                  <span>{item.label}</span>
                </div>
                <Lock className="w-3 h-3 text-slate-400" />
              </div>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                isActive
                  ? "bg-blue-50 text-blue-700 border border-blue-200/90 font-semibold shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* System Local Environment Info */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1.5 text-slate-600">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">موتور برداری:</span>
          <span className="text-blue-600 font-mono font-semibold">Qdrant v1.12</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">مدل پیش‌فرض:</span>
          <span className="text-emerald-700 font-mono font-semibold">Ollama (Qwen 2.5)</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">موتور امبدینگ:</span>
          <span className="text-slate-700 font-mono font-semibold">nomic-embed-text</span>
        </div>
      </div>
    </aside>
  );
};
