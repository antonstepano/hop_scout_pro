import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { getToken } from "@/lib/apiClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Image as ImageIcon, Map } from "lucide-react";

async function fetchViaProxy(path) {
  const response = await base44.functions.invoke("fetchReport", {
    path,
    token: getToken(),
    method: "GET",
  });
  return response.data;
}

// Converts base64 binary result to an object URL
function base64ToObjectUrl(base64, contentType) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: contentType });
  return URL.createObjectURL(blob);
}

export default function ResultsView({ scoutId }) {
  const [report, setReport] = useState(null);
  const [mapHtml, setMapHtml] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageUrls, setImageUrls] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      // Fetch JSON report
      try {
        const result = await fetchViaProxy(`/reports/${scoutId}/json`);
        console.log("[ResultsView] report result:", JSON.stringify(result).slice(0, 500));
        if (!cancelled && result.ok) {
          // API may return data directly or nested
          const reportData = result.data ?? result;
          setReport(reportData);
        }
      } catch (e) {
        console.warn("[ResultsView] report fetch error:", e);
      }

      // Fetch HTML map content for srcdoc rendering
      try {
        const result = await fetchViaProxy(`/reports/${scoutId}/map/html`);
        console.log("[ResultsView] map result ok:", result?.ok, "hasBase64:", !!result?.base64);
        if (!cancelled && result.ok && result.base64) {
          let html = atob(result.base64);
          // Inject <base> tag so relative URLs (tiles, JS) resolve correctly
          const baseTag = `<base href="http://176.193.70.176:8089/">`;
          html = html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`);
          if (!html.includes(baseTag)) html = baseTag + html;
          setMapHtml(html);
        }
      } catch (e) {
        console.warn("[ResultsView] map fetch error:", e);
      }

      if (!cancelled) setLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [scoutId]);

  // Load segmented images lazily as blob URLs
  const loadImage = async (filename) => {
    if (imageUrls[filename]) return;
    try {
      const result = await fetchViaProxy(`/media/scout_${scoutId}/segmented/${filename}`);
      if (result.ok && result.base64) {
        const url = base64ToObjectUrl(result.base64, result.contentType || "image/jpeg");
        setImageUrls((prev) => ({ ...prev, [filename]: url }));
      }
    } catch {
      setImageUrls((prev) => ({ ...prev, [filename]: "error" }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!report && !mapHtml) {
    return (
      <p className="text-muted-foreground text-sm">
        Результаты пока недоступны. Запустите обработку.
      </p>
    );
  }

  // Широкий парсинг структуры отчёта — разные поля в зависимости от версии API
  const images = report?.images || report?.photos || report?.segmented_images || report?.results?.images || [];
  const stats =
    report?.class_statistics ||
    report?.statistics ||
    report?.classes ||
    report?.results?.class_statistics ||
    report?.results?.statistics ||
    report?.results?.classes ||
    {};

  const hasContent = mapHtml || Object.keys(stats).length > 0 || images.length > 0;

  // Ортофото с метками (если есть)
  const orthoMapHtml = report?.ortho_map_html || report?.results?.ortho_map_html || null;
  const orthoMapBase64 = report?.ortho_map || report?.results?.ortho_map || null;

  return (
    <div className="space-y-6">
      {/* Interactive Map */}
      {mapHtml && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Map className="w-4 h-4" />
              Карта исследования
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <iframe
              srcDoc={mapHtml}
              className="w-full h-[500px] rounded-b-xl border-0"
              title="Scout Map"
              sandbox="allow-scripts allow-same-origin allow-popups allow-top-navigation"
              referrerPolicy="no-referrer"
            />
          </CardContent>
        </Card>
      )}

      {/* Class Statistics */}
      {Object.keys(stats).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Статистика по классам
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Object.entries(stats).map(([className, value]) => (
                <div key={className} className="p-3 rounded-lg bg-secondary/50 text-center">
                  <p className="text-xs text-muted-foreground truncate">{className}</p>
                  <p className="text-lg font-bold mt-1">
                    {typeof value === "number" ? (value % 1 !== 0 ? value.toFixed(1) : value) : JSON.stringify(value)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Segmented Images */}
      {images.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Сегментированные изображения ({images.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {images.map((img, idx) => {
                const filename = typeof img === "string" ? img : img.filename || img.name;
                const url = imageUrls[filename];

                return (
                  <div
                    key={idx}
                    className="relative group cursor-pointer rounded-lg overflow-hidden border hover:border-primary/40 transition-all bg-muted"
                    onClick={() => {
                      loadImage(filename);
                      setSelectedImage({ filename, data: img });
                    }}
                  >
                    <ProxiedImage
                      filename={filename}
                      url={url}
                      onVisible={() => loadImage(filename)}
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                      <p className="text-white text-xs truncate">{filename}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ortho Map with markers */}
      {(orthoMapHtml || orthoMapBase64) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Map className="w-4 h-4" />
              Ортофотоплан с метками
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <iframe
              srcDoc={orthoMapHtml || (orthoMapBase64 ? atob(orthoMapBase64) : "")}
              className="w-full h-[500px] rounded-b-xl border-0"
              title="Ortho Map"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </CardContent>
        </Card>
      )}

      {/* Selected Image Detail */}
      {selectedImage && (
        <Card className="border-primary/20">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">{selectedImage.filename}</CardTitle>
            <button
              onClick={() => setSelectedImage(null)}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Закрыть
            </button>
          </CardHeader>
          <CardContent>
            {imageUrls[selectedImage.filename] && imageUrls[selectedImage.filename] !== "error" ? (
              <img
                src={imageUrls[selectedImage.filename]}
                alt={selectedImage.filename}
                className="w-full max-h-[500px] object-contain rounded-lg"
              />
            ) : (
              <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">
                Загрузка...
              </div>
            )}
            {typeof selectedImage.data === "object" && selectedImage.data !== null && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(selectedImage.data).map(([k, v]) =>
                  k !== "filename" && k !== "name" ? (
                    <Badge key={k} variant="secondary" className="text-xs">
                      {k}: {typeof v === "number" ? (v % 1 !== 0 ? v.toFixed(2) : v) : String(v)}
                    </Badge>
                  ) : null
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Debug: show raw report if nothing rendered */}
      {!hasContent && report && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-muted-foreground">Данные отчёта (сырые)</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-3 rounded-lg overflow-auto max-h-80 whitespace-pre-wrap">
              {JSON.stringify(report, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Small helper that triggers load on mount
function ProxiedImage({ filename, url, onVisible }) {
  useEffect(() => {
    onVisible();
  }, [filename]);

  if (!url) {
    return <div className="w-full h-32 bg-muted animate-pulse" />;
  }
  if (url === "error") {
    return (
      <div className="w-full h-32 flex items-center justify-center text-xs text-muted-foreground">
        Нет фото
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={filename}
      className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300"
    />
  );
}