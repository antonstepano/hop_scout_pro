import { Link } from "react-router-dom";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PageNotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-light text-muted-foreground/30">404</h1>
        <h2 className="text-xl font-semibold">Страница не найдена</h2>
        <p className="text-muted-foreground">Запрашиваемая страница не существует</p>
        <Link to="/">
          <Button variant="outline" className="gap-2 mt-2">
            <Leaf className="w-4 h-4" />
            На главную
          </Button>
        </Link>
      </div>
    </div>
  );
}