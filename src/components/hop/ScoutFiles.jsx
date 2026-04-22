import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { getToken } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FolderOpen, Download, FileImage, FileText, File, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

function fileIcon(name = "") {
  const ext = name.split(".").pop().toLowerCase();
  if (["jpg", "jpeg", "png", "tif", "tiff"].includes(ext)) return FileImage;
  if (["pdf", "json", "html", "txt", "csv"].includes(ext)) return FileText;
  return File;
}

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ScoutFiles({ scoutId }) {
  const [files, setFiles] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dlLoading, setDlLoading] = useState({});

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const response = await base44.functions.invoke("fetchReport", {
        path: `/scouts/${scoutId}/files`,
        token: getToken(),
        method: "GET",
      });
      const result = response.data;
      if (!result.ok) throw new Error(result.error || `Ошибка ${result.status}`);
      const list = result.data?.files || result.data || [];
      setFiles(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error("Ошибка загрузки файлов: " + err.message);
      setFiles([]);
    }
    setLoading(false);
  };

  const downloadFile = async (file) => {
    const key = file.path || file.name || file.filename;
    setDlLoading((l) => ({ ...l, [key]: true }));
    try {
      const filePath = file.path || file.url || `/scouts/${scoutId}/files/${file.name || file.filename}`;
      const response = await base44.functions.invoke("fetchReport", {
        path: filePath,
        token: getToken(),
        method: "GET",
      });
      const result = response.data;
      if (!result.ok) throw new Error(result.error || `Ошибка ${result.status}`);
      const bytes = Uint8Array.from(atob(result.base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: result.contentType || "application/octet-stream" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name || file.filename || "file";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      toast.error("Ошибка скачивания: " + err.message);
    }
    setDlLoading((l) => ({ ...l, [key]: false }));
  };

  if (files === null) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
        <FolderOpen className="w-12 h-12 text-muted-foreground/40" />
        <div>
          <p className="text-sm text-muted-foreground mb-3">
            Нажмите кнопку, чтобы загрузить список файлов исследования
          </p>
          <Button onClick={fetchFiles} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />}
            Показать файлы
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
        <FolderOpen className="w-10 h-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Файлы не найдены</p>
        <Button variant="outline" size="sm" onClick={fetchFiles} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Обновить
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{files.length} файл(ов)</p>
        <Button variant="ghost" size="sm" onClick={fetchFiles} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Обновить
        </Button>
      </div>

      <div className="space-y-1.5">
        {files.map((file, idx) => {
          const name = file.name || file.filename || file.path || `Файл ${idx + 1}`;
          const key = file.path || file.name || file.filename || idx;
          const Icon = fileIcon(name);
          return (
            <Card key={idx} className="shadow-none border">
              <CardContent className="p-3 flex items-center gap-3">
                <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{name}</p>
                  {file.size && (
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 flex-shrink-0"
                  onClick={() => downloadFile(file)}
                  disabled={dlLoading[key]}
                >
                  {dlLoading[key] ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}