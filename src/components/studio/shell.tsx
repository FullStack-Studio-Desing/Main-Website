"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useTheme } from "next-themes";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  House,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  Moon,
  Settings,
  Sun,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { NotificationBell } from "@/components/studio/NotificationBell";
import { ThemeToggleButton } from "@/components/studio/ThemeToggle";
import { initials } from "@/components/studio/ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { brand } from "@/data/site-copy";
import { signOut } from "@/lib/portal/actions";
import { cn } from "@/lib/utils";

// Icons are referenced by key so server layouts can pass plain nav data.
const navIcons = {
  home: House,
  bell: Bell,
  dashboard: LayoutDashboard,
  clients: Users,
  projects: FolderKanban,
  invoices: FileText,
  payments: CreditCard,
  support: LifeBuoy,
  reports: BarChart3,
  company: Building2,
  wallet: Wallet,
  config: Settings,
  meetings: CalendarDays,
  documents: FolderOpen,
  mail: Mail,
} satisfies Record<string, LucideIcon>;

export type StudioNavIcon = keyof typeof navIcons;
export type StudioNavItem = {
  href: string;
  label: string;
  /** Shown in the phone tab bar; everything else lives behind "More". */
  tab?: boolean;
  /** Shorter label for the tab bar (e.g. "Home"). */
  tabLabel?: string;
  icon?: StudioNavIcon;
  badge?: number;
  /** Extra path prefixes that also mark this item active. */
  match?: string[];
};

export function StudioShell({
  homeHref,
  nav,
  pathname: initialPathname,
  email,
  preview = false,
  wide = false,
  bell = false,
  children,
}: {
  homeHref: string;
  nav: StudioNavItem[];
  pathname: string;
  email?: string;
  preview?: boolean;
  /** Wider main column (admin CRM). */
  wide?: boolean;
  /** Show the notification bell (needs AdminNotificationsProvider above). */
  bell?: boolean;
  children: ReactNode;
}) {
  // The layout's pathname is frozen at first render; usePathname tracks client navigation.
  const pathname = usePathname() ?? initialPathname;

  return (
    <div className="studio-app flex h-dvh overflow-hidden bg-background text-foreground">
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r bg-muted/40 lg:flex">
        <div className="flex h-16 items-center gap-2 pl-5 pr-3">
          <BrandLockup href={homeHref} />
          {bell ? <NotificationBell className="ml-auto" align="start" /> : null}
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <NavLinks nav={nav} pathname={pathname} />
        </div>
        <div className="p-3">
          <AccountMenu email={email} preview={preview} homeHref={homeHref} variant="sidebar" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur-md lg:hidden">
          <BrandLockup href={homeHref} />
          <div className="ml-auto flex items-center gap-1">
            {bell ? <NotificationBell /> : null}
            <ThemeToggleButton className="size-9" />
            <AccountMenu email={email} preview={preview} homeHref={homeHref} variant="header" />
          </div>
        </header>
        <main
          className={cn(
            "mx-auto w-full flex-1 px-4 pb-32 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-10",
            wide ? "max-w-[90rem]" : "max-w-6xl",
          )}
        >
          {children}
        </main>
      </div>

      <TabBar nav={nav} pathname={pathname} email={email} preview={preview} homeHref={homeHref} />
    </div>
  );
}

