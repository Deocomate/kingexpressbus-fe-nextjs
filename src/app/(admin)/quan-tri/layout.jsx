import "react-day-picker/style.css";
import { Toaster } from "@/components/ui/sonner";
import { RootDocument, rootMetadata, rootViewport } from "@/components/root-document";

export const metadata = {
  ...rootMetadata,
  title: "King Express Bus — Quản trị",
  robots: { index: false, follow: false },
};
export const viewport = rootViewport;

// Shell root for every /quan-tri/* route, including the unauthenticated
// login page — sidebar/topbar/auth-gate live one level down in
// (dashboard)/layout.tsx so the login screen doesn't render them.
// Admin tokens live in admin.css, imported via globals.css for Tailwind.
export default function AdminRootLayout({ children }) {
  return (
    <RootDocument lang="vi">
      <div className="admin-shell">
        {children}
        <Toaster />
      </div>
    </RootDocument>
  );
}
