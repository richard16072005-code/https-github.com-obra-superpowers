import {
  Home,
  FolderKanban,
  CalendarDays,
  PieChart,
  FilePlus2,
  TrendingUp,
  Receipt,
  HardHat,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  /** Extra plain-English hint shown under the label in the sidebar */
  hint?: string;
  /** Shorter label for the bottom bar on tablets/phones */
  short?: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/budgets", label: "Budgets", icon: PieChart },
  { href: "/variations", label: "Extra Costs", hint: "Variations", short: "Extra Costs", icon: FilePlus2 },
  { href: "/profit-loss", label: "Profit & Loss", short: "Profit", icon: TrendingUp },
  { href: "/invoices", label: "Invoices & Bills", short: "Invoices", icon: Receipt },
  { href: "/trades", label: "Trades", hint: "Subcontractors", icon: HardHat },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** The four shown on the bottom bar; the rest go under "More". */
export const BOTTOM_BAR_HREFS = ["/", "/projects", "/calendar", "/variations"];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
