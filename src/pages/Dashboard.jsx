import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from "recharts";
import {
  FaUserInjured,
  FaMicroscope,
  FaExclamationTriangle,
  FaCheckCircle,
  FaUserPlus,
  FaPills,
  FaUsers
} from "react-icons/fa";
import { getAllPatients, fetchPatientsFromApi } from "../utils/patientStorage";
import { getAllReports, fetchReportsFromApi } from "../utils/reportStorage";
import { dashboardApi } from "../services/api";
import { computeDashboardStats } from "../utils/dashboardStats";

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(() =>
    computeDashboardStats(getAllPatients(), getAllReports())
  );

  useEffect(() => {
    let active = true;

    const loadDashboardFromDb = async () => {
      try {
        const dbStats = await dashboardApi.getSummary();
        if (active && dbStats && typeof dbStats.totalPatients === "number") {
          setStats({
            totalPatients: dbStats.totalPatients,
            totalAiScreenings: dbStats.totalAiScreenings ?? 0,
            highRiskCount: dbStats.highRiskCount ?? 0,
            verifiedReportsCount: dbStats.verifiedReportsCount ?? 0,
            monthlyTrend: Array.isArray(dbStats.monthlyTrend) ? dbStats.monthlyTrend : []
          });
          return;
        }
      } catch (err) {
        console.warn("[Dashboard] /api/dashboard unavailable, syncing patient/report APIs:", err.message);
      }

      // Secondary fallback: sync individual tables if /api/dashboard endpoint wasn't reachable
      try {
        const [apiPatients, apiReports] = await Promise.all([
          fetchPatientsFromApi(),
          fetchReportsFromApi()
        ]);
        if (active) {
          setStats(computeDashboardStats(apiPatients, apiReports));
        }
      } catch {
        // Keep initial cached stats
      }
    };

    loadDashboardFromDb();
    return () => {
      active = false;
    };
  }, []);

  const {
    totalPatients,
    totalAiScreenings,
    highRiskCount,
    verifiedReportsCount,
    monthlyTrend
  } = stats;

  return (
    <Layout>
      <div className="dashboard-page-container">
        {/* PAGE HEADER */}
        <div className="page-header">
          <div>
            <h2 className="page-header-title">Clinical Dashboard</h2>
            <p className="page-header-subtitle">
              Real-time Overview of Oral Oncology Screening &amp; Patient Registry
            </p>
          </div>
          <button
            type="button"
            className="page-header-btn"
            onClick={() => navigate("/oral-screening")}
          >
            <FaMicroscope /> Start New Screening
          </button>
        </div>

        {/* UX4G KPI METRIC CARDS */}
        <div className="kpi-grid">
          <div className="kpi-card" style={{ borderLeftColor: "var(--ux4g-primary)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p>Total Registered Patients</p>
              <FaUserInjured style={{ color: "var(--ux4g-primary)", fontSize: "1.25rem" }} />
            </div>
            <h3>{totalPatients}</h3>
            <span className="ux4g-badge ux4g-badge-primary" style={{ width: "fit-content" }}>
              Hospital OPD Registry
            </span>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "var(--ux4g-saffron)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p>Total AI Screenings</p>
              <FaMicroscope style={{ color: "var(--ux4g-saffron)", fontSize: "1.25rem" }} />
            </div>
            <h3>{totalAiScreenings}</h3>
            <span className="ux4g-badge ux4g-badge-saffron" style={{ width: "fit-content" }}>
              Patients Screened
            </span>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "var(--ux4g-danger)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p>High-Risk / Pre-Malignant</p>
              <FaExclamationTriangle style={{ color: "var(--ux4g-danger)", fontSize: "1.25rem" }} />
            </div>
            <h3 style={{ color: "var(--ux4g-danger)" }}>{highRiskCount}</h3>
            <span className="ux4g-badge ux4g-badge-danger" style={{ width: "fit-content" }}>
              Biopsy Recommended
            </span>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "var(--ux4g-green)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p>Verified Clinical Reports</p>
              <FaCheckCircle style={{ color: "var(--ux4g-green)", fontSize: "1.25rem" }} />
            </div>
            <h3 style={{ color: "var(--ux4g-green)" }}>{verifiedReportsCount}</h3>
            <span className="ux4g-badge ux4g-badge-success" style={{ width: "fit-content" }}>
              Clinician Certified
            </span>
          </div>
        </div>

        {/* QUICK ACTIONS ROW */}
		{/* <div style={{ marginBottom: "2rem" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: "700", color: "var(--ux4g-neutral-800)", marginBottom: "0.875rem" }}>
            Quick Clinical Workflows
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
            <button
              type="button"
              className="ux4g-card"
              onClick={() => navigate("/patient-registration")}
              style={{ display: "flex", alignItems: "center", gap: "1rem", cursor: "pointer", textAlign: "left" }}
            >
              <div style={{ background: "var(--ux4g-primary-light)", padding: "10px", borderRadius: "8px", color: "var(--ux4g-primary)" }}>
                <FaUserPlus size={20} />
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.9375rem", color: "var(--ux4g-neutral-900)" }}>Register Patient</strong>
                <small style={{ color: "var(--ux4g-neutral-500)" }}>New intake profile</small>
              </div>
            </button>

            <button
              type="button"
              className="ux4g-card"
              onClick={() => navigate("/oral-screening")}
              style={{ display: "flex", alignItems: "center", gap: "1rem", cursor: "pointer", textAlign: "left" }}
            >
              <div style={{ background: "var(--ux4g-saffron-light)", padding: "10px", borderRadius: "8px", color: "#c25400" }}>
                <FaMicroscope size={20} />
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.9375rem", color: "var(--ux4g-neutral-900)" }}>Oral AI Screening</strong>
                <small style={{ color: "var(--ux4g-neutral-500)" }}>Instant lesion triage</small>
              </div>
            </button>

            <button
              type="button"
              className="ux4g-card"
              onClick={() => navigate("/data-annotation")}
              style={{ display: "flex", alignItems: "center", gap: "1rem", cursor: "pointer", textAlign: "left" }}
            >
              <div style={{ background: "var(--ux4g-green-light)", padding: "10px", borderRadius: "8px", color: "var(--ux4g-green)" }}>
                <FaPills size={20} />
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.9375rem", color: "var(--ux4g-neutral-900)" }}>Annotation Studio</strong>
                <small style={{ color: "var(--ux4g-neutral-500)" }}>Lesion ROI &amp; segmentation</small>
              </div>
            </button>

            <button
              type="button"
              className="ux4g-card"
              onClick={() => navigate("/patients")}
              style={{ display: "flex", alignItems: "center", gap: "1rem", cursor: "pointer", textAlign: "left" }}
            >
              <div style={{ background: "var(--ux4g-neutral-200)", padding: "10px", borderRadius: "8px", color: "var(--ux4g-neutral-700)" }}>
                <FaUsers size={20} />
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.9375rem", color: "var(--ux4g-neutral-900)" }}>Patient Directory</strong>
                <small style={{ color: "var(--ux4g-neutral-500)" }}>View all records</small>
              </div>
            </button>
          </div>
        </div> */}

        {/* CHART CARD */}
        <div className="chart-card">
          <div className="ux4g-card-header">
            <h3 className="ux4g-card-title">Monthly Screening Volume &amp; High-Risk Lesions Trend</h3>
            <span className="ux4g-badge ux4g-badge-primary">
              Patient Registration Analysis
            </span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={monthlyTrend} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis allowDecimals={false} stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#cbd5e1",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                }}
              />
              <Legend />
              <Bar dataKey="Patients" fill="#0b4f8a" radius={[4, 4, 0, 0]} name="Total Screenings" />
              <Bar dataKey="HighRisk" fill="#f47920" radius={[4, 4, 0, 0]} name="High-Risk Lesions" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
}
