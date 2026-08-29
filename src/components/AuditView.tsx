import React, { useState, useEffect } from "react";
import { ShieldAlert, RefreshCw, Filter, ShieldCheck, User, Clock, Terminal } from "lucide-react";
import { AuditLog } from "../types";

export const AuditView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/audit");
      const data = await res.json();
      if (Array.isArray(data)) {
        setLogs(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">گزارش‌ها و لاگ‌های امنیتی (Security Audit Logs)</h2>
          <p className="text-xs text-slate-500">
            ثبت غیرقابل تغییر تمامی رویدادهای ورود، تغییر دسترسی، بارگذاری اسناد، و استعلام‌های سازمانی
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-800 transition cursor-pointer shadow-2xs"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-blue-600" : ""}`} />
        </button>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="p-4 font-semibold">زمان و تاریخ</th>
              <th className="p-4 font-semibold">کاربر اقدام‌کننده</th>
              <th className="p-4 font-semibold">نوع عملیات (Action)</th>
              <th className="p-4 font-semibold">هدف عملیات (Target)</th>
              <th className="p-4 font-semibold">نتیجه</th>
              <th className="p-4 font-semibold font-mono">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/80 transition">
                <td className="p-4 font-mono text-[11px] text-slate-400">
                  {new Date(log.timestamp).toLocaleString("fa-IR")}
                </td>
                <td className="p-4 font-bold text-slate-800">{log.actor_name}</td>
                <td className="p-4">
                  <span className="bg-blue-50 font-mono text-[11px] text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-medium">
                    {log.action}
                  </span>
                </td>
                <td className="p-4 font-medium text-slate-600 truncate max-w-xs">{log.target}</td>
                <td className="p-4">
                  <span
                    className={`font-semibold text-[11px] ${
                      log.result === "Success" ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {log.result === "Success" ? "موفق" : "ناموفق"}
                  </span>
                </td>
                <td className="p-4 font-mono text-[11px] text-slate-400">{log.ip_address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
