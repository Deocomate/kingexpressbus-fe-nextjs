"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Pencil, Plus } from "lucide-react";
import { getBookingCounts } from "@/services/admin-bookings";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/admin/data-table/data-table";
import {
  DateCell,
  DateTimeCell,
} from "@/components/admin/data-table/date-time-cells";
import {
  BookingCodeCell,
  CopyableText,
  BookingPaymentCell,
  BookingStatusCell,
} from "@/views/admin/bookings/booking-table-cells";
import { AdminCard } from "@/components/admin/admin-card";
import { BookingDetailDialog } from "@/views/admin/bookings/booking-detail-sheet";
import { BookingFormDialog } from "@/views/admin/bookings/booking-form";

const TABS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

const currency = new Intl.NumberFormat("vi-VN");

export function BookingsSection() {
  const [tab, setTab] = useState("all");
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const tableHandle = useRef(null);

  const { data: counts, refetch: refetchCounts } = useQuery({
    queryKey: ["admin-booking-counts"],
    queryFn: getBookingCounts,
  });

  function refreshAll() {
    tableHandle.current?.invalidate();
    refetchCounts();
  }

  const columns = [
    {
      accessorKey: "booking_code",
      header: "Mã vé",
      cell: ({ getValue }) => <BookingCodeCell code={getValue()} />,
    },
    { accessorKey: "customer_name", header: "Khách hàng" },
    {
      accessorKey: "customer_phone",
      header: "Điện thoại",
      cell: ({ getValue }) => <CopyableText value={getValue()} />,
    },
    {
      accessorKey: "created_at",
      header: "Ngày đặt",
      cell: ({ getValue }) => <DateTimeCell value={getValue()} />,
    },
    {
      accessorKey: "booking_date",
      header: "Ngày đi",
      cell: ({ row }) => (
        <DateCell
          value={row.original.booking_date}
          time={row.original.trip_start_time}
        />
      ),
    },
    { accessorKey: "quantity", header: "SL" },
    {
      accessorKey: "total_price",
      header: "Tổng tiền",
      cell: ({ getValue }) => `${currency.format(getValue())}đ`,
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <BookingStatusCell
          booking={row.original}
          onChanged={refreshAll}
          onView={() => setViewing(row.original)}
        />
      ),
    },
    {
      accessorKey: "payment_status",
      header: "Thanh toán",
      cell: ({ row }) => <BookingPaymentCell booking={row.original} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="Xem"
            onClick={() => setViewing(row.original)}
          >
            <Eye className="size-3.5" />
          </Button>
          {row.original.status !== "cancelled" &&
          row.original.status !== "completed" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Sửa"
              onClick={() => setEditing(row.original)}
            >
              <Pencil className="size-3.5" />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Đặt vé"
        description="Quản lý đặt vé và trạng thái chuyến đi"
        actions={
          <Button type="button" size="sm" onClick={() => setCreating(true)}>
            <Plus className="size-3.5" />
            Tạo đặt vé
          </Button>
        }
        filters={
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                  {counts ? ` (${counts[t.value]})` : ""}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
      />

      <AdminCard title="Danh sách đặt vé" bodyClassName="p-0">
        <DataTable
          resourcePath="/admin/bookings"
          columns={columns}
          enableSelection={false}
          extraParams={{ status: tab === "all" ? undefined : tab }}
          onReady={(h) => {
            tableHandle.current = h;
          }}
        />
      </AdminCard>

      <BookingDetailDialog
        booking={viewing}
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        onChanged={() => {
          refreshAll();
          setViewing(null);
        }}
      />
      <BookingFormDialog
        open={!!editing}
        editing={editing}
        onOpenChange={(open) => !open && setEditing(null)}
        onSaved={refreshAll}
      />
      <BookingFormDialog
        open={creating}
        editing={null}
        onOpenChange={setCreating}
        onSaved={refreshAll}
      />
    </div>
  );
}