function isActive(href: string, pathname: string) {
  if (href === "/admin" || href === "/portal") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  nav,
  pathname,
  onNavigate,
}: {
  nav: StudioNavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {nav.map((item) => {
        const active = [item.href, ...(item.match ?? [])].some((href) => isActive(href, pathname));
        const Icon = navIcons[item.icon ?? "dashboard"];
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
            )}
          >
            <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.3 : 2} />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.badge && item.badge > 0 ? <CountBubble count={item.badge} /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** Rose count bubble, as on the app's tab bar. */
function CountBubble({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold tabular-nums text-white",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * Phone navigation from the client app: a floating pill tab bar above the home
 * indicator, with a "More" sheet for secondary pages and account actions.
 */
function TabBar({
  nav,
  pathname,
  email,
  preview,
  homeHref,
}: {
  nav: StudioNavItem[];
  pathname: string;
  email?: string;
  preview: boolean;
  homeHref: string;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const tabs = nav.filter((item) => item.tab);
  const rest = nav.filter((item) => !item.tab);
  const activeOf = (item: StudioNavItem) =>
    [item.href, ...(item.match ?? [])].some((href) => isActive(href, pathname));
  const onTab = tabs.some(activeOf);
  const moreBadge = rest.reduce((sum, item) => sum + (item.badge ?? 0), 0);

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-4 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.375rem))] z-30 mx-auto flex h-16 max-w-md items-center rounded-full border border-foreground/[0.06] bg-background/95 px-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.12)] backdrop-blur-md dark:border-foreground/10 dark:bg-[#1c1c1e]/95 dark:shadow-[0_8px_20px_rgba(0,0,0,0.5)] lg:hidden"
      >
        {tabs.map((item) => (
          <TabButton
            key={item.href}
            href={item.href}
            label={item.tabLabel ?? item.label}
            icon={navIcons[item.icon ?? "dashboard"]}
            active={activeOf(item)}
            badge={item.badge}
          />
        ))}
        <TabButton
          label="More"
          icon={Menu}
          active={!onTab}
          badge={moreBadge || undefined}
          onClick={() => setMoreOpen(true)}
        />
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="studio-app max-h-[85dvh] gap-0 overflow-y-auto rounded-t-[28px] border-0 !bg-[#f2f2f7] px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-2.5 dark:!bg-[#1c1c1e] lg:hidden [&>button]:hidden"
        >
          <div aria-hidden className="mx-auto mb-4 h-[5px] w-9 rounded-full bg-foreground/20" />
          <div className="space-y-0.5 px-1">
            <SheetTitle className="text-[22px] font-bold tracking-tight">More</SheetTitle>
            <SheetDescription className="truncate text-[13px]">
              {email ?? (preview ? "Preview mode · sample data" : "Signed in")}
            </SheetDescription>
          </div>
          <MoreSheetBody
            items={rest}
            pathname={pathname}
            preview={preview}
            homeHref={homeHref}
            onNavigate={() => setMoreOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}

function TabButton({
  label,
  icon: Icon,
  active,
  badge,
  href,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  badge?: number;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "relative flex h-[30px] w-12 items-center justify-center rounded-full transition-colors",
          active && "bg-foreground/[0.08]",
        )}
      >
        <Icon className="size-[21px]" strokeWidth={active ? 2.3 : 1.8} />
        {badge && badge > 0 ? (
          <CountBubble count={badge} className="absolute -right-0.5 -top-1 border-2 border-background dark:border-[#1c1c1e]" />
        ) : null}
      </span>
      <span className={cn("truncate text-[10.5px]", active ? "font-semibold" : "font-medium")}>{label}</span>
    </>
  );
  const classes = cn(
    "flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 transition-opacity active:opacity-60",
    active ? "text-foreground" : "text-muted-foreground",
  );
  const a11yLabel = badge ? `${label}, ${badge} new` : label;
  return href ? (
    <Link href={href} aria-current={active ? "page" : undefined} aria-label={a11yLabel} className={classes}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={a11yLabel} aria-haspopup="dialog" className={classes}>
      {body}
    </button>
  );
}

function MoreSheetBody({
  items,
  pathname,
  preview,
  homeHref,
  onNavigate,
}: {
  items: StudioNavItem[];
  pathname: string;
  preview: boolean;
  homeHref: string;
  onNavigate: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && (resolvedTheme ?? theme) === "dark";
  const isAdmin = homeHref.startsWith("/admin");

  return (
    <div className="mt-5 space-y-5">
      {items.length ? (
        <MoreGroup title={isAdmin ? "Studio" : "Workspace"}>
          {items.map((item) => (
            <MoreRow
              key={item.href}
              href={item.href}
              label={item.label}
              icon={navIcons[item.icon ?? "dashboard"]}
              badge={item.badge}
              active={[item.href, ...(item.match ?? [])].some((href) => isActive(href, pathname))}
              onClick={onNavigate}
            />
          ))}
        </MoreGroup>
      ) : null}
      <MoreGroup title="App">
        <MoreRow
          label={dark ? "Light appearance" : "Dark appearance"}
          icon={dark ? Sun : Moon}
          onClick={() => setTheme(dark ? "light" : "dark")}
        />
        <MoreRow href="/" label="View website" icon={ExternalLink} onClick={onNavigate} />
        {preview ? null : (
          <MoreRow
            label={pending ? "Signing out" : "Sign out"}
            icon={LogOut}
            destructive
            onClick={() => startTransition(() => signOut())}
          />
        )}
      </MoreGroup>
    </div>
  );
}

function MoreGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="px-4 text-xs font-semibold uppercase tracking-[0.05em] text-muted-foreground">{title}</p>
      <div className="overflow-hidden rounded-[14px] bg-white dark:bg-[#2c2c2e]">{children}</div>
    </div>
  );
}

