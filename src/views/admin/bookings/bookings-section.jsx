"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  Eye,
  Pencil,
  Plus,
  SlidersHorizontal,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminTrashBookings,
  adminUntrashBooking,
  getBookingCounts,
} from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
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
  BookingTrashCell,
  CopyBookingInfoButton,
  ticketCountLabel,
} from "@/views/admin/bookings/booking-table-cells";
import { useIsPhone } from "@/hooks/use-media-query";
import { AdminCard } from "@/components/admin/admin-card";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { ResourceSelect } from "@/components/admin/resource-select";
import { DateRangePicker, toApiDate } from "@/components/admin/date-picker";
import { BookingCard } from "@/views/admin/bookings/booking-card";
import { BookingDetailDialog } from "@/views/admin/bookings/booking-detail-sheet";
import { QuickTicketDialog } from "@/views/admin/bookings/quick-ticket-dialog";
import { BookingFormDialog } from "@/views/admin/bookings/booking-form";
import {
  BookingPaidMailDialog,
  paidMailBlocker,
} from "@/views/admin/bookings/booking-paid-mail-dialog";
import { BookingPaymentDialog } from "@/views/admin/bookings/booking-payment-dialog";
import { BookingTicketDialog } from "@/views/admin/bookings/booking-ticket-dialog";
import {
  BookingContactCell,
  getContactName,
} from "@/views/admin/bookings/booking-contact-cell";

const TABS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "cancelled", label: "Đã hủy" },
  { value: "trash", label: "Thùng rác" },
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

