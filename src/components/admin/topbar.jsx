"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bot, ChevronDown, ExternalLink, LogOut, Menu, MonitorSmartphone } from "lucide-react";
import { toast } from "sonner";
import { logout } from "@/services/admin-auth";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { useAdminUser } from "@/components/admin/auth-gate";
import { useAdminPage } from "@/components/admin/page-context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AdminTopbar({ onMenuClick, assistantOpen, onAssistantClick }) {
  const user = useAdminUser();
  const { title } = useAdminPage();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.replace(ADMIN_ROUTES.login);
      router.refresh();
    } catch {
      toast.error("Đăng xuất thất bại. Vui lòng thử lại.");
      setLoggingOut(false);
    }
  }

  const initials = (user.name || user.email || "A")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-admin-border bg-admin-surface/90 px-3 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onMenuClick}
          aria-label="Mở menu"
        >
          <Menu className="size-5" />
        </Button>
        <div className="min-w-0">
          <p className="hidden text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-admin-muted-fg sm:block">
            Quản trị
          </p>
          <h2 className="truncate text-sm font-bold text-admin-ink sm:text-base">
            {title || "Bảng điều khiển"}
          </h2>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onAssistantClick ? (
          <Button
            type="button"
            size="sm"
            variant={assistantOpen ? "secondary" : "default"}
            aria-expanded={assistantOpen}
            onClick={onAssistantClick}
          >
            <Bot aria-hidden="true" />
            Trợ lý
          </Button>
        ) : null}
        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
        >
          <a href="/" target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" />
            Xem website
          </a>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex max-w-[15rem] items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left text-sm text-admin-ink transition-colors hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
            aria-label="Tài khoản quản trị"
          >
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-admin-brand text-xs font-extrabold text-admin-ink"
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="hidden min-w-0 md:block">
              <span className="block truncate font-semibold leading-tight">
                {user.name}
              </span>
              {user.email ? (
                <span className="block truncate text-xs text-admin-muted">
                  {user.email}
                </span>
              ) : null}
            </span>
            <ChevronDown
              className="size-4 shrink-0 text-admin-muted"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={ADMIN_ROUTES.devices}>
                <MonitorSmartphone className="size-4" aria-hidden="true" />
                Thiết bị đăng nhập
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              destructive
              disabled={loggingOut}
              onSelect={(e) => {
                e.preventDefault();
                handleLogout();
              }}
            >
              <LogOut className="size-4" aria-hidden="true" />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
