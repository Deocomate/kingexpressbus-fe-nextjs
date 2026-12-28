"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareText, PhoneCall, StickyNote } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateBookingStaffNote } from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { useAdminUser } from "@/components/admin/auth-gate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/utils/cn";

// Who is using this browser ("Long", "Thảo"…). Kept per device rather than
// taken from the login, so people sharing one admin account still sign
// their own "đã liên hệ".
const NAME_KEY = "keb-admin-contact-name";
const NAMES_KEY = "keb-admin-contact-names";
const NAME_EVENT = "keb-admin-contact-name-change";

/** Name of the person using this browser (set the first time they mark a contact). */
export function getContactName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

function readNames() {
  try {
    const list = JSON.parse(localStorage.getItem(NAMES_KEY) || "[]");
    return Array.isArray(list) ? list.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function useContactName() {
  const user = useAdminUser();
  const [name, setNameState] = useState("");
  const [names, setNames] = useState([]);

  useEffect(() => {
    // Every row has its own copy; re-read when any row saves a name.
    function load() {
      setNameState(localStorage.getItem(NAME_KEY) || "");
      setNames(readNames());
    }
    load();
    window.addEventListener(NAME_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(NAME_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  function setName(value) {
    const clean = value.trim();
    if (!clean) return;
    localStorage.setItem(NAME_KEY, clean);
    const next = [clean, ...readNames().filter((n) => n !== clean)].slice(0, 6);
    localStorage.setItem(NAMES_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(NAME_EVENT));
  }

  return { name, names, setName, fallback: user?.name ?? "" };
}

function formatShort(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/**
 * "Thảo đã liên hệ · 17:05 20/12" + internal note, under the customer.
 * One click marks contacted (signed with this device's name); clicking the
 * chip or the note opens a small editor.
 */
export function BookingContactCell({ booking, onSaved }) {
  const { name, names, setName, fallback } = useContactName();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [contacted, setContacted] = useState(false);
  const [note, setNote] = useState("");
  // Opened from the "Đã liên hệ" button: pre-tick it.
  const [markOnOpen, setMarkOnOpen] = useState(false);

  // Fill the editor once when it opens — never again while it is open, so a
  // background refresh of the list cannot wipe what is being typed.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      setDraftName(booking.contacted_by || name || fallback);
      setContacted(!!booking.contacted_by || markOnOpen);
      setNote(booking.staff_note ?? "");
    }
    wasOpen.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [open]);

  function close() {
    setOpen(false);
    setMarkOnOpen(false);
  }

  async function save(body, message) {
    if (saving) return;
    setSaving(true);
    // Never fail silently: a request that hangs ends in an error toast.
    const timeout = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Máy chủ không phản hồi, vui lòng thử lại.")),
        15000,
      ),
    );
    try {
      await Promise.race([
        adminUpdateBookingStaffNote(booking.id, body),
        timeout,
      ]);
      toast.success(message);
      close();
      onSaved?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể lưu ghi chú."));
    } finally {
      setSaving(false);
    }
  }

  function quickMark() {
    if (!name) {
      // First time on this device: ask who is contacting.
      setMarkOnOpen(true);
      setOpen(true);
      return;
    }
    save({ contacted_by: name }, `Đã ghi: ${name} đã liên hệ`);
  }

  function submit() {
    const who = draftName.trim();
    if (contacted && !who) {
      toast.error("Nhập tên người đã liên hệ.");
      return;
    }
    if (who) setName(who);
    const body = { staff_note: note.trim() || null };
    if (contacted) {
      body.contacted_by = who;
    } else if (booking.contacted_by) {
      body.contacted_by = null;
    }
    save(body, "Đã lưu ghi chú");
  }

  const chipNames = [...new Set([...names, fallback].filter(Boolean))];

  const editor = (
    <PopoverContent className="w-80 space-y-3" align="start">
      <div className="space-y-1.5">
        <Label htmlFor={`contact-name-${booking.id}`}>Người liên hệ</Label>
        <Input
          id={`contact-name-${booking.id}`}
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="VD: Long, Thảo"
          maxLength={64}
        />
        {chipNames.length > 1 ? (
          <div className="flex flex-wrap gap-1">
            {chipNames.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDraftName(n)}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs",
                  draftName === n
                    ? "border-admin-primary bg-admin-primary-soft text-admin-primary"
                    : "border-admin-border text-admin-muted hover:text-admin-ink",
                )}
              >
                {n}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-current"
          checked={contacted}
          onChange={(e) => setContacted(e.target.checked)}
        />
        Đã liên hệ khách
      </label>

      <div className="space-y-1.5">
        <Label htmlFor={`staff-note-${booking.id}`}>Ghi chú nội bộ</Label>
        <Textarea
          id={`staff-note-${booking.id}`}
          autoFocus={!!name}
          rows={3}
          className="min-h-20"
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
          }}
          placeholder="VD: đã nhắn Zalo, khách hẹn đón 17:30 tại khách sạn"
        />
        <p className="text-xs text-admin-muted">
          Chỉ admin thấy. Ctrl + Enter để lưu.
        </p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={close}>
          Hủy
        </Button>
        <Button type="button" size="sm" disabled={saving} onClick={submit}>
          {saving ? "Đang lưu…" : "Lưu"}
        </Button>
      </div>
    </PopoverContent>
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
    >
      <PopoverAnchor asChild>
        <div className="flex max-w-56 flex-col max-md:max-w-full items-start gap-1">
          {booking.contacted_by ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              title="Sửa liên hệ / ghi chú"
              className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-left hover:opacity-80"
            >
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-admin-success-soft px-2 py-0.5 text-xs font-medium text-admin-success">
                <PhoneCall className="size-3" />
                {booking.contacted_by} đã liên hệ
              </span>
              <span className="whitespace-nowrap text-[11px] text-admin-muted">
                {formatShort(booking.contacted_at)}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={saving}
                onClick={quickMark}
                title={
                  name ? `Ghi "${name} đã liên hệ"` : "Đánh dấu đã liên hệ"
                }
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-admin-border-strong px-2 py-0.5 text-xs text-admin-muted max-md:min-h-10 max-md:px-4 max-md:text-sm hover:border-admin-primary hover:text-admin-primary disabled:opacity-50"
              >
                <PhoneCall className="size-3" />
                Đã liên hệ
              </button>
              {!booking.staff_note ? (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label="Thêm ghi chú"
                  className="inline-flex size-6 items-center justify-center rounded-full max-md:size-10 text-admin-muted hover:bg-admin-bg hover:text-admin-ink"
                >
                  <MessageSquareText className="size-3.5" />
                </button>
              ) : null}
            </div>
          )}
          {booking.staff_note ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              title={booking.staff_note}
              className="flex items-start gap-1 rounded text-left text-xs text-admin-ink hover:bg-admin-bg"
            >
              <StickyNote className="mt-0.5 size-3 shrink-0 text-admin-warn" />
              <span className="line-clamp-2 whitespace-pre-line">
                {booking.staff_note}
              </span>
            </button>
          ) : null}
        </div>
      </PopoverAnchor>
      {editor}
    </Popover>
  );
}
