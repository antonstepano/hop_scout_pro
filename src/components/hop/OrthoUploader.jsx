import React, { useState, useRef } from "react";
import { uploadWithProgress, apiRequest, getMediaUrl } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, Map, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function OrthoUploader({ scoutId, onUploadComplete }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [overlaying, setOverlaying] = useState(false);
  const [overlayReady, setOverlayReady] = useState(false);
  const inputRef = useRef(null);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await uploadWithProgress(
        `/scouts/${scoutId}/upload/orthophoto`,
        formData,
        setProgress
      );
      toast.success("Ортофотоплан загружен");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploadComplete?.();
    } catch (err) {
      toast.error("Ошибка: " + err.message);
    }
    setUploading(false);
  };

  const handleOverlay = async () => {
    setOverlaying(true);
    try {
      await apiRequest(`/scouts/${scoutId}/orthophoto/overlay`, { method: "POST" });
      setOverlayReady(true);
      toast.success("Наложение меток завершено");
    } catch (err) {
      toast.error("Ошибка наложения: " + err.message);
    }
    setOverlaying(false);
  };

  const overlayUrl = getMediaUrl(`/media/scout_${scoutId}/orthophoto/ortho_overlay_${scoutId}.png`);

  return (
    <div className="space-y-4">
      <div
        className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".tif,.tiff,.geotiff"
          className="hidden"
          onChange={(e) => setFile(e.target.files[0] || null)}
        />
        <Map className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="font-medium text-sm">
          {file ? file.name : "Выберите GeoTIFF файл"}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Ортофотоплан в формате GeoTIFF
        </p>
      </div>

      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Загрузка ортофото...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {file && !uploading && (
          <Button onClick={handleUpload} size="sm" className="gap-2">
            <Upload className="w-4 h-4" />
            Загрузить
          </Button>
        )}

        <Button
          onClick={handleOverlay}
          size="sm"
          variant="outline"
          disabled={overlaying}
          className="gap-2"
        >
          {overlaying ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Map className="w-4 h-4" />
          )}
          Наложить метки
        </Button>

        {overlayReady && (
          <a href={overlayUrl} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="secondary" className="gap-2">
              <ExternalLink className="w-4 h-4" />
              Открыть результат
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}