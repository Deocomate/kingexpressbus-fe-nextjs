import { BusArt } from "@/components/client/travel/travel-art";

/** Shared loading / empty / error states for client flows. */
export function FeedbackLoading({ label }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center"
    >
      <div className="ksb-loading-bus" aria-hidden="true">
        <BusArt className="w-20" />
      </div>
      <p className="font-medium text-muted">{label}</p>
    </div>
  );
}

function Message({ title, description, action, role, className }) {
  return (
    <div role={role} className={`border-l-4 py-2 pl-5 ${className}`}>
      <h2 className="ksb-heading-sm">{title}</h2>
      {description ? <p className="mt-1 max-w-prose text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function FeedbackEmpty(props) {
  return <Message {...props} className="border-brand-500" />;
}

export function FeedbackError(props) {
  return <Message {...props} role="alert" className="border-danger" />;
}
