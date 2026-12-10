import { prescriptionsApi } from "../services/api";

const PRESCRIPTIONS_STORAGE_KEY = "icmr_oral_cancer_prescriptions_v1";

const _getRawLocalPrescriptions = () => {
  try {
    const data = localStorage.getItem(PRESCRIPTIONS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const _setRawLocalPrescriptions = (prescriptions) => {
  localStorage.setItem(PRESCRIPTIONS_STORAGE_KEY, JSON.stringify(prescriptions));
};

export const getAllPrescriptions = () => {
  return _getRawLocalPrescriptions();
};

export const fetchPrescriptionsFromApi = async () => {
  try {
    const apiPrescriptions = await prescriptionsApi.getAll();
    if (Array.isArray(apiPrescriptions)) {
      _setRawLocalPrescriptions(apiPrescriptions);
      return apiPrescriptions;
    }
  } catch (err) {
    console.warn("fetchPrescriptionsFromApi failed, returning local cache:", err.message);
  }
  return _getRawLocalPrescriptions();
};

export const savePrescription = async (prescriptionData) => {
  const prescriptions = _getRawLocalPrescriptions();
  const index = prescriptions.findIndex((p) => p.id === prescriptionData.id);

  let updated;
  if (index >= 0) {
    updated = prescriptions.map((p) => (p.id === prescriptionData.id ? { ...p, ...prescriptionData } : p));
  } else {
    updated = [prescriptionData, ...prescriptions];
  }
  _setRawLocalPrescriptions(updated);

  try {
    const saved = await prescriptionsApi.save(prescriptionData);
    if (saved && saved.id) {
      const merged = updated.map((p) => (p.id === saved.id ? saved : p));
      _setRawLocalPrescriptions(merged);
      return saved;
    }
  } catch (err) {
    console.warn("Backend API save failed, saved locally:", err.message);
  }

  return prescriptionData;
};

export const deletePrescription = async (id) => {
  const prescriptions = _getRawLocalPrescriptions();
  const updated = prescriptions.filter((p) => p.id !== id);
  _setRawLocalPrescriptions(updated);

  try {
    await prescriptionsApi.delete(id);
  } catch (err) {
    console.warn("Backend API delete failed, deleted locally:", err.message);
  }
};
