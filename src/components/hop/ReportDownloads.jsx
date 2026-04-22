import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { getToken } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { FileText, FileJson, Map, Download, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

async function proxyFetch(path, method = "GET") {
  const response = await base44.functions.invoke("fetchReport", {
    path,
    token: getToken(),
    method,
    postBody: method === "POST" ? {} : null,
  });
  return response.data;
}

function triggerDownload(result, filename) {
  if (!result.ok) throw new Error(result.error || `Ошибка ${result.status}`);
  let blob;
  if (result.type === "json") {
    blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
  } else {
    const bytes = Uint8Array.from(atob(result.base64), (c) => c.charCodeAt(0));
    blob = new Blob([bytes], { type: result.contentType });
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function ReportDownloads({ scoutId }) {
  const [loading, setLoading] = useState({});

  const withLoading = async (key, fn) => {
    setLoading((l) => ({ ...l, [key]: true }));
    try {
      await fn();
    } catch (err) {
      toast.error("Ошибка: " + err.message);
    }
    setLoading((l) => ({ ...l, [key]: false }));
  };

  const handleGeneratePdf = () =>
    withLoading("pdfGen", async () => {
      toast.info("Генерация PDF...");
      const result = await proxyFetch(`/scouts/${scoutId}/reports/pdf/generate`, "POST");
      if (!result.ok) throw new Error(result.error || `Ошибка ${result.status}`);
      toast.success("PDF сгенерирован!");
    });

  const handleDownloadPdf = () =>
    withLoading("pdfDl", async () => {
      const result = await proxyFetch(`/reports/${scoutId}/pdf`);
      triggerDownload(result, `report_${scoutId}.pdf`);
    });

  const handleDownloadJson = () =>
    withLoading("json", async () => {
      const result = await proxyFetch(`/reports/${scoutId}/json`);
      triggerDownload(result, `report_${scoutId}.json`);
    });

  const handleDownloadMap = () =>
    withLoading("map", async () => {
      const result = await proxyFetch(`/reports/${scoutId}/map/png`);
      triggerDownload(result, `map_${scoutId}.png`);
    });

  const handleDownloadAll = () =>
    withLoading("all", async () => {
      const result = await proxyFetch(`/scouts/${scoutId}/files/download`);
      triggerDownload(result, `scout_${scoutId}_files.zip`);
    });

  const buttons = [
    { key: "pdfGen", label: "Создать PDF", icon: Sparkles, onClick: handleGeneratePdf },
    { key: "pdfDl", label: "Скачать PDF", icon: FileText, onClick: handleDownloadPdf },
    { key: "json", label: "Скачать JSON", icon: FileJson, onClick: handleDownloadJson },
    { key: "map", label: "Карта PNG", icon: Map, onClick: handleDownloadMap },
    { key: "all", label: "Скачать всё", icon: Download, onClick: handleDownloadAll },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {buttons.map(({ key, label, icon: Icon, onClick }) => (
        <Button
          key={key}
          onClick={onClick}
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={loading[key]}
        >
          {loading[key] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
          {label}
        </Button>
      ))}
    </div>
  );
}