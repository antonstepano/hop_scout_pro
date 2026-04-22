import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { getToken } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Play, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function ProcessButton({ scoutId, onProcessComplete }) {
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState(null); // null | "processing" | "completed" | "failed"

  const startProcess = async () => {
    setProcessing(true);
    setStatus("processing");

    try {
      const response = await base44.functions.invoke("processScout", {
        scoutId,
        token: getToken(),
      });
      const result = response.data;
      if (!result.ok) {
        const msg = result.data?.detail || result.data?.message || result.error || `Ошибка ${result.status}`;
        throw new Error(msg);
      }
      setStatus("completed");
      toast.success("Обработка завершена!");
      onProcessComplete?.();
    } catch (err) {
      setStatus("failed");
      toast.error("Ошибка обработки: " + err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-3">
      <Button
        onClick={startProcess}
        disabled={processing}
        className="gap-2"
        variant={status === "completed" ? "secondary" : "default"}
      >
        {processing ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : status === "completed" ? (
          <CheckCircle2 className="w-4 h-4" />
        ) : status === "failed" ? (
          <AlertCircle className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
        {processing
          ? "Обработка..."
          : status === "completed"
          ? "Обработано"
          : status === "failed"
          ? "Повторить"
          : "Обработать"}
      </Button>

      {processing && (
        <div className="space-y-1">
          <Progress value={undefined} className="animate-pulse" />
          <p className="text-xs text-muted-foreground">
            Сегментация и построение карт...
          </p>
        </div>
      )}
    </div>
  );
}