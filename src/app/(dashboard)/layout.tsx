import { SidebarInset, SidebarProvider, Sidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import React from "react";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-1 min-w-0">
        <Sidebar variant="sidebar" collapsible="none" className="relative flex-shrink-0 w-64">
          <AppSidebar />
        </Sidebar>

        {/* Main content */}
        <SidebarInset className="flex-1 min-w-0">
          {children}
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Layout;
