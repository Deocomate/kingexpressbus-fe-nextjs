import { RootDocument, rootMetadata, rootViewport } from "@/components/root-document";

export const metadata = rootMetadata;
export const viewport = rootViewport;

// Root for the unprefixed pages: "/" (locale redirect) and the fixed SePay
// gateway return/redirect URLs. They are Vietnamese-only.
export default function BareRootLayout({ children }) {
  return <RootDocument lang="vi">{children}</RootDocument>;
}
