"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CircleNotch, WarningCircle } from "@phosphor-icons/react";
import { brand, contact } from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { GoogleSchedulingButton } from "@/components/GoogleSchedulingButton";
import { StickerBurst, StickerPill, StickerStack } from "@/components/graphics/BrandStickers";
import { CrewMascot } from "@/components/graphics/CrewMascot";
import { cn } from "@/lib/utils";
import { trackLead } from "@/lib/analytics";

type Status = "idle" | "sending" | "sent" | "error";

const field =
  "w-full rounded-xl border border-rule bg-[#f7f9f2] px-4 text-base text-ink placeholder:text-soft outline-none transition-[border-color,background-color,box-shadow] duration-200 hover:border-sage focus:border-leaf focus:bg-white focus:ring-4 focus:ring-neon/30 [&:user-invalid]:border-red-500 [&:user-invalid]:bg-red-50/60 [&:user-invalid]:focus:ring-red-500/15";
const inputClasses = cn(field, "h-12");
const labelClasses = "text-sm font-medium text-ink";

type Props = {
  /** Compact layout for hero (slightly tighter padding / fewer rows). */
  compact?: boolean;
  /** Show schedule CTA above the form. */
  showSchedule?: boolean;
  stickerLabel?: string;
  /** Card title above the fields. */
  eyeline?: string;
  /** Prefix for input ids when multiple forms can exist. */
  idPrefix?: string;
  className?: string;
};

/**
 * White form card for light surfaces. Posts the fields as JSON to
 * /api/contact and swaps to a thank-you state on success.
 */
