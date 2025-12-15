import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Database,
  Upload,
  History,
  BarChart3,
  Star,
  Share2,
  Settings,
} from "lucide-react";
import type { Query } from "@shared/schema";

interface AppSidebarProps {
  savedQueries: Query[];
  queryHistory: Query[];
  onQuerySelect: (query: Query) => void;
}

const navItems = [
  { title: "Dashboard", url: "/", icon: BarChart3 },
  { title: "Upload Data", url: "/upload", icon: Upload },
  { title: "Shared", url: "/shared", icon: Share2 },
];

export function AppSidebar({ savedQueries, queryHistory, onQuerySelect }: AppSidebarProps) {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <Database className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold">DataLens</span>
            <span className="text-xs text-muted-foreground">Analytics Platform</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wide">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                  >
                    <Link href={item.url} data-testid={`link-nav-${item.title.toLowerCase().replace(" ", "-")}`}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {savedQueries.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs uppercase tracking-wide">
              <Star className="h-3 w-3 mr-1 inline" />
              Saved Queries
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {savedQueries.slice(0, 5).map((query) => (
                  <SidebarMenuItem key={query.id}>
                    <SidebarMenuButton
                      onClick={() => onQuerySelect(query)}
                      className="text-sm truncate"
                      data-testid={`button-saved-query-${query.id}`}
                    >
                      <span className="truncate">{query.name || query.sql.substring(0, 30)}...</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {queryHistory.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs uppercase tracking-wide">
              <History className="h-3 w-3 mr-1 inline" />
              Recent Queries
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {queryHistory.slice(0, 5).map((query) => (
                  <SidebarMenuItem key={query.id}>
                    <SidebarMenuButton
                      onClick={() => onQuerySelect(query)}
                      className="text-sm"
                      data-testid={`button-history-query-${query.id}`}
                    >
                      <span className="truncate">{query.sql.substring(0, 30)}...</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Settings className="h-3 w-3" />
          <span>DataLens v1.0</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
