import React, { useState, useRef } from "react";
import { uploadWithProgress } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, ImagePlus, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function PhotoUploader({ scoutId, onUploadComplete }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef(null);

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files);
    setFiles(selected);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setProgress(0);

    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("files", f));

      await uploadWithProgress(
        `/scouts/${scoutId}/upload`,
        formData,
        setProgress
      );

      toast.success(`Загружено ${files.length} фото`);
      setFiles([]);
      if (inputRef.current) inputRef.current.value = "";
      onUploadComplete?.();
    } catch (err) {
      toast.error("Ошибка загрузки: " + err.message);
    }
    setUploading(false);
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div
        className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleFiles}
        />
        <ImagePlus className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
        <p className="font-medium">Нажмите для выбора фотографий</p>
        <p className="text-sm text-muted-foreground mt-1">
          JPG, PNG — GPS координаты будут извлечены автоматически
        </p>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Выбрано: {files.length}</p>
          <div className="flex flex-wrap gap-2">
            {files.map((f, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-1.5 text-sm"
              >
                <span className="truncate max-w-[150px]">{f.name}</span>
                <button onClick={() => removeFile(idx)}>
                  <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Загрузка...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {files.length > 0 && !uploading && (
        <Button onClick={handleUpload} className="gap-2">
          <Upload className="w-4 h-4" />
          Загрузить {files.length} файл{files.length > 1 ? (files.length < 5 ? "а" : "ов") : ""}
        </Button>
      )}
    </div>
  );
}