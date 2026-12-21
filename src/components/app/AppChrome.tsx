"use client";

import Link from "@/vite/shims/link";
import { usePathname, useRouter } from "@/vite/shims/navigation";
import { useTranslations } from "use-intl";
import { useSession } from "@/lib/session";
import { cn } from "@/components/ui/cn";
import { MemberDot } from "@/components/ui/Member";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/Menu";
import { MobileNavDrawer } from "@/components/app/MobileNavDrawer";
import { NotificationBell } from "@/components/app/NotificationBell";
import { APP_NAVIGATION } from "@/components/app/navigation";
import { Spinner } from "@/components/ui/Feedback";
import { useHouseParam } from "@/lib/use-house-param";
import { logout } from "@/lib/logout";
import { useToast } from "@/components/ui/Toast";
import { useApiError } from "@/lib/api-errors";

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(href + "/");
}

function HouseSelector() {
  const { me, activeGroup, switchGroup } = useSession();
  const router = useRouter();
  const t = useTranslations("Nav");
  const th = useTranslations("Household");
  const toast = useToast();
  const apiErr = useApiError();
  if (!me || !activeGroup) return null;

  return (
    <Menu
      align="start"
      trigger={
        <button
          // min-h-11: 44px floor on mobile touch (D3/BL-21 — was h34); md:min-h-0 restores the
          // compact desktop size (mouse input).
          className="inline-flex min-h-11 min-w-0 max-w-[34vw] items-center gap-1.5 rounded-md border border-rule bg-card px-2.5 py-1.5 text-sm text-ink transition-colors hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper md:min-h-0 md:max-w-[42vw]"
        >
          <MemberDot colorIndex={activeGroup.colorIndex} name={activeGroup.name} size={18} />
          <span className="min-w-0 flex-1 truncate font-medium">{activeGroup.name}</span>
          <span className="text-xs text-faint">▾</span>
        </button>
      }
    >
      <MenuLabel>{t("yourHouses")}</MenuLabel>
      {me.user.groups.map((g) => (
        <MenuItem
          key={g.id}
          onSelect={() =>
            g.id !== activeGroup.id &&
            switchGroup(g.id).catch((err) => toast(apiErr(err, th("switchError")), "error"))
          }
        >
          <MemberDot colorIndex={g.colorIndex} name={g.name} size={18} />
          <span className="min-w-0 flex-1 truncate">{g.name}</span>
          {g.id === activeGroup.id && <span className="text-stamp-text">✓</span>}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem onSelect={() => router.push("/house")}>+ {t("manageHouse")}</MenuItem>
    </Menu>
  );
}

function UserMenu() {
  const { me, activeGroup } = useSession();
  const router = useRouter();
  const t = useTranslations("Nav");
  if (!me) return null;

  return (
    <Menu
      align="end"
      trigger={
        <button
          // min-h-11 min-w-11: 44px floor on mobile touch (D3/BL-21 — was h34); md:min-h-0/min-w-0
          // restores the compact desktop size (mouse input).
          className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-panel md:min-h-0 md:min-w-0"
        >
          <MemberDot colorIndex={activeGroup?.colorIndex ?? 0} name={me.user.name} size={26} />
          <span className="hidden max-w-48 truncate text-sm text-ink sm:inline" title={me.user.name}>
            {me.user.name}
          </span>
        </button>
      }
    >
      <MenuLabel>
        <span className="normal-case">@{me.user.username}</span>
      </MenuLabel>
      <MenuItem onSelect={() => router.push("/settings/account")}>{t("myAccount")}</MenuItem>
      <MenuItem onSelect={() => router.push("/house")}>{t("houseAndMembers")}</MenuItem>
      {/* Spec 011: theme and language live on the Settings page (with live previews), no longer in this menu. */}
      <MenuItem onSelect={() => router.push("/settings/appearance")}>{t("settings")}</MenuItem>
      <MenuSeparator />
      <MenuItem danger onSelect={logout}>
        {t("logout")}
      </MenuItem>
    </Menu>
  );
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  const isActive = useIsActive();
  const t = useTranslations("Nav");
  const tc = useTranslations("Common");
  // Spec 010 (criterion 12): a push opened for another house switches to it before its screen shows.
  const switchingHouse = useHouseParam();

  return (
    <div className="paper-grain min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 md:py-3">
          <Link href="/expenses" className="inline-flex min-h-11 shrink-0 items-center font-display text-base font-bold tracking-tight text-ink md:min-h-0">
            HOME<span className="text-stamp">SHARE</span>
          </Link>
          <span className="hidden text-faint md:inline" aria-hidden>·</span>
          <div className="hidden md:block"><HouseSelector /></div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {/* Spec 009: one bell for both layouts — before the drawer button (mobile) and the user menu (desktop). */}
            <NotificationBell />
            <div className="hidden md:block"><UserMenu /></div>
            <MobileNavDrawer isActive={isActive} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-44 shrink-0 md:block">
          {/* R3-08: top = where the nav already rests (59px header + the wrapper's 24px py-6), so it no longer jumps 3px when the page starts scrolling (was top-20 = 80px). */}
          <nav className="sticky top-[5.1875rem] flex flex-col gap-1">
            {APP_NAVIGATION.map(({ href, key, Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
                  isActive(href)
                    ? "border-ink bg-ink text-paper"
                    : "border-transparent text-ink-soft hover:bg-panel hover:text-ink"
                )}
              >
                <Icon />
                <span className="font-display font-bold uppercase tracking-wide text-xs">
                  {t(key)}
                </span>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 pb-6">
          {switchingHouse ? (
            <p role="status" className="flex items-center gap-2 text-faint">
              <Spinner />
              <span className="label-mono">{tc("loading")}</span>
            </p>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
