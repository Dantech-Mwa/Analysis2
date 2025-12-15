import { useState, useCallback } from "react";
import { Switch, Route } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Dashboard } from "@/pages/dashboard";
import { UploadPage } from "@/pages/upload";
import { SharedPage, SharedListPage } from "@/pages/shared";
import NotFound from "@/pages/not-found";
import type { Query } from "@shared/schema";

function AppContent() {
  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null);

  const { data: savedQueries = [], refetch: refetchSaved } = useQuery<Query[]>({
    queryKey: ["/api/queries/saved"],
  });

  const { data: queryHistory = [], refetch: refetchHistory } = useQuery<Query[]>({
    queryKey: ["/api/queries/history"],
  });

  const handleQueryHistoryUpdate = useCallback(() => {
    refetchSaved();
    refetchHistory();
  }, [refetchSaved, refetchHistory]);

  const handleQuerySelect = (query: Query) => {
    setSelectedQuery(query);
  };

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar
          savedQueries={savedQueries}
          queryHistory={queryHistory}
          onQuerySelect={handleQuerySelect}
        />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-2 border-b bg-background sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <span className="text-sm font-medium text-muted-foreground">DataLens</span>
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-hidden bg-muted/30">
            <Switch>
              <Route path="/">
                {() => (
                  <Dashboard
                    onQueryHistoryUpdate={handleQueryHistoryUpdate}
                    selectedQuery={selectedQuery}
                  />
                )}
              </Route>
              <Route path="/upload" component={UploadPage} />
              <Route path="/shared" component={SharedListPage} />
              <Route path="/shared/:token" component={SharedPage} />
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