function MoreRow({
  label,
  icon: Icon,
  href,
  badge,
  active = false,
  destructive = false,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  href?: string;
  badge?: number;
  active?: boolean;
  destructive?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-[30px] shrink-0 items-center justify-center rounded-lg",
          destructive ? "bg-destructive/10 text-destructive" : "bg-foreground/[0.08] text-foreground",
        )}
      >
        <Icon className="size-[17px]" />
      </span>
      <span className="flex min-h-[50px] flex-1 items-center gap-2 border-t border-border pr-3.5 group-first:border-t-0">
        <span className={cn("flex-1 text-base", destructive ? "text-destructive" : "text-foreground", active && "font-semibold")}>
          {label}
        </span>
        {badge && badge > 0 ? <CountBubble count={badge} /> : null}
        {destructive || !href ? null : <ChevronRight className="size-[18px] text-muted-foreground" />}
      </span>
    </>
  );
  const classes = "group flex w-full items-center gap-3 pl-3.5 text-left transition-colors active:bg-foreground/[0.06]";
  return href ? (
    <Link href={href} onClick={onClick} className={classes}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={classes}>
      {body}
    </button>
  );
}

function BrandLockup({ href, onNavigate }: { href: string; onNavigate?: () => void }) {
  return (
    <Link href={href} onClick={onNavigate} className="flex min-w-0 items-center gap-2 text-foreground">
      <LogoMark className="size-6 shrink-0 dark:hidden" tone="ink" />
      <LogoMark className="hidden size-6 shrink-0 dark:block" tone="white" />
      <span className="truncate text-base font-semibold tracking-tight">
        {brand.shortName}
      </span>
    </Link>
  );
}

function AccountMenu({
  email,
  preview,
  homeHref,
  variant,
}: {
  email?: string;
  preview: boolean;
  homeHref: string;
  variant: "sidebar" | "header";
}) {
  const [pending, startTransition] = useTransition();
  const name = email ?? (preview ? "Preview mode" : "Signed in");
  const isAdmin = homeHref.startsWith("/admin");
  const avatar = (
    <Avatar className="size-8 rounded-md">
      <AvatarFallback className="rounded-md bg-primary text-xs font-medium text-primary-foreground">
        {email ? initials(email.split("@")[0]) : "FS"}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "sidebar" ? (
          <Button variant="ghost" className="h-auto w-full justify-start gap-3 px-2 py-2 text-left">
            {avatar}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{name}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {preview ? "Sample data" : isAdmin ? "Admin" : "Portal"}
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        ) : (
          <Button variant="ghost" size="icon" className="size-9 rounded-md">
            {avatar}
            <span className="sr-only">Account menu</span>
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={variant === "sidebar" ? "start" : "end"}
        side={variant === "sidebar" ? "top" : "bottom"}
        className="studio-app w-56"
      >
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-medium">{name}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {variant === "sidebar" ? (
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-sm text-muted-foreground">Theme</span>
            <ThemeToggleButton className="size-8" />
          </div>
        ) : null}
        {isAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin/config">
              <Settings className="size-4" />
              Config
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/">
            <ExternalLink className="size-4" />
            View site
          </Link>
        </DropdownMenuItem>
        {preview ? null : (
          <DropdownMenuItem
            disabled={pending}
            onSelect={() => startTransition(() => signOut())}
          >
            <LogOut className="size-4" />
            {pending ? "Signing out" : "Sign out"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