/** When the customer booked: "Hôm nay 19:12" / "Hôm qua 08:05" / "18/12 21:40". */
function BookedAt({ value }) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const dayKey = toApiDate(d);
  const today = dayFromToday(0);
  const label =
    dayKey === today
      ? "Hôm nay"
      : dayKey === dayFromToday(-1)
        ? "Hôm qua"
        : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}${d.getFullYear() !== new Date().getFullYear() ? `/${d.getFullYear()}` : ""}`;
  return (
    <span
      title={`Đặt lúc ${d.toLocaleString("vi-VN")}`}
      className={
        dayKey === today
          ? "inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-admin-primary-soft px-1.5 py-0.5 text-xs font-semibold text-admin-primary"
          : "inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-admin-bg px-1.5 py-0.5 text-xs font-medium text-admin-ink"
      }
    >
      <CalendarClock className="size-3" />
      Đặt {label} {time}
    </span>
  );
}

function PriceCell({ booking }) {
  const { total_price: total, paid_amount: paid, payment_status } = booking;
  return (
    <div className="flex flex-col gap-0.5 whitespace-nowrap">
      <span className="font-semibold tabular-nums text-admin-ink">
        {currency.format(total)}đ
      </span>
      {payment_status === "paid" && paid != null && paid !== total ? (
        <span className="text-xs font-medium tabular-nums text-admin-success">
          Thu {currency.format(paid)}đ
        </span>
      ) : null}
      <span className="text-xs text-admin-muted">
        {ticketCountLabel(booking)}
      </span>
    </div>
  );
}

function TripCell({ booking }) {
  return (
    <BookingRouteCell booking={booking}>
      <DateCell value={booking.booking_date} time={booking.trip_start_time} />
    </BookingRouteCell>
  );
}

const canIssue = (booking) => booking.status !== "cancelled";
const canEdit = (booking) =>
  booking.status !== "cancelled" && booking.status !== "completed";

export function BookingsSection() {
  const isPhone = useIsPhone();
  const [showFilters, setShowFilters] = useState(false);
  const [tab, setTab] = useState("all");
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [quickCreating, setQuickCreating] = useState(false);
  const [collecting, setCollecting] = useState(null);
  const [ticketFor, setTicketFor] = useState(null);
  const [mailFor, setMailFor] = useState(null);
  const [routeId, setRouteId] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const tableHandle = useRef(null);

  const tripFilters = {
    route_id: routeId ?? undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    created_from: createdFrom || undefined,
    created_to: createdTo || undefined,
  };
  const hasTripFilters =
    routeId != null || !!dateFrom || !!dateTo || !!createdFrom || !!createdTo;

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
    setCreatedFrom("");
    setCreatedTo("");
  }

  function refreshAll() {
    tableHandle.current?.invalidate();
    refetchCounts();
  }

  const inTrash = tab === "trash";
  const showFields = !isPhone || showFilters;

  /** Soft delete; the toast offers an undo (single booking). */
  async function moveToTrash(ids) {
    if (!ids.length) return;
    try {
      const res = await adminTrashBookings(ids, getContactName() || null);
      refreshAll();
      toast.success(`Đã chuyển ${res.count} vé vào thùng rác`, {
        action:
          ids.length === 1
            ? {
                label: "Hoàn tác",
                onClick: async () => {
                  try {
                    await adminUntrashBooking(ids[0]);
                    refreshAll();
                  } catch (err) {
                    toast.error(getErrorMessage(err, "Không thể hoàn tác."));
                  }
                },
              }
            : undefined,
      });
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể xóa vé."));
    }
  }

  function renderStatus(booking) {
    return inTrash ? (
      <BookingTrashCell booking={booking} onChanged={refreshAll} />
    ) : (
      <div className="flex flex-col items-start gap-1.5 max-md:items-end">
        <BookingStatusCell
          booking={booking}
          onChanged={refreshAll}
          onView={() => setViewing(booking)}
        />
        <BookingPaymentCell
          booking={booking}
          className="max-md:items-end"
          onEdit={() => setCollecting(booking)}
          onChanged={refreshAll}
        />
      </div>
    );
  }

  function renderCard(booking) {
    return (
      <BookingCard
        booking={booking}
        bookedAt={<BookedAt value={booking.created_at} />}
        contact={<BookingContactCell booking={booking} onSaved={refreshAll} />}
        trip={<TripCell booking={booking} />}
        price={<PriceCell booking={booking} />}
        status={renderStatus(booking)}
        onView={() => setViewing(booking)}
        onTicket={
          !inTrash && canIssue(booking) ? () => setTicketFor(booking) : null
        }
        onEdit={!inTrash && canEdit(booking) ? () => setEditing(booking) : null}
        onTrash={inTrash ? null : () => moveToTrash([booking.id])}
      />
    );
  }

  // Cells read handlers through a ref so `columns` stays the same object
  // between renders. New column objects make TanStack remount every cell,
  // which closed/reset the note popover while someone was typing in it.
  const handlers = useRef({});
  handlers.current = { refreshAll, moveToTrash, renderStatus };

  const columns = useMemo(() => {
    const refreshAll = () => handlers.current.refreshAll();
    const moveToTrash = (ids) => handlers.current.moveToTrash(ids);
    return [
      {
        accessorKey: "booking_code",
        header: "Mã vé",
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <BookingCodeCell code={row.original.booking_code} />
            <BookedAt value={row.original.created_at} />
          </div>
        ),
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
        cell: ({ row }) => <TripCell booking={row.original} />,
      },
      {
        accessorKey: "total_price",
        header: "Tổng tiền",
        cell: ({ row }) => <PriceCell booking={row.original} />,
      },
      {
        accessorKey: "status",
        header: "Trạng thái",
        cell: ({ row }) => handlers.current.renderStatus(row.original),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex justify-end gap-0.5">
            <CopyBookingInfoButton booking={row.original} />
            {!inTrash && canIssue(row.original) ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Xuất vé (ảnh)"
                title="Xuất vé dạng ảnh gửi khách"
                onClick={() => setTicketFor(row.original)}
              >
                <Ticket className="size-3.5" />
              </Button>
            ) : null}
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
            {!inTrash && canEdit(row.original) ? (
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
            {!inTrash ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-admin-muted hover:text-admin-danger"
                aria-label="Xóa (chuyển vào thùng rác)"
                title="Xóa (chuyển vào thùng rác)"
                onClick={() => moveToTrash([row.original.id])}
              >
                <Trash2 className="size-3.5" />
              </Button>
            ) : null}
          </div>
        ),
      },
    ];
  }, [inTrash]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Đặt vé"
        description="Quản lý đặt vé và trạng thái chuyến đi"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCreating(true)}
            >
              <Plus className="size-3.5" />
              Tạo đặt vé
            </Button>
            <Button
              type="button"
              size="sm"
              title="Tạo và xuất vé ngay cho khách đặt qua WhatsApp"
              onClick={() => setQuickCreating(true)}
            >
              <Ticket className="size-3.5" />
              Vé nhanh
            </Button>
          </div>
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
          {showFields ? (
            <>
              <FilterField label="Tuyến" className="md:max-w-xs">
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
              <FilterField
                label="Ngày đi"
                className="min-w-full md:min-w-[19rem] md:max-w-sm"
              >
                <DateRangePicker
                  startDate={dateFrom}
                  endDate={dateTo}
                  onStartChange={setDateFrom}
                  onEndChange={setDateTo}
                />
              </FilterField>
              <FilterField
                label="Ngày đặt"
                className="min-w-full md:min-w-[19rem] md:max-w-sm"
              >
                <DateRangePicker
                  startDate={createdFrom}
                  endDate={createdTo}
                  onStartChange={setCreatedFrom}
                  onEndChange={setCreatedTo}
                />
              </FilterField>
            </>
          ) : null}
          <div className="flex flex-wrap gap-1.5 max-md:grid max-md:w-full max-md:grid-cols-2">
            {(() => {
              const today = dayFromToday(0);
              const active = createdFrom === today && createdTo === today;
              return (
                <Button
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="h-10"
                  onClick={() => {
                    setCreatedFrom(active ? "" : today);
                    setCreatedTo(active ? "" : today);
                  }}
                >
                  Đặt hôm nay
                </Button>
              );
            })()}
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
            {isPhone ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-expanded={showFields}
                onClick={() => setShowFilters((open) => !open)}
              >
                <SlidersHorizontal className="size-3.5" />
                Bộ lọc
              </Button>
            ) : null}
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
          renderCard={renderCard}
          enableSelection={!inTrash}
          onBulkDelete={inTrash ? undefined : moveToTrash}
          extraParams={{
            status: tab === "all" || inTrash ? undefined : tab,
            trash: inTrash ? true : undefined,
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
        onSendPaidMail={() => setMailFor(viewing)}
      />
      <QuickTicketDialog
        open={quickCreating}
        onOpenChange={setQuickCreating}
        onCreated={(booking) => {
          setQuickCreating(false);
          refreshAll();
          setTicketFor(booking);
        }}
      />
      <BookingTicketDialog
        booking={ticketFor}
        open={!!ticketFor}
        onOpenChange={(open) => !open && setTicketFor(null)}
      />
      <BookingPaymentDialog
        booking={collecting}
        open={!!collecting}
        onOpenChange={(open) => !open && setCollecting(null)}
        onSaved={(updated, justPaid) => {
          refreshAll();
          if (justPaid && updated && !paidMailBlocker(updated)) {
            setMailFor(updated);
          }
        }}
      />
      <BookingPaidMailDialog
        booking={mailFor}
        onClose={() => setMailFor(null)}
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
