import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import PullToRefresh from "@/components/hop/PullToRefresh";
import { apiRequest } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FlaskConical, Plus, Trash2, Eye, Calendar, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const statusLabels = {
  pending: { label: "Ожидает", variant: "secondary" },
  processing: { label: "Обработка", variant: "default" },
  completed: { label: "Завершён", variant: "default" },
  failed: { label: "Ошибка", variant: "destructive" },
};

export default function ScoutList() {
  const [scouts, setScouts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchScouts = async () => {
    try {
      const data = await apiRequest("/scouts/");
      setScouts(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error("Не удалось загрузить исследования: " + err.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchScouts();
  }, []);

  const handleDelete = async (id) => {
    const prev = scouts;
    setScouts((list) => list.filter((s) => s.id !== id));
    try {
      await apiRequest(`/scouts/${id}`, { method: "DELETE" });
      toast.success("Исследование удалено");
    } catch (err) {
      setScouts(prev);
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-4">
        <div className="flex justify-between items-center mb-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={fetchScouts}>
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Исследования</h1>
          <p className="text-muted-foreground mt-1">
            {scouts.length > 0
              ? `${scouts.length} исследовани${scouts.length === 1 ? "е" : scouts.length < 5 ? "я" : "й"}`
              : "Нет исследований"}
          </p>
        </div>
        <Link to="/new">
          <Button className="gap-2 shadow-md shadow-primary/10">
            <Plus className="w-4 h-4" />
            Новый скаут
          </Button>
        </Link>
      </div>

      {scouts.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4">
            <FlaskConical className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">Пока нет исследований</h3>
          <p className="text-muted-foreground mt-1 mb-6">Создайте первое исследование хмеля</p>
          <Link to="/new">
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Создать
            </Button>
          </Link>
        </div>
      )}

      <div className="space-y-3">
        <AnimatePresence>
          {scouts.map((scout, idx) => {
            const status = statusLabels[scout.status] || statusLabels.pending;
            return (
              <motion.div
                key={scout.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card className="group hover:shadow-lg transition-all duration-300 border hover:border-primary/20">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-lg truncate">{scout.name || scout.title || `Скаут #${scout.id}`}</h3>
                          <Badge variant={status.variant} className="text-xs">
                            {status.label}
                          </Badge>
                        </div>
                        {scout.description && (
                          <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
                            {scout.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                          {scout.created_at && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {new Date(scout.created_at).toLocaleDateString("ru")}
                            </span>
                          )}
                          {scout.photo_count != null && (
                            <span className="flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5" />
                              {scout.photo_count} фото
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={`/scout/${scout.id}`}>
                          <Button variant="outline" size="sm" className="gap-1.5">
                            <Eye className="w-4 h-4" />
                            <span className="hidden sm:inline">Открыть</span>
                          </Button>
                        </Link>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Удалить исследование?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Это действие нельзя отменить. Все данные и фотографии будут удалены.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Отмена</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(scout.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Удалить
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
    </PullToRefresh>
  );
}