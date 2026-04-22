import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiRequest } from "@/lib/apiClient";
import { WEBHOOK_BASE_URL } from "@/lib/appConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, ArrowLeft, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function NewScout() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [webhookUrl, setWebhookUrl] = useState(WEBHOOK_BASE_URL);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Введите название исследования");
      return;
    }
    setLoading(true);
    try {
      const body = { name: name.trim(), description: description.trim() };
      if (webhookUrl.trim()) body.webhook_url = webhookUrl.trim();
      const scout = await apiRequest("/scouts/", { method: "POST", body });
      toast.success("Исследование создано");
      navigate(`/scout/${scout.id}`);
    } catch (err) {
      toast.error(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Назад к списку
      </Link>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="shadow-lg border-0">
          <CardHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FlaskConical className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle>Новое исследование</CardTitle>
                <CardDescription>Создайте скаут для анализа хмеля</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">Название *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например: Участок №3 — Июнь 2025"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Описание</Label>
                <Textarea
                  id="desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Краткое описание цели исследования..."
                  className="min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook">Webhook URL</Label>
                <Input
                  id="webhook"
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">
                  URL сервера веб-приложения для получения уведомлений о завершении обработки. При миграции на новый сервер измените значение в <code className="bg-muted px-1 rounded">lib/appConfig.js</code>.
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Создать исследование
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}