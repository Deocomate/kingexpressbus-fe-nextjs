"use client";

/**
 * Auth gate: GET /auth/me with browser cookies; redirect non-admins to login.
 * Client-side because the FE/API origin split makes RSC cookie forwarding impractical.
 *
 * It also holds the location rule: a browser that refuses its location is
 * signed out. A location that is allowed but cannot be read right now is not.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMe, logout, sendLocation } from "@/services/admin-auth";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import {
  isInAndroidApp,
  LOCATION_DENIED,
  locationPermission,
  readLocation,
} from "@/utils/admin-location";

const AdminUserContext = createContext(null);

// How often an open page notices that it was signed out from another device.
const RECHECK_MS = 5 * 60_000;

export function AuthGate({ children }) {
  const router = useRouter();
  const [status, setStatus] = useState("checking");
  const [user, setUser] = useState(null);

  useEffect(() => {
    let stopped = false;
    let permission = null;

    function leave(reason) {
      if (stopped) return;
      stopped = true;
      setStatus("redirecting");
      router.replace(
        reason ? `${ADMIN_ROUTES.login}?ly-do=${reason}` : ADMIN_ROUTES.login,
      );
    }

    async function checkLocation() {
      try {
        const location = await readLocation();
        if (!stopped) sendLocation(location).catch(() => {});
      } catch (reason) {
        if (reason !== LOCATION_DENIED || stopped) return;
        await logout().catch(() => {});
        leave("vi-tri");
      }
    }

    async function start() {
      const me = await getMe();
      if (stopped) return;
      if (me?.role !== "admin") {
        leave();
        return;
      }
      setUser(me);
      if (!isInAndroidApp()) {
        permission = await locationPermission();
        if (stopped) return;
        if (permission) permission.onchange = checkLocation;
        if (permission?.state === "granted") {
          checkLocation();
        } else {
          setStatus("location");
          await checkLocation();
        }
      }
      if (!stopped) setStatus("ready");
    }

    async function recheck() {
      if (document.hidden) return;
      // A network error says nothing about the session.
      const me = await getMe().catch(() => undefined);
      if (me === null) leave("het-phien");
    }

    start().catch(() => leave());
    const timer = setInterval(recheck, RECHECK_MS);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", recheck);
      if (permission) permission.onchange = null;
    };
  }, [router]);

  if (status !== "ready" || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center text-sm text-admin-muted">
        <span
          className="size-5 animate-spin rounded-full border-2 border-admin-border border-t-admin-primary"
          aria-hidden="true"
        />
        {status === "location"
          ? "Hãy bấm “Cho phép” khi trình duyệt hỏi vị trí. Nếu từ chối, bạn sẽ bị đăng xuất."
          : "Đang kiểm tra đăng nhập…"}
      </div>
    );
  }

  return (
    <AdminUserContext.Provider value={user}>{children}</AdminUserContext.Provider>
  );
}

export function useAdminUser() {
  const user = useContext(AdminUserContext);
  if (!user) throw new Error("useAdminUser must be used within AuthGate");
  return user;
}
