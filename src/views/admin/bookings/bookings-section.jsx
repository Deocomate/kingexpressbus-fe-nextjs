"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Pencil, Plus, X } from "lucide-react";
import { getBookingCounts } from "@/services/admin-bookings";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/admin/data-table/data-table";
import { DateCell } from "@/components/admin/data-table/date-time-cells";
import {
  BookingCodeCell,
  CopyableText,
  BookingPaymentCell,
  BookingRouteCell,
  BookingStatusCell,
} from "@/views/admin/bookings/booking-table-cells";
import { AdminCard } from "@/components/admin/admin-card";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { ResourceSelect } from "@/components/admin/resource-select";
import { DateRangePicker, toApiDate } from "@/components/admin/date-picker";
import { BookingDetailDialog } from "@/views/admin/bookings/booking-detail-sheet";
import { BookingFormDialog } from "@/views/admin/bookings/booking-form";
import { BookingPaymentDialog } from "@/views/admin/bookings/booking-payment-dialog";
import { BookingContactCell } from "@/views/admin/bookings/booking-contact-cell";

const TABS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

const currency = new Intl.NumberFormat("vi-VN");

function dayFromToday(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toApiDate(d);
}

const QUICK_DAYS = [
  { label: "Hôm nay", offset: 0 },
  { label: "Ngày mai", offset: 1 },
];

/** "Đặt lúc HH:mm dd/MM/yyyy" under the departure date. */
function BookedAt({ value }) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const text = d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return (
    <span className="whitespace-nowrap text-xs text-admin-muted">
      Đặt lúc {text}
    </span>
  );
}

export function BookingsSection() {
  const [tab, setTab] = useState("all");
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [collecting, setCollecting] = useState(null);
  const [routeId, setRouteId] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const tableHandle = useRef(null);

  const tripFilters = {
    route_id: routeId ?? undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  };
  const hasTripFilters = routeId != null || !!dateFrom || !!dateTo;

  const { data: counts, refetch: refetchCounts } = useQuery({
    queryKey: ["admin-booking-counts", tripFilters],
    queryFn: () => getBookingCounts(tripFilters),
  });

  function setSingleDay(day) {
    setDateFrom(day);
    setDateTo(day);
  }

  function clearTripFilters() {
    setRouteId(null);
    setDateFrom("");
    setDateTo("");
  }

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
    {
      accessorKey: "customer_name",
      header: "Khách hàng",
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-0.5">
          <span className="font-medium text-admin-ink">
            {row.original.customer_name}
          </span>
          <span className="-ml-1.5 text-xs text-admin-muted">
            <CopyableText value={row.original.customer_phone} />
          </span>
          <BookingContactCell booking={row.original} onSaved={refreshAll} />
        </div>
      ),
    },
    {
      accessorKey: "booking_date",
      header: "Chuyến đi",
      cell: ({ row }) => (
        <BookingRouteCell booking={row.original}>
          <DateCell
            value={row.original.booking_date}
            time={row.original.trip_start_time}
          />
        </BookingRouteCell>
      ),
    },
    {
      accessorKey: "total_price",
      header: "Tổng tiền",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 whitespace-nowrap">
          <span className="font-semibold tabular-nums text-admin-ink">
            {currency.format(row.original.total_price)}đ
          </span>
          {row.original.payment_status === "paid" &&
          row.original.paid_amount != null &&
          row.original.paid_amount !== row.original.total_price ? (
            <span className="text-xs font-medium tabular-nums text-admin-success">
              Thu {currency.format(row.original.paid_amount)}đ
            </span>
          ) : null}
          <span className="text-xs text-admin-muted">
            {row.original.quantity} vé
          </span>
          <BookedAt value={row.original.created_at} />
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Trạng thái",
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1.5">
          <BookingStatusCell
            booking={row.original}
            onChanged={refreshAll}
            onView={() => setViewing(row.original)}
          />
          <BookingPaymentCell
            booking={row.original}
            onEdit={() => setCollecting(row.original)}
          />
        </div>
      ),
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
        <FilterBar>
          <FilterField label="Tuyến" className="max-w-xs">
            <ResourceSelect
              resourcePath="/admin/routes"
              labelKey="name"
              value={routeId}
              onChange={setRouteId}
              placeholder="Tất cả tuyến"
              allowClear
              clearLabel="Tất cả tuyến"
            />
          </FilterField>
          <FilterField label="Ngày đi" className="min-w-[19rem] max-w-sm">
            <DateRangePicker
              startDate={dateFrom}
              endDate={dateTo}
              onStartChange={setDateFrom}
              onEndChange={setDateTo}
            />
          </FilterField>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DAYS.map((d) => {
              const day = dayFromToday(d.offset);
              const active = dateFrom === day && dateTo === day;
              return (
                <Button
                  key={d.label}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="h-10"
                  onClick={() => setSingleDay(active ? "" : day)}
                >
                  {d.label}
                </Button>
              );
            })}
            {hasTripFilters ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-10"
                onClick={clearTripFilters}
              >
                <X className="size-3.5" />
                Xóa lọc
              </Button>
            ) : null}
          </div>
        </FilterBar>
        <DataTable
          resourcePath="/admin/bookings"
          columns={columns}
          enableSelection={false}
          extraParams={{
            status: tab === "all" ? undefined : tab,
            ...tripFilters,
          }}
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
        onEditPayment={() => {
          setCollecting(viewing);
          setViewing(null);
        }}
      />
      <BookingPaymentDialog
        booking={collecting}
        open={!!collecting}
        onOpenChange={(open) => !open && setCollecting(null)}
        onSaved={refreshAll}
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
