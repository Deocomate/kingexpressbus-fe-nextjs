"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { AdminQueryProvider } from "@/components/admin/query-provider";
import { AuthGate } from "@/components/admin/auth-gate";
import {
  AdminSidebar,
  useSidebarState,
} from "@/components/admin/sidebar";
import { AdminTopbar } from "@/components/admin/topbar";
import { AdminPageProvider } from "@/components/admin/page-context";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { AssistantPanel } from "@/views/admin/assistant/assistant-panel";
import { AssistantProvider } from "@/views/admin/assistant/assistant-provider";

export default function AdminDashboardLayout({ children }) {
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } =
    useSidebarState();
  const [panelOpen, setPanelOpen] = useState(false);
  // That page is the same chat in full size, so the panel steps aside.
  const onAssistantPage = usePathname() === ADMIN_ROUTES.assistant;
  const showPanel = panelOpen && !onAssistantPage;

  return (
    <AdminQueryProvider>
      <AuthGate>
        <AdminPageProvider>
          <AssistantProvider active={panelOpen || onAssistantPage}>
            <div className="flex h-screen overflow-hidden">
              <AdminSidebar
                collapsed={collapsed}
                onCollapsedChange={setCollapsed}
                mobileOpen={mobileOpen}
                onMobileOpenChange={setMobileOpen}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <AdminTopbar
                  onMenuClick={() => setMobileOpen(true)}
                  assistantOpen={showPanel}
                  onAssistantClick={
                    onAssistantPage
                      ? undefined
                      : () => setPanelOpen((open) => !open)
                  }
                />
                <main className="min-h-0 flex-1 overflow-y-auto">
                  <div className="mx-auto w-full max-w-[1600px] p-4 md:p-6 lg:p-8">
                    {children}
                  </div>
                </main>
              </div>
              {showPanel ? (
                <AssistantPanel onClose={() => setPanelOpen(false)} />
              ) : null}
            </div>
          </AssistantProvider>
        </AdminPageProvider>
      </AuthGate>
    </AdminQueryProvider>
  );
}
