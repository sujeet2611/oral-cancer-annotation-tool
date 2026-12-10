import { reportsApi } from "../services/api";

const REPORTS_STORAGE_KEY = "icmr_oral_cancer_reports_v1";

const _getRawLocalReports = () => {
  try {
    const data = localStorage.getItem(REPORTS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const _setRawLocalReports = (reports) => {
  localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(reports));
};

export const getAllReports = () => {
  return _getRawLocalReports();
};

export const fetchReportsFromApi = async () => {
  try {
    const apiReports = await reportsApi.getAll();
    if (Array.isArray(apiReports)) {
      _setRawLocalReports(apiReports);
      return apiReports;
    }
  } catch (err) {
    console.warn("fetchReportsFromApi failed, returning local cache:", err.message);
  }
  return _getRawLocalReports();
};

export const saveReport = async (reportData) => {
  const reports = _getRawLocalReports();
  const index = reports.findIndex((r) => r.id === reportData.id);

  let updated;
  if (index >= 0) {
    updated = reports.map((r) => (r.id === reportData.id ? { ...r, ...reportData } : r));
  } else {
    updated = [reportData, ...reports];
  }
  _setRawLocalReports(updated);

  try {
    const saved = await reportsApi.save(reportData);
    if (saved && saved.id) {
      const merged = updated.map((r) => (r.id === saved.id ? saved : r));
      _setRawLocalReports(merged);
      return saved;
    }
  } catch (err) {
    console.warn("Backend API save failed, saved locally:", err.message);
  }

  return reportData;
};

export const deleteReport = async (id) => {
  const reports = _getRawLocalReports();
  const updated = reports.filter((r) => r.id !== id);
  _setRawLocalReports(updated);

  try {
    await reportsApi.delete(id);
  } catch (err) {
    console.warn("Backend API delete failed, deleted locally:", err.message);
  }
};
