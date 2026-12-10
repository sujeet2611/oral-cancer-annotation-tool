import { consultationsApi } from "../services/api";

const CONSULTATIONS_STORAGE_KEY = "icmr_oral_cancer_consultations_v1";

const _getRawLocalConsultations = () => {
  try {
    const data = localStorage.getItem(CONSULTATIONS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const _setRawLocalConsultations = (consultations) => {
  localStorage.setItem(CONSULTATIONS_STORAGE_KEY, JSON.stringify(consultations));
};

export const getAllConsultations = () => {
  return _getRawLocalConsultations();
};

export const fetchConsultationsFromApi = async () => {
  try {
    const apiConsultations = await consultationsApi.getAll();
    if (Array.isArray(apiConsultations)) {
      _setRawLocalConsultations(apiConsultations);
      return apiConsultations;
    }
  } catch (err) {
    console.warn("fetchConsultationsFromApi failed, returning local cache:", err.message);
  }
  return _getRawLocalConsultations();
};

export const saveConsultation = async (consultData) => {
  const consultations = _getRawLocalConsultations();
  const index = consultations.findIndex((c) => c.id === consultData.id);

  let updated;
  if (index >= 0) {
    updated = consultations.map((c) => (c.id === consultData.id ? { ...c, ...consultData } : c));
  } else {
    updated = [consultData, ...consultations];
  }
  _setRawLocalConsultations(updated);

  try {
    const isUpdate = index >= 0;
    const saved = isUpdate
      ? await consultationsApi.update(consultData.id, consultData)
      : await consultationsApi.save(consultData);
    if (saved && saved.id) {
      const merged = updated.map((c) => (c.id === saved.id ? saved : c));
      _setRawLocalConsultations(merged);
      return saved;
    }
  } catch (err) {
    console.warn("Backend API save failed, saved locally:", err.message);
  }

  return consultData;
};

export const deleteConsultation = async (id) => {
  const consultations = _getRawLocalConsultations();
  const updated = consultations.filter((c) => c.id !== id);
  _setRawLocalConsultations(updated);

  try {
    await consultationsApi.delete(id);
  } catch (err) {
    console.warn("Backend API delete failed, deleted locally:", err.message);
  }
};
