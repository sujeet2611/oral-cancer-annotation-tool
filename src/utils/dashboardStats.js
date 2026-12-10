const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parseRecordDate = (dateStr, createdAt) => {
  if (dateStr && typeof dateStr === "string") {
    const clean = dateStr.trim();
    const iso = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }
    const dmy = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) {
      return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    }
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2020) {
      return parsed;
    }
  }
  if (createdAt) {
    const num = Number(createdAt);
    if (!Number.isNaN(num) && num > 1000000000000) {
      const d = new Date(num);
      if (!Number.isNaN(d.getTime()) && d.getFullYear() >= 2020) return d;
    }
  }
  return null;
};

/**
 * Compute live dashboard KPIs and monthly screening trend from patient and report arrays.
 */
export const computeDashboardStats = (patients = [], reports = []) => {
  const safePatients = Array.isArray(patients) ? patients : [];
  const safeReports = Array.isArray(reports) ? reports : [];

  const totalPatients = safePatients.length;
  const totalAiScreenings = safePatients.filter(
    (p) => (Array.isArray(p.annotations) && p.annotations.length > 0) || p.aiConfidence != null || Boolean(p.cancerType)
  ).length;

  const highRiskCount = safePatients.filter(
    (p) => p.riskCategory && String(p.riskCategory).toLowerCase().includes("high")
  ).length;

  const verifiedPatientIds = new Set(
    safePatients.filter((p) => p.verificationStatus === "Verified").map((p) => p.id)
  );
  const verifiedReportRows = safeReports.filter((r) => r.status === "Verified");
  verifiedReportRows.forEach((r) => {
    if (r.patientId) verifiedPatientIds.add(r.patientId);
  });
  const verifiedReportsCount = Math.max(verifiedReportRows.length, verifiedPatientIds.size);

  const now = new Date();
  const buckets = new Map();
  const ensureBucket = (year, monthIndex) => {
    const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        name: `${MONTH_NAMES[monthIndex]} '${String(year).slice(-2)}`,
        Patients: 0,
        HighRisk: 0
      });
    }
    return buckets.get(key);
  };

  safePatients.forEach((p) => {
    const d = parseRecordDate(p.examDate || p.date, p.createdAt) || now;
    const bucket = ensureBucket(d.getFullYear(), d.getMonth());
    bucket.Patients += 1;
    if (p.riskCategory && String(p.riskCategory).toLowerCase().includes("high")) {
      bucket.HighRisk += 1;
    }
  });

  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const startMonth = Math.max(0, curMonth - 4);
  for (let m = startMonth; m <= curMonth; m += 1) {
    ensureBucket(curYear, m);
  }

  const monthlyTrend = Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));

  return {
    totalPatients,
    totalAiScreenings,
    highRiskCount,
    verifiedReportsCount,
    monthlyTrend
  };
};
