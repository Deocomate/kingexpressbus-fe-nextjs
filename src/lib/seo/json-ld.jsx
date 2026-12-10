/**
 * Server-safe JSON-LD script tag.
 * @param {{ data: object | object[] }} props
 */
export function JsonLd({ data }) {
  const payload = (Array.isArray(data) ? data : [data]).filter(Boolean);
  if (!payload.length) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // Escape "<" so CMS text containing "</script>" cannot break out.
        __html: JSON.stringify(payload.length === 1 ? payload[0] : payload).replace(
          /</g,
          "\\u003c",
        ),
      }}
    />
  );
}
