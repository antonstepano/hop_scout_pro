import { Toaster } from "@/components/ui/sonner";
import { BrowserRouter as Router, Route, Routes, Outlet, useLocation } from "react-router-dom";
import PageNotFound from "./lib/PageNotFound";
import { HopAuthProvider, useHopAuth } from "@/lib/HopAuthContext";
import Navbar from "@/components/hop/Navbar";
import BottomTabBar from "@/components/hop/BottomTabBar";
import { AnimatePresence, motion } from "framer-motion";

import AuthPage from "@/pages/AuthPage";
import ScoutList from "@/pages/ScoutList";
import NewScout from "@/pages/NewScout";
import ScoutDetail from "@/pages/ScoutDetail";

function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-background pb-[env(safe-area-inset-bottom)]">
      <Navbar />
      <main className="pb-16 sm:pb-0">
        {children ?? <Outlet />}
      </main>
      <BottomTabBar />
    </div>
  );
}

const pageVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};
const pageTransition = { duration: 0.22, ease: "easeInOut" };

// Tab routes whose state should be preserved when switching tabs
const TAB_PATHS = ["/", "/new"];

function AnimatedRoutes() {
  const location = useLocation();
  const isTab = TAB_PATHS.includes(location.pathname);

  return (
    <>
      {/* Tab pages: always mounted, shown/hidden to preserve state */}
      <AppLayout>
        <div style={{ display: location.pathname === "/" ? "block" : "none" }}>
          <ScoutList />
        </div>
        <div style={{ display: location.pathname === "/new" ? "block" : "none" }}>
          <NewScout />
        </div>
      </AppLayout>

      {/* Non-tab pages: animated in/out */}
      {!isTab && (
        <div className="fixed inset-0 z-40 bg-background">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              className="h-full overflow-y-auto"
            >
              <Routes location={location}>
                <Route element={<AppLayout />}>
                  <Route path="/scout/:id" element={<ScoutDetail />} />
                  <Route path="*" element={<PageNotFound />} />
                </Route>
              </Routes>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </>
  );
}

function AuthGate() {
  const { isAuthenticated, loading } = useHopAuth();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <AnimatedRoutes />;
}

function App() {
  return (
    <HopAuthProvider>
      <Router>
        <AuthGate />
      </Router>
      <Toaster richColors position="top-right" />
    </HopAuthProvider>
  );
}

export default App;