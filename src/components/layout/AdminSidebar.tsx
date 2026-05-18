import { NavLink, useLocation, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CreditCard,
  History,
  ArrowDownToLine,
  Settings,
  Building,
  ShieldCheck,
  UserCheck,
  LogOut,
  LineChart,
  Wallet,
  Database,
  Link2,
  Percent,
  FileText,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navigationGrouped = [
  {
    title: "Management",
    items: [
      { name: "Overview", href: "/admin", icon: LayoutDashboard },
      { name: "Revenue", href: "/admin/revenue", icon: Wallet },
      { name: "Analytics", href: "/admin/analytics", icon: LineChart },
      { name: "Transactions", href: "/admin/transactions", icon: CreditCard },
      { name: "Ledger", href: "/admin/ledger", icon: History },
      { name: "Settlements", href: "/admin/settlements", icon: Database },
      {
        name: "Withdrawals",
        href: "/admin/withdrawals",
        icon: ArrowDownToLine,
      },
    ],
  },
  {
    title: "Infrastructure",
    items: [
      { name: "Organizations", href: "/admin/platforms", icon: Building },
      { name: "Providers", href: "/admin/providers", icon: Database },
      { name: "Mappings", href: "/admin/mappings", icon: Link2 },
      { name: "Fees", href: "/admin/fees", icon: Percent },
    ],
  },
  {
    title: "Compliance & Staff",
    items: [
      { name: "User Approvals", href: "/admin/approvals", icon: ShieldCheck },
      { name: "Agents & Management", href: "/admin/agents", icon: UserCheck },
    ],
  },
  {
    title: "Resources",
    items: [{ name: "Documentation", href: "/docs", icon: FileText }],
  },
];

export function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(href);
  };

  return (
    <aside
      className={cn(
        "hidden lg:flex fixed inset-y-0 left-0 z-40 w-[var(--sidebar-width)] bg-[#05071a] text-white border-r border-white/5 flex-col transition-transform duration-300 translate-x-0",
      )}
    >
      <div className="flex items-center gap-2.5 px-6 py-6 border-b border-white/5 bg-black/20">
        <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-brand-500/20 bg-surface-950">
          <img
            src="/logo.png"
            alt="Logo"
            className="w-full h-full object-contain"
          />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight leading-none">
            Elite Admin
          </h1>
          <p className="text-[10px] font-semibold text-brand-500 mt-0.5">
            Control Center
          </p>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-8 overflow-y-auto custom-scrollbar">
        {navigationGrouped.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <h3 className="px-4 text-[9px] font-black uppercase tracking-[0.2em] text-surface-600 mb-2">
              {section.title}
            </h3>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group relative",
                      active
                        ? "bg-brand-500/10 text-brand-400 border border-brand-500/5"
                        : "text-surface-400 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-[18px] h-[18px] transition-transform duration-200",
                        active
                          ? "text-brand-400"
                          : "text-surface-500 group-hover:text-surface-300",
                      )}
                    />
                    <span className="font-semibold text-sm tracking-tight">
                      {item.name}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {/* Settings at the bottom of list */}
        <div className="pt-4 border-t border-white/5 mx-4">
          <NavLink
            to="/admin/settings"
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group",
                isActive
                  ? "bg-brand-500/10 text-brand-400"
                  : "text-surface-400 hover:text-white hover:bg-white/5",
              )
            }
          >
            <Settings className="w-[18px] h-[18px]" />
            <span className="font-semibold text-sm tracking-tight">
              System Settings
            </span>
          </NavLink>
        </div>
      </nav>

      <div className="p-4 border-t border-white/5 bg-black/20 space-y-2">
        <Link
          to="/admin/profile"
          className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-all group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-xs font-bold shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            SA
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate tracking-tight group-hover:text-brand-400 transition-colors">
              Elite Admin
            </p>
            <p className="text-[9px] text-surface-500 font-medium truncate tracking-tight">
              Account settings
            </p>
          </div>
        </Link>
        <button
          onClick={() => {
            localStorage.removeItem("elite_pay_user");
            localStorage.removeItem("elite_pay_token");
            navigate("/");
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:bg-red-500/5 rounded-xl transition-all text-xs font-bold"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
