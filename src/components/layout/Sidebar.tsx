import { NavLink, useLocation, Link, useNavigate } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CreditCard,
  ArrowDownToLine,
  Building2,
  ShieldAlert,
  BarChart3,
  Key,
  Settings,
  Sun,
  Moon,
  Zap,
  Menu,
  X,
  Link2,
  Users,
  Bell,
  Gavel,
  ShieldCheck,
  UserCheck,
  History,
  LogOut,
} from "lucide-react";
import { useMemo, useState } from "react";

export const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Payments", href: "/dashboard/payments", icon: CreditCard },
  { name: "Payment Links", href: "/dashboard/payment-links", icon: Link2 },
  {
    name: "Withdrawals",
    href: "/dashboard/withdrawals",
    icon: ArrowDownToLine,
  },
  { name: "Disputes", href: "/dashboard/disputes", icon: ShieldAlert },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },

  { name: "Fraud Alerts", href: "/dashboard/fraud", icon: ShieldAlert },
  { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
  { name: "Staff Management", href: "/dashboard/staff", icon: Users },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const storedUser = useMemo(() => {
    try {
      const authUser = JSON.parse(
        localStorage.getItem("elite_pay_user") || "null",
      );
      const profile = JSON.parse(
        localStorage.getItem("elite_pay_user_profile") || "null",
      );
      return {
        email: authUser?.email || profile?.email || "admin@elitepay.com",
        role: authUser?.roles?.[0] || authUser?.role || "admin",
        name: profile?.name || authUser?.email?.split("@")[0] || "Admin",
      };
    } catch {
      return {
        email: "admin@elitepay.com",
        role: "admin",
        name: "Admin",
      };
    }
  }, []);

  const initials =
    storedUser.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0]?.toUpperCase())
      .join("") || "EP";

  const isActive = (href: string) => {
    if (href === "/dashboard") return location.pathname === "/dashboard";
    return location.pathname.startsWith(href);
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-3 sm:py-5 border-b border-surface-200 dark:border-white/10">
        <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-brand-500/20 bg-surface-950">
          <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
        </div>
        <div>
          <h1 className="text-lg font-black text-surface-900 dark:text-white leading-none">
            ElitePayX
          </h1>
          <p className="text-[10px] font-bold text-surface-500 mt-0.5">Payment Gateway</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navigation
          .filter((item) => {
            if (item.name === "Platforms") {
              return ["super_admin", "agent"].includes(storedUser.role);
            }
            if (item.name === "Staff Management") {
              return ["super_admin", "admin"].includes(storedUser.role);
            }
            if (item.name === "Fraud Alerts" || item.name === "Analytics") {
              return ["super_admin", "admin", "finance"].includes(
                storedUser.role,
              );
            }
            return true;
          })
          .map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn("sidebar-link", active && "active")}
              >
                <Icon
                  className={cn(
                    "w-[18px] h-[18px]",
                    active
                      ? "text-brand-600 dark:text-brand-400"
                      : "text-surface-400",
                  )}
                />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
      </nav>

      {/* Bottom section */}
      <div className="px-3 py-4 border-t border-surface-200 dark:border-white/10 space-y-2">
        {/* Theme toggle */}

        {/* User */}
        <div className="flex flex-col gap-1 px-3 py-2.5">
          <Link
            to="/dashboard/profile"
            className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 rounded-2xl transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-bold shadow-lg group-hover:scale-105 transition-transform">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-surface-900 dark:text-white truncate group-hover:text-brand-400 transition-colors">
                {storedUser.name}
              </p>
              <p className="text-[10px] text-surface-400 truncate font-bold">
                {storedUser.role}
              </p>
            </div>
          </Link>
          <button
            onClick={() => {
              localStorage.removeItem("elite_pay_user");
              localStorage.removeItem("elite_pay_token");
              navigate("/");
            }}
            className="flex items-center gap-3 px-6 py-2.5 text-red-500 hover:bg-red-500/5 rounded-xl transition-all text-xs font-bold"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );

  return (
    <aside
      className={cn(
        "hidden lg:flex fixed inset-y-0 left-0 z-40 w-[var(--sidebar-width)] bg-white dark:bg-[#0d1137] border-r border-surface-200 dark:border-white/10 flex-col transition-transform duration-300 translate-x-0",
      )}
    >
      {sidebarContent}
    </aside>
  );
}
