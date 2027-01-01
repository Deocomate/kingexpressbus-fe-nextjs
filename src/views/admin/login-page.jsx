import { Suspense } from "react";
import Image from "next/image";
import { BarChart3, Bus, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/login-form";

export const metadata = {
  title: "Đăng nhập quản trị — King Express Bus",
  robots: { index: false, follow: false },
};

const HIGHLIGHTS = [
  { icon: Bus, text: "Quản lý tuyến, chuyến xe và đội xe tập trung" },
  { icon: BarChart3, text: "Theo dõi đặt vé và doanh thu theo thời gian thực" },
  { icon: ShieldCheck, text: "Chỉ tài khoản quản trị mới truy cập được" },
];

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen bg-admin-bg lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="relative hidden overflow-hidden bg-admin-sidebar lg:block">
        <Image
          src="/assets/client/images/city_imgs/sapa.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-30"
        />
        <div
          className="absolute inset-0 bg-linear-to-br from-admin-sidebar via-admin-sidebar/85 to-admin-sidebar/40"
          aria-hidden="true"
        />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo */}
            <img
              src="/assets/client/images/web-information/logo.jpg"
              alt=""
              className="size-11 rounded-admin-md object-cover ring-2 ring-admin-brand/70"
            />
            <div>
              <p className="text-base font-extrabold">King Express Bus</p>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-admin-brand">
                Quản trị
              </p>
            </div>
          </div>
          <div className="max-w-md">
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
              Vận hành nhà xe, gọn trong một bảng điều khiển.
            </h2>
            <ul className="mt-8 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-3 text-sm text-white/80"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-admin-sm bg-white/10 text-admin-brand">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/50">
            © {new Date().getFullYear()} King Express Bus
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo */}
            <img
              src="/assets/client/images/web-information/logo.jpg"
              alt=""
              className="size-10 rounded-admin-md object-cover"
            />
            <p className="text-base font-extrabold text-admin-ink">
              King Express Bus
            </p>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-admin-ink">
            Đăng nhập quản trị
          </h1>
          <p className="mt-1.5 text-sm text-admin-muted">
            Dùng tài khoản quản trị để vào bảng điều khiển.
          </p>
          <div className="mt-8 rounded-admin-lg border border-admin-border bg-admin-surface p-6 shadow-xs">
            {/* The form reads ?ly-do= in the browser. */}
            <Suspense>
              <AdminLoginForm />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  );
}
