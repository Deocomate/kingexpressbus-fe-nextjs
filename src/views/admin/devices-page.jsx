"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Monitor, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminCreate, adminDelete, adminGet } from "@/services/admin-api";
import { ADMIN_DEVICES_PATH, logout } from "@/services/admin-auth";
import { ADMIN_ROUTES } from "@/services/admin-routes";

const QUERY_KEY = [ADMIN_DEVICES_PATH];

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const formatTime = (iso) => timeFormat.format(new Date(iso));

function accuracyText(metres) {
  if (metres == null) return "";
  return metres < 1000
    ? ` (sai số ${metres} m)`
    : ` (sai số ${Math.round(metres / 1000)} km)`;
}

function DeviceLocation({ device }) {
  if (device.latitude == null) {
    return <p className="font-medium text-admin-danger">Chưa có vị trí</p>;
  }
  const point = `${device.latitude},${device.longitude}`;
  return (
    <p>
      <a
        href={`https://www.google.com/maps?q=${point}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-medium text-admin-ink underline underline-offset-2"
      >
        <MapPin className="size-3.5" aria-hidden="true" />
        Xem vị trí trên bản đồ
      </a>
      {accuracyText(device.accuracy_m)}, lúc {formatTime(device.located_at)}
    </p>
  );
}

function DeviceRow({ device, onSignOut }) {
  const Icon = device.kind === "web" ? Monitor : Smartphone;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
      <Icon className="size-5 shrink-0 text-admin-muted" aria-hidden="true" />
      <div className="min-w-60 flex-1 space-y-0.5 text-xs tabular-nums text-admin-muted">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-admin-ink">
          {device.name}
          {device.is_current ? (
            <Badge variant="success">Thiết bị này</Badge>
          ) : null}
        </p>
        <p>
          Đăng nhập {formatTime(device.created_at)}, dùng gần nhất{" "}
          {formatTime(device.last_used_at)}
        </p>
        <p>
          {device.ip ? `IP ${device.ip}` : "Chưa có IP"}
          {device.expires_at
            ? `, tự đăng xuất ${formatTime(device.expires_at)}`
            : ""}
        </p>
        <DeviceLocation device={device} />
      </div>
      <Button variant="outline" size="sm" onClick={() => onSignOut(device)}>
        <LogOut aria-hidden="true" />
        Đăng xuất
      </Button>
    </li>
  );
}

export default function AdminDevicesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirmDialog();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => adminGet(ADMIN_DEVICES_PATH),
  });
  const devices = query.data ?? [];

  const signOut = useMutation({
    mutationFn: (run) => run(),
    onSuccess: () => toast.success("Đã đăng xuất thiết bị."),
    onError: () => toast.error("Không đăng xuất được. Vui lòng thử lại."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
  // The error is already on screen as a toast; the dialog only has to close.
  const run = (action) => signOut.mutateAsync(action).catch(() => {});

  function askOne(device) {
    confirm({
      title: `Đăng xuất ${device.name}?`,
      description: device.is_current
        ? "Đây là thiết bị bạn đang dùng. Bạn sẽ phải đăng nhập lại."
        : "Thiết bị đó mất quyền vào trang quản trị ngay lập tức.",
      confirmLabel: "Đăng xuất",
      onConfirm: async () => {
        if (!device.is_current) {
          await run(() => adminDelete(`${ADMIN_DEVICES_PATH}/${device.id}`));
          return;
        }
        try {
          await logout();
          router.replace(ADMIN_ROUTES.login);
        } catch {
          toast.error("Không đăng xuất được. Vui lòng thử lại.");
        }
      },
    });
  }

  function askOthers() {
    confirm({
      title: "Đăng xuất tất cả thiết bị khác?",
      description:
        "Chỉ thiết bị này còn đăng nhập. App điện thoại và Claude Code cũng phải đăng nhập lại.",
      confirmLabel: "Đăng xuất tất cả",
      onConfirm: () =>
        run(() => adminCreate(`${ADMIN_DEVICES_PATH}/revoke-others`, {})),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Thiết bị đăng nhập"
        description="Mọi trình duyệt, điện thoại và máy tính đang đăng nhập tài khoản này."
        actions={
          devices.length > 1 ? (
            <Button variant="destructive" size="sm" onClick={askOthers}>
              <LogOut aria-hidden="true" />
              Đăng xuất thiết bị khác
            </Button>
          ) : null
        }
      />
      <AdminCard
        title="Đang đăng nhập"
        description="Thấy thiết bị lạ? Đăng xuất nó, rồi đổi mật khẩu bằng “Quên mật khẩu” trên website."
        bodyClassName="p-0"
      >
        {devices.length ? (
          <ul className="divide-y divide-admin-border">
            {devices.map((device) => (
              <DeviceRow key={device.id} device={device} onSignOut={askOne} />
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-admin-muted">
            {query.isError ? "Không tải được danh sách thiết bị." : "Đang tải…"}
          </p>
        )}
      </AdminCard>
      {dialog}
    </div>
  );
}
