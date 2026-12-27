import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  FiHome,
  FiUsers,
  FiLayers,
  FiFileText,
  FiCreditCard,
  FiBarChart2,
  FiSettings,
  FiLogOut,
  FiMenu,
  FiX
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", label: "Dashboard", icon: FiHome },
  { to: "/clients", label: "Clients", icon: FiUsers },
  { to: "/templates", label: "Templates", icon: FiLayers },
  { to: "/bills", label: "Bills", icon: FiFileText },
  { to: "/payments", label: "Payments", icon: FiCreditCard },
  { to: "/reports", label: "Reports", icon: FiBarChart2 }
];

export default function Navbar() {
  const { admin, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded text-sm font-medium whitespace-nowrap ${
      isActive ? "bg-primary-dark text-white" : "text-white/90 hover:bg-primary-dark/60"
    }`;

  return (
    <header className="bg-primary text-white shadow">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <span className="text-xl font-bold">KHAN ELECTRICALS</span>

        {/* Desktop links */}
        <nav className="hidden lg:flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} className={linkClass}>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop right side */}
        <div className="hidden lg:flex items-center gap-2">
          <NavLink
            to="/company"
            title={admin?.email}
            aria-label="Company settings"
            className={({ isActive }) =>
              `p-2 rounded ${isActive ? "bg-primary-dark" : "hover:bg-primary-dark/60"}`
            }
          >
            <FiSettings size={19} />
          </NavLink>
          <button
            onClick={logout}
            className="flex items-center gap-2 bg-white text-primary rounded px-3 py-2 text-sm font-medium"
          >
            <FiLogOut size={16} />
            Logout
          </button>
        </div>

        {/* Mobile menu button */}
        <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden px-6 pb-4 space-y-1">
          {[...links, { to: "/company", label: "Company", icon: FiSettings }].map(
            ({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                <Icon size={16} />
                {label}
              </NavLink>
            )
          )}
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 bg-white text-primary rounded px-4 py-2 text-sm font-medium mt-2"
          >
            <FiLogOut size={16} />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}