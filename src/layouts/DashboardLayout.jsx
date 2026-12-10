import React, { useState, useMemo } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./DashboardLayout.css";
const ALL_ITEMS = [
  { key: "dashboard", label: "Dashboard", path: "/app", roles: ["admin","lab","doctor","reception"] },
  { key: "patientReg", label: "Patient Registration", path: "/app/patient-registration", roles: ["admin","reception"] },
  { key: "oralscreen", label: "Oral Screening", path: "/app/oral-screening", roles: ["admin","reception"] },
  { key: "labTests", label: "Laboratory Tests", path: "/app/laboratory-tests", roles: ["admin","lab"] },
  { key: "reports", label: "Reports", path: "/app/reports", roles: ["admin","lab","doctor"] },
  { key: "consult", label: "Doctor Consultation", path: "/app/doctor-consultation", roles: ["admin","doctor"] },
  { key: "patientDetail", label: "Patient Detail & History", path: "/app/patient-detail", roles: ["admin","doctor","reception"] },
  { key: "prescription", label: "Prescription", path: "/app/prescription", roles: ["admin","doctor"] },
  { key: "billing", label: "Billings", path: "/app/billing", roles: ["admin","reception"] },
];
export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const items = useMemo(() => { if (!user) return []; return ALL_ITEMS.filter(i => i.roles.includes(user.role)); }, [user]);
  return (
    <div className="layout">
      <aside className={"sidebar " + (collapsed ? "collapsed" : "")}>
        <div className="brand" onClick={() => setCollapsed(c => !c)}>
          <span className="logo">🧪</span>
          {!collapsed && <span className="brand-text">Oral Cancer</span>}
        </div>
        <nav>
          {items.map(i => (
            <NavLink key={i.key} to={i.path} className={({ isActive }) => "nav-item" + (isActive ? " active" : "")} end={i.path === "/app"}>
              {i.label}
            </NavLink>
          ))}
        </nav>
        <div className="spacer" />
        <button className="logout" onClick={() => { logout(); window.location.href = "/"; }}>Logout</button>
      </aside>
      <main className="content">
        <header className="topbar">
          <button className="hamburger" onClick={() => setCollapsed(c => !c)} aria-label="Toggle Menu">☰</button>
          <div className="topbar-title">Welcome{user?.name ? `, ${user.name}` : ""}</div>
          <div className="role-chip">{user?.role}</div>
        </header>
        <div className="content-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}