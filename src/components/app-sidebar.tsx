import { Link, useRouterState } from "@tanstack/react-router";
import { Bookmark, CalendarCheck, LayoutDashboard, MessagesSquare, Search } from "lucide-react";

import { BrandMark } from "@/components/genie-ui";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const items = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Task Planner", url: "/planner", icon: CalendarCheck },
  { title: "Research Assistant", url: "/research", icon: Search },
  { title: "Workplace Chatbot", url: "/chat", icon: MessagesSquare },
  { title: "Saved outputs", url: "/saved", icon: Bookmark },
] as const;

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const currentPath = useRouterState({ select: (s) => s.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" onClick={() => setOpenMobile(false)} className="flex items-center gap-2.5 px-1 py-2">
          <BrandMark className={collapsed ? "size-8" : ""} />
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-bold text-foreground">AI Workplace Genie</span>
              <span className="block truncate text-xs text-muted-foreground">Work smarter, every day</span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={currentPath === item.url} tooltip={item.title} className="h-10 rounded-lg font-medium">
                    <Link to={item.url} onClick={() => setOpenMobile(false)}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter>
          <p className="rounded-xl bg-sun-soft p-3 text-xs leading-relaxed text-sun-foreground">
            Everything you create is saved only in this browser, on this device.
          </p>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
