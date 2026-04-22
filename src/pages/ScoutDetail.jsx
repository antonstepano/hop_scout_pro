import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { apiRequest } from "@/lib/apiClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Camera, Map, BarChart3, FolderOpen } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

import PhotoUploader from "@/components/hop/PhotoUploader";
import OrthoUploader from "@/components/hop/OrthoUploader";
import ProcessButton from "@/components/hop/ProcessButton";
import ResultsView from "@/components/hop/ResultsView.jsx";
import ReportDownloads from "@/components/hop/ReportDownloads.jsx";
import ScoutFiles from "@/components/hop/ScoutFiles.jsx";

const statusLabels = {
  pending: { label: "Ожидает", color: "secondary" },
  processing: { label: "Обработка", color: "default" },
  completed: { label: "Завершён", color: "default" },
  failed: { label: "Ошибка", color: "destructive" },
};

export default function ScoutDetail() {
  const { id } = useParams();
  const [scout, setScout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchScout = useCallback(async () => {
    try {
      const data = await apiRequest(`/scouts/${id}`);
      setScout(data);
    } catch (err) {
      toast.error("Не удалось загрузить данные: " + err.message);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchScout();
  }, [fetchScout]);

  const refresh = () => {
    fetchScout();
    setRefreshKey((k) => k + 1);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!scout) {
    return (
      <div className="max-w-5xl mx-auto p-6 text-center">
        <p className="text-muted-foreground">Исследование не найдено</p>
        <Link to="/" className="text-primary hover:underline text-sm mt-2 inline-block">
          Вернуться к списку
        </Link>
      </div>
    );
  }

  const status = statusLabels[scout.status] || statusLabels.pending;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Все исследования
      </Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {scout.name || scout.title || `Скаут #${scout.id}`}
            </h1>
            <Badge variant={status.color}>{status.label}</Badge>
          </div>
          {scout.description && (
            <p className="text-muted-foreground mt-2">{scout.description}</p>
          )}
        </div>

        {/* Actions bar */}
        <Card className="mb-6">
          <CardContent className="p-4 flex flex-wrap items-center gap-4">
            <ProcessButton scoutId={id} onProcessComplete={refresh} />
            <ReportDownloads scoutId={id} />
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="photos">
          <TabsList className="mb-4">
            <TabsTrigger value="photos" className="gap-1.5">
              <Camera className="w-4 h-4" />
              Фото
            </TabsTrigger>
            <TabsTrigger value="ortho" className="gap-1.5">
              <Map className="w-4 h-4" />
              Ортофото
            </TabsTrigger>
            <TabsTrigger value="results" className="gap-1.5">
              <BarChart3 className="w-4 h-4" />
              Результаты
            </TabsTrigger>
            <TabsTrigger value="files" className="gap-1.5">
              <FolderOpen className="w-4 h-4" />
              Файлы
            </TabsTrigger>
          </TabsList>

          <TabsContent value="photos">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Загрузка фотографий</CardTitle>
              </CardHeader>
              <CardContent>
                <PhotoUploader scoutId={id} onUploadComplete={refresh} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ortho">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Ортофотоплан</CardTitle>
              </CardHeader>
              <CardContent>
                <OrthoUploader scoutId={id} onUploadComplete={refresh} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="results">
            <ResultsView key={refreshKey} scoutId={id} />
          </TabsContent>

          <TabsContent value="files">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Файлы исследования</CardTitle>
              </CardHeader>
              <CardContent>
                <ScoutFiles scoutId={id} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}