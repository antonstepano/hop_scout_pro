import React from "react";
import { Link, useLocation } from "react-router-dom";
import { List, FlaskConical } from "lucide-react";
import { useHopAuth } from "@/lib/HopAuthContext";

const tabs = [
  { to: "/", label: "Исследования", icon: List },
  { to: "/new", label: "Новый скаут", icon: FlaskConical },
];

export default function BottomTabBar() {
  const { isAuthenticated } = useHopAuth();
  const location = useLocation();

  if (!isAuthenticated) return null;

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 bg-card/90 backdrop-blur-xl border-t flex sm:hidden select-none"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {tabs.map(({ to, label, icon: Icon }) => {
        const active = location.pathname === to;
        return (
          <Link
            key={to}
            to={to}
            className={`flex-1 flex flex-col items-center justify-center gap-1 min-h-[56px] py-2 transition-colors ${
              active ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] font-medium">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}