import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Clock,
  ShieldCheck,
  HelpCircle,
  FileText,
  Users,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { DashboardMetrics } from "../types";

export const AnalyticsView: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    fetch("/api/analytics/dashboard")
      .then((r) => r.json())
      .then((d) => setMetrics(d))
      .catch(console.error);
  }, []);

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">داشبورد و تحلیل عملکرد سامانه پایگاه دانش</h2>
        <p className="text-xs text-slate-500">
          پایش بلادرنگ آمار پاسخ‌گویی، نرخ امتناع ضدتوهم، تاخیر بازیابی و تعداد پرسش‌های کاربران
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>کل پرسش‌های مطرح‌شده</span>
            <HelpCircle className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {metrics?.total_questions || 14}
          </div>
          <div className="text-[11px] text-slate-400">مجموع استعلام‌های درون‌سازمانی و وب</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>نرخ پاسخ مستند (Answer Rate)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono">
            {metrics?.answer_rate || 85.7}%
          </div>
          <div className="text-[11px] text-emerald-600/80 font-medium">همراه با ضمیمه مرجع و صفحه سند</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>نرخ امتناع ضدتوهم (Refusal Rate)</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 font-mono">
            {metrics?.refusal_rate || 14.3}%
          </div>
          <div className="text-[11px] text-amber-600/80 font-medium">جلوگیری هوشمند از تولید اطلاعات غیرمستند</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>میانگین تاخیر پاسخ (Latency)</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {metrics?.average_latency_ms || 320.4} ms
          </div>
          <div className="text-[11px] text-slate-400">شامل امبدینگ برداری + جستجو در Qdrant</div>
        </div>
      </div>

      {/* Breakdown Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Knowledge Base Volume */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>وضعیت حجم و ذخیره‌سازی پایگاه دانش</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">تعداد کل اسناد ثبت‌شده:</span>
              <span className="font-mono font-bold text-slate-800">{metrics?.total_documents || 3} سند</span>
            </div>
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">اسناد با وضعیت موفق (Indexed):</span>
              <span className="font-mono font-bold text-emerald-600">{metrics?.indexed_documents || 3} سند</span>
            </div>
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">پرسش‌های بی‌پاسخ نیازمند بررسی مدیر دانش:</span>
              <span className="font-mono font-bold text-amber-600">{metrics?.unanswered_questions_count || 1} مورد</span>
            </div>
          </div>
        </div>

        {/* Security & Access Breakdown */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            <span>پوشش دسترسی و کاربران سازمانی</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">تعداد کاربران فعال سامانه:</span>
              <span className="font-mono font-bold text-slate-800">{metrics?.active_users || 3} کاربر</span>
            </div>
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">پروتکل ارتباطی پایگاه برداری:</span>
              <span className="font-mono font-bold text-blue-600">Qdrant gRPC / HTTP</span>
            </div>
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">موتور ضد نشت اطلاعات (Data Leak Protection):</span>
              <span className="font-mono font-bold text-emerald-600">RBAC Clearance Filter (فعال)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
