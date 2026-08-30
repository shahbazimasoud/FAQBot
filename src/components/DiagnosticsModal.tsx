import React, { useState, useEffect } from "react";
import { Activity, CheckCircle2, AlertCircle, RefreshCw, Server, Database, Cpu, HardDrive } from "lucide-react";
import { ServiceHealth } from "../types";

interface DiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DiagnosticsModal: React.FC<DiagnosticsModalProps> = ({ isOpen, onClose }) => {
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDiagnostics = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/health/diagnostics");
      const data = await res.json();
      setServices(data.services || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDiagnostics();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getServiceIcon = (type: string) => {
    switch (type) {
      case "database":
      case "vector_db":
        return <Database className="w-4 h-4 text-sky-400" />;
      case "llm":
      case "embeddings":
        return <Cpu className="w-4 h-4 text-emerald-400" />;
      case "storage":
        return <HardDrive className="w-4 h-4 text-amber-400" />;
      default:
        return <Server className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <Activity className="w-4 h-4 text-blue-600" />
            <span>پایش وضعیت سلامت زیرسیستم‌های محلی (Subsystem Diagnostics)</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer p-1">✕</button>
        </div>

        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
              <span>در حال پایش وضعیت سرویس‌ها...</span>
            </div>
          ) : (
            services.map((srv, idx) => (
              <div
                key={idx}
                className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                    {getServiceIcon(srv.type)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-800">{srv.name}</div>
                    {srv.model && <div className="text-[10px] text-slate-500 font-mono">مدل: {srv.model}</div>}
                    {srv.path && <div className="text-[10px] text-slate-500 font-mono">مسیر: {srv.path}</div>}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {srv.latency_ms !== undefined && (
                    <span className="font-mono text-[11px] text-slate-500">{srv.latency_ms} ms</span>
                  )}
                  {srv.status === "connected" ? (
                    <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>متصل (Online)</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      <span>غیرفعال</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
          <button
            onClick={fetchDiagnostics}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>آزمایش مجدد سرویس‌ها</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer transition shadow-2xs"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
