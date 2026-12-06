/**
 * Contact-page scoped styles (embedded map sizing).
 */
export function ContactPageStyles() {
  return (
    <style>{`
      .contact-map-wrap {
        position: relative;
        overflow: hidden;
        border-radius: 16px;
        min-height: 320px;
      }

      .contact-map-wrap iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
      }

    `}</style>
  );
}