export function ContactFormCard({
  compact = false,
  showSchedule = true,
  stickerLabel = "Let's grow",
  eyeline = contact.formDivider,
  idPrefix = "contact",
  className,
}: Props) {
  const fid = (name: string) => `${idPrefix}-${name}`;
  const [status, setStatus] = useState<Status>("idle");
  const cardRef = useRef<HTMLDivElement>(null);
  /** Card height when the form was sent, so the thank-you state doesn't collapse the layout. */
  const [sentHeight, setSentHeight] = useState<number>();
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);

  // The submit button disappears with the form, so hand focus to the confirmation.
  useEffect(() => {
    if (status === "sent") sentHeadingRef.current?.focus({ preventScroll: true });
  }, [status]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Request failed");
      trackLead("contact_form");
      setSentHeight(cardRef.current?.offsetHeight);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className={cn("relative w-full", className)}>
      {stickerLabel && (
        <div className="pointer-events-none absolute -top-4 right-6 z-20 hidden sm:block">
          <StickerPill tone="neon" animate={false}>
            <StickerStack className="h-4 w-4" tone="ink" />
            {stickerLabel}
          </StickerPill>
        </div>
      )}

      <div
        ref={cardRef}
        style={status === "sent" && sentHeight ? { minHeight: sentHeight } : undefined}
        className={cn(
          "relative flex flex-col justify-center rounded-[28px] bg-white text-ink shadow-[0_30px_80px_-30px_rgba(18,35,20,0.35)] ring-1 ring-ink/[0.08] sm:rounded-[32px]",
          compact ? "p-6 sm:p-8" : "p-6 sm:p-9 xl:p-10 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:p-7",
        )}
      >
        {status === "sent" ? (
          <div role="status" className="flex flex-col items-center py-8 text-center sm:py-10">
            <div className="relative">
              <CrewMascot
                character="panda"
                crop="bust"
                enterFrom="bottom"
                onMount
                alt=""
                sizes="(min-width: 640px) 274px, 230px"
                className="w-[128px] rounded-full bg-white ring-1 ring-rule sm:w-[152px]"
              />
              <span className="absolute -bottom-1 -right-1 inline-flex h-12 w-12 items-center justify-center rounded-full bg-neon text-ink ring-4 ring-white">
                <Check size={24} weight="bold" aria-hidden />
              </span>
              <StickerBurst className="absolute -left-5 top-1 h-9 w-9" tone="neon" />
            </div>
            <h3
              ref={sentHeadingRef}
              tabIndex={-1}
              className="mt-7 font-display text-[34px] uppercase leading-[0.95] text-ink outline-none sm:text-[44px]"
            >
              Got it. <span className="text-leaf">Talk soon.</span>
            </h3>
            <p className="mt-4 max-w-[30ch] text-balance text-lg leading-snug text-body">
              Your message is in our inbox. Expect a reply within one business day.
            </p>
            <Link
              href="/services"
              className="group/link mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-action border border-ink/15 bg-white px-6 text-base font-medium text-ink transition-colors duration-200 hover:bg-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon"
            >
              Explore our services
              <ArrowRight
                size={18}
                weight="bold"
                className="transition-transform duration-200 group-hover/link:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {showSchedule && (
              <div className="flex flex-col gap-3 border-b border-rule pb-6">
                <p className="text-sm font-medium uppercase tracking-[0.08em] text-soft">
                  {contact.bookingPrompt}
                </p>
                <p className="text-base leading-relaxed text-body">
                  {contact.bookingBody}
                </p>
                <GoogleSchedulingButton
                  className="mt-1"
                  label={contact.bookingLabel}
                  color="#273f2b"
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:gap-3.5">
              <h2 className="font-display text-[28px] uppercase leading-none tracking-[-0.01em] text-ink sm:text-[34px]">
                {eyeline}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor={fid("name")} className={labelClasses}>
                    Name
                  </label>
                  <input
                    id={fid("name")}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    className={inputClasses}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={fid("email")} className={labelClasses}>
                    Email
                  </label>
                  <input
                    id={fid("email")}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@company.com"
                    className={inputClasses}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor={fid("company")} className={labelClasses}>
                    Company
                  </label>
                  <input
                    id={fid("company")}
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder="Company name"
                    className={inputClasses}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={fid("budget")} className={labelClasses}>
                    Plan you&apos;re considering
                  </label>
                  <select
                    id={fid("budget")}
                    name="budget"
                    defaultValue=""
                    className={inputClasses}
                  >
                    <option value="" disabled>
                      Select a plan
                    </option>
                    <option value="Starter ($999/mo)">Starter, $999/mo</option>
                    <option value="Growth ($1,500/mo)">Growth, $1,500/mo</option>
                    <option value="Scale ($2,500/mo)">Scale, $2,500/mo</option>
                    <option value="Not sure yet">Not sure yet</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor={fid("message")} className={labelClasses}>
                  What are you trying to grow?
                </label>
                <textarea
                  id={fid("message")}
                  name="message"
                  required
                  rows={compact ? 3 : 4}
                  placeholder="Tell us about your business and goals"
                  className={cn(field, "resize-y py-3 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:860px)]:h-24 [@media(min-width:1024px)_and_(orientation:landscape)_and_(max-height:760px)]:h-[76px]")}
                />
              </div>

              {status === "error" && (
                <p
                  role="alert"
                  className="flex gap-3 rounded-2xl bg-red-50 px-4 py-3 text-[15px] leading-snug text-red-800 ring-1 ring-red-200"
                >
                  <WarningCircle size={22} weight="duotone" className="mt-px shrink-0 text-red-600" aria-hidden />
                  <span>
                    Something went wrong sending your message. Please try again,
                    or email us directly at{" "}
                    <a href={`mailto:${brand.email}`} className="whitespace-nowrap font-semibold underline underline-offset-2">
                      {brand.email}
                    </a>
                    .
                  </span>
                </p>
              )}

              <button
                type="submit"
                disabled={status === "sending"}
                aria-busy={status === "sending"}
                className={cn(
                  btnPrimary,
                  "group/btn mt-1 h-14 w-full px-7 disabled:cursor-progress disabled:opacity-75 sm:w-auto sm:self-start",
                )}
              >
                {status === "sending" ? (
                  <CircleNotch size={18} className="animate-spin" aria-hidden />
                ) : null}
                {status === "sending" ? "Sending" : "Send message"}
                {status !== "sending" && (
                  <ArrowRight
                    size={20}
                    weight="bold"
                    className="transition-transform duration-200 group-hover/btn:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
