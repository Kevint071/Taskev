import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NAV, type NavItem } from "./nav-items";
import { SideNavResizer } from "./side-nav-resizer";

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex h-10 items-center gap-3 rounded-panel px-3 text-[15px] font-medium transition-colors ${
        active
          ? "bg-accent-soft text-accent"
          : "text-muted hover:bg-sunken hover:text-ink dark:text-[color-mix(in_srgb,var(--ink)_55%,var(--muted))]"
      }`}
    >
      {item.icon}
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

/** Desktop sidebar. Its width is draggable and kept per browser. */
export function SideNav({ pathname }: { pathname: string }) {
  return (
    // z-30 lifts the resize handle above the sticky page header.
    <aside className="sticky top-0 z-30 hidden h-dvh w-(--side-nav-w,17rem) max-w-[40vw] shrink-0 flex-col border-r border-line bg-raised md:flex">
      {/* Same height as the page header, so both bottom lines meet. */}
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4">
        <Link href="/" className="rounded-control px-2 py-1">
          <Brand />
        </Link>
      </div>
      <nav
        aria-label="Principal"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
      >
        {NAV.map((item) => (
          <SideLink key={item.href} item={item} active={item.match(pathname)} />
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <ThemeToggle compact className="w-full" />
      </div>
      <SideNavResizer />
    </aside>
  );
}
