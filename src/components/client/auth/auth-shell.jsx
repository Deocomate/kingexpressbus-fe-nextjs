import Image from "next/image";

/** Sign-in family layout: form on one side, a photo filling the other. */
export function AuthShell({ title, subtitle, children }) {
  return (
    <main className="grid lg:min-h-[calc(100dvh-8rem)] lg:grid-cols-2">
      <div className="flex items-center px-4 py-12 sm:px-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <h1 className="ksb-heading-lg">{title}</h1>
          {subtitle ? <p className="mt-2 text-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden bg-panel lg:block">
        <Image
          src="/assets/client/images/city_imgs/lao-cai-sa-pa.jpg"
          alt=""
          fill
          sizes="50vw"
          className="object-cover"
        />
      </div>
    </main>
  );
}
