import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Percent,
  Webhook,
  Scale,
  Settings,
  UserCog,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  History,
  ShieldCheck,
  ClipboardList,
  Vault,
  Megaphone,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

type NavLeaf = {
  name: string;
  href: string;
  icon?: LucideIcon;
  disabled?: boolean;
};

type NavGroup = {
  name: string;
  icon: LucideIcon;
  children: NavLeaf[];
};

type NavEntry = (NavLeaf & { icon: LucideIcon }) | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => "children" in entry;

// Exact match, or a sub-page of the item (e.g. /campaign/rewards/:id/enrolments
// keeps "Rewards" highlighted). "/" only ever matches exactly.
const matchesPath = (pathname: string, href: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

const navigation: NavEntry[] = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Users", href: "/users", icon: Users },
  { name: "Wallets (OpenXSwitch)", href: "/wallets", icon: Building2 },
  { name: "Vaults", href: "/vaults", icon: Vault },
  { name: "Send (OpenXSwitch)", href: "/oxs-send", icon: ArrowUpRight },
  { name: "Receive (OpenXSwitch)", href: "/oxs-receive", icon: ArrowDownLeft },
  { name: "Swap (OpenXSwitch)", href: "/oxs-swap", icon: RefreshCw },
  { name: "Deposits (Network In)", href: "/deposits", icon: ArrowDownLeft },
  { name: "Withdrawals (Network Out)", href: "/withdrawals", icon: ArrowUpRight },
  { name: "Transaction History", href: "/transaction-history", icon: History },
  { name: "KYC", href: "/kyc", icon: ShieldCheck },
  { name: "Onboarding Tracker", href: "/onboarding", icon: ClipboardList },
  {
    name: "Campaign",
    icon: Megaphone,
    children: [
      { name: "Rewards", href: "/campaign/rewards" },
      { name: "Referrals", href: "/campaign/referrals", disabled: true },
    ],
  },
  { name: "Rates & Markups", href: "/rates", icon: Percent, disabled: true },
  { name: "Webhooks & Provider Logs", href: "/webhooks", icon: Webhook },
  { name: "Reconciliation & Settlement", href: "/reconciliation", icon: Scale, disabled: true },
  { name: "Admin Roles & Audit Trail", href: "/admin-roles", icon: UserCog },
  { name: "System Settings", href: "/settings", icon: Settings, disabled: true },
];

export function Sidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set());

  // Keep the group containing the current route expanded (e.g. on direct load).
  useEffect(() => {
    navigation.forEach((entry) => {
      if (isGroup(entry) && entry.children.some((c) => matchesPath(location.pathname, c.href))) {
        setOpenGroups((prev) => (prev.has(entry.name) ? prev : new Set(prev).add(entry.name)));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (name: string) => {
    // In the collapsed rail there's no room for a submenu, so expand the
    // sidebar and open the group instead.
    if (collapsed) {
      setCollapsed(false);
      setOpenGroups((prev) => new Set(prev).add(name));
      return;
    }
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const renderLeaf = (item: NavLeaf, nested = false) => {
    const isActive = matchesPath(location.pathname, item.href);
    const Icon = item.icon;
    const classes = cn(
      "nav-item",
      collapsed && "justify-center px-2",
      nested && "pl-11 py-2 text-sm"
    );

    if (item.disabled) {
      return (
        <span
          className={cn(classes, "nav-item-inactive opacity-40 cursor-not-allowed")}
          title={collapsed ? item.name : nested ? "Coming soon" : undefined}
          aria-disabled="true"
        >
          {Icon && <Icon className="h-5 w-5 flex-shrink-0" />}
          {!collapsed && <span>{item.name}</span>}
        </span>
      );
    }

    return (
      <NavLink
        to={item.href}
        className={cn(classes, isActive ? "nav-item-active" : "nav-item-inactive")}
        title={collapsed ? item.name : undefined}
      >
        {Icon && <Icon className="h-5 w-5 flex-shrink-0" />}
        {!collapsed && <span>{item.name}</span>}
      </NavLink>
    );
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <span className="text-sm font-bold text-primary-foreground">V</span>
              </div>
              <span className="text-lg font-semibold text-sidebar-foreground">VIXA</span>
            </div>
          )}
          {collapsed && (
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-primary-foreground">V</span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin p-3">
          <ul className="space-y-1">
            {navigation.map((entry) => {
              if (!isGroup(entry)) {
                return <li key={entry.name}>{renderLeaf(entry)}</li>;
              }

              const isOpen = openGroups.has(entry.name) && !collapsed;
              const hasActiveChild = entry.children.some((c) => matchesPath(location.pathname, c.href));
              const submenuId = `nav-group-${entry.name.toLowerCase().replace(/\s+/g, "-")}`;

              return (
                <li key={entry.name}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(entry.name)}
                    className={cn(
                      "nav-item w-full",
                      // Highlight the parent only when its active child is hidden.
                      hasActiveChild && !isOpen ? "nav-item-active" : "nav-item-inactive",
                      collapsed && "justify-center px-2"
                    )}
                    title={collapsed ? entry.name : undefined}
                    aria-expanded={isOpen}
                    aria-controls={submenuId}
                  >
                    <entry.icon className="h-5 w-5 flex-shrink-0" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left">{entry.name}</span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 flex-shrink-0 transition-transform duration-200",
                            isOpen && "rotate-180"
                          )}
                        />
                      </>
                    )}
                  </button>
                  {isOpen && (
                    <ul id={submenuId} className="mt-1 space-y-1">
                      {entry.children.map((child) => (
                        <li key={child.name}>{renderLeaf(child, true)}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Collapse Toggle */}
        <div className="border-t border-sidebar-border p-3">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="nav-item nav-item-inactive w-full justify-center"
          >
            {collapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <>
                <ChevronLeft className="h-5 w-5" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
