"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/services/api-base";
import { adminLogin } from "@/services/admin-auth";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { LOCATION_DENIED, readLocation } from "@/utils/admin-location";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  remember: z.boolean(),
});

const DENIED_TEXT =
  "Trình duyệt đang chặn vị trí nên không đăng nhập được. Bấm biểu tượng bên trái thanh địa chỉ, cho phép Vị trí, rồi thử lại.";
const UNAVAILABLE_TEXT =
  "Chưa lấy được vị trí của máy. Hãy bật Vị trí (Location) trong cài đặt máy, kiểm tra mạng rồi thử lại.";

// Why the auth gate sent the user here.
const REASONS = {
  "vi-tri": "Bạn đã bị đăng xuất vì trình duyệt không cho phép lấy vị trí.",
  "het-phien": "Phiên đăng nhập đã hết hạn hoặc bị đăng xuất từ thiết bị khác.",
};

function loginErrorText(err) {
  const status = err instanceof ApiError ? err.status : 0;
  if (status === 401 || status === 403) {
    return "Email hoặc mật khẩu không đúng, hoặc tài khoản không có quyền quản trị.";
  }
  if (status === 429) {
    return "Thử quá nhiều lần. Đợi một phút rồi thử lại.";
  }
  return "Đăng nhập thất bại. Vui lòng thử lại.";
}

export function AdminLoginForm() {
  const router = useRouter();
  const reason = REASONS[useSearchParams().get("ly-do")];
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });
  const { isSubmitting, isSubmitted } = form.formState;

  async function onSubmit(values) {
    setFormError(null);
    let location;
    try {
      location = await readLocation();
    } catch (why) {
      setFormError(why === LOCATION_DENIED ? DENIED_TEXT : UNAVAILABLE_TEXT);
      return;
    }
    try {
      await adminLogin({ ...values, location });
      router.replace(ADMIN_ROUTES.dashboard);
      router.refresh();
    } catch (err) {
      setFormError(loginErrorText(err));
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        {reason && !isSubmitted ? (
          <p role="status" className="text-sm font-medium text-admin-ink">
            {reason}
          </p>
        ) : null}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input {...field} type="email" autoComplete="username" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="password"
                  autoComplete="current-password"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="remember"
          render={({ field }) => (
            <FormItem className="flex items-center gap-2 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              </FormControl>
              <FormLabel className="cursor-pointer font-normal">
                Ghi nhớ đăng nhập trong 30 ngày
              </FormLabel>
            </FormItem>
          )}
        />
        {formError ? (
          <p role="alert" className="text-sm font-medium text-admin-danger">
            {formError}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
        <p className="flex items-start gap-2 text-xs text-admin-muted">
          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Cần cho phép lấy vị trí để đăng nhập. Vị trí được lưu cùng thiết bị để
          phát hiện đăng nhập lạ.
        </p>
      </form>
    </Form>
  );
}
