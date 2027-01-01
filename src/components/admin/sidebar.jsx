"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Library,
  SlidersHorizontal,
  Ticket,
  Bot,
  Bus,
  Route as RouteIcon,
  Truck,
  MapPin,
  CircleDollarSign,
  Settings,
  PanelLeftClose,
  PanelLeft,
  Hotel,
  BedDouble,
  Map,
  Compass,
  ExternalLink,
  MessageSquareText,
  MessagesSquare,
  MonitorSmartphone,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const NAV_GROUPS = [
  {
    label: "Vận hành",
    items: [
      {
        label: "Tổng quan",
        href: ADMIN_ROUTES.dashboard,
        icon: LayoutDashboard,
      },
      { label: "Đặt vé", href: ADMIN_ROUTES.bookings, icon: Ticket },
      { label: "Đặt phòng", href: ADMIN_ROUTES.hotelBookings, icon: BedDouble },
      { label: "Đặt tour", href: ADMIN_ROUTES.tourBookings, icon: Compass },
      { label: "WhatsApp", href: ADMIN_ROUTES.whatsapp, icon: MessagesSquare },
      { label: "Trợ lý vận hành", href: ADMIN_ROUTES.assistant, icon: Bot },
      { label: "Thư viện prompt", href: ADMIN_ROUTES.aiPrompt, icon: Library },
      {
        label: "Mẫu tin nhắn",
        href: ADMIN_ROUTES.messageTemplates,
        icon: MessageSquareText,
      },
    ],
  },
  {
    label: "Danh mục",
    items: [
      { label: "Tuyến đường", href: ADMIN_ROUTES.routes, icon: RouteIcon },
      { label: "Chuyến xe", href: ADMIN_ROUTES.trips, icon: Bus },
      { label: "Đội xe", href: ADMIN_ROUTES.buses, icon: Truck },
      { label: "Địa điểm", href: ADMIN_ROUTES.locations, icon: MapPin },
      { label: "Khách sạn", href: ADMIN_ROUTES.hotels, icon: Hotel },
      { label: "Tour", href: ADMIN_ROUTES.tours, icon: Map },
      {
        label: "Phụ thu",
        href: ADMIN_ROUTES.surcharges,
        icon: CircleDollarSign,
      },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { label: "Cấu hình website", href: ADMIN_ROUTES.website, icon: Settings },
      {
        label: "Cài đặt trợ lý",
        href: ADMIN_ROUTES.assistantSettings,
        icon: SlidersHorizontal,
      },
      {
        label: "Thiết bị đăng nhập",
        href: ADMIN_ROUTES.devices,
        icon: MonitorSmartphone,
      },
    ],
  },
];

const STORAGE_KEY = "admin-sidebar-collapsed";
const LOGO_SRC = "/assets/client/images/web-information/logo.jpg";

function isActive(pathname, href) {
  return href === ADMIN_ROUTES.dashboard
    ? pathname === href
    : pathname.startsWith(href);
}

function SidebarBrand({ collapsed }) {
  return (
    <Link
      href={ADMIN_ROUTES.dashboard}
      className={cn(
        "flex min-w-0 items-center gap-3",
        collapsed && "justify-center",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo */}
      <img
        src={LOGO_SRC}
        alt=""
        className="size-9 shrink-0 rounded-admin-sm object-cover ring-2 ring-admin-brand/70"
      />
      {!collapsed ? (
        <span className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-white">
            King Express Bus
          </span>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-admin-brand">
            Quản trị
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function NavLinks({ collapsed, onNavigate }) {
  const pathname = usePathname();

  return (
    <nav
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      aria-label="Điều hướng quản trị"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {collapsed ? (
            <div
              className="mx-auto mb-2 h-px w-6 bg-white/10"
              aria-hidden="true"
            />
          ) : (
            <p className="mb-1.5 px-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-admin-sidebar-text/60">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-admin-sm px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-white/10 text-white"
                        : "text-admin-sidebar-text hover:bg-admin-sidebar-hover hover:text-white",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    {active ? (
                      <span
                        className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-admin-sidebar-active"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "size-[1.125rem] shrink-0",
                        active ? "text-admin-brand" : "text-current",
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed ? (
                      <span className="truncate">{item.label}</span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ collapsed }) {
  return (
    <div className="shrink-0 border-t border-white/10 p-3">
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        title={collapsed ? "Xem website" : undefined}
        className={cn(
          "flex h-10 items-center gap-3 rounded-admin-sm px-3 text-sm font-medium text-admin-sidebar-text transition-colors hover:bg-admin-sidebar-hover hover:text-white",
          collapsed && "justify-center px-0",
        )}
      >
        <ExternalLink className="size-[1.125rem] shrink-0" aria-hidden="true" />
        {!collapsed ? <span>Xem website</span> : null}
      </a>
    </div>
  );
}

function SidebarToggle({ collapsed, onCollapsedChange }) {
  return (
    <button
      type="button"
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-admin-sm text-admin-sidebar-text transition-colors hover:bg-admin-sidebar-hover hover:text-white"
      onClick={() => onCollapsedChange(!collapsed)}
      aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
    >
      {collapsed ? (
        <PanelLeft className="size-4" />
      ) : (
        <PanelLeftClose className="size-4" />
      )}
    </button>
  );
}

export function AdminSidebar({
  collapsed,
  onCollapsedChange,
  mobileOpen,
  onMobileOpenChange,
}) {
  return (
    <>
      <aside
        className={cn(
          "hidden h-full shrink-0 flex-col bg-admin-sidebar transition-[width] duration-200 md:flex",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-4",
            collapsed ? "flex-col justify-center px-2" : "justify-between",
          )}
        >
          {collapsed ? (
            <SidebarToggle
              collapsed={collapsed}
              onCollapsedChange={onCollapsedChange}
            />
          ) : (
            <>
              <SidebarBrand collapsed={false} />
              <SidebarToggle
                collapsed={collapsed}
                onCollapsedChange={onCollapsedChange}
              />
            </>
          )}
        </div>
        <NavLinks collapsed={collapsed} />
        <SidebarFooter collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          size="sm"
          className="max-w-[18rem] border-0 bg-admin-sidebar p-0 md:hidden [&>button:last-child]:text-white [&>button:last-child]:hover:bg-white/10"
        >
          <SheetHeader className="flex h-16 items-center border-b border-white/10 px-4 py-0">
            <SheetTitle className="sr-only">Điều hướng quản trị</SheetTitle>
            <SidebarBrand collapsed={false} />
          </SheetHeader>
          <NavLinks
            collapsed={false}
            onNavigate={() => onMobileOpenChange(false)}
          />
          <SidebarFooter collapsed={false} />
        </SheetContent>
      </Sheet>
    </>
  );
}

export function useSidebarState() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  function handleCollapsedChange(next) {
    setCollapsed(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
  }

  return {
    collapsed,
    setCollapsed: handleCollapsedChange,
    mobileOpen,
    setMobileOpen,
  };
}
