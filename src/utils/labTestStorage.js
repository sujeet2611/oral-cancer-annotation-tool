import { labTestsApi } from "../services/api";

const LAB_TESTS_STORAGE_KEY = "icmr_oral_cancer_lab_tests_v1";

const _getRawLocalLabTests = () => {
  try {
    const data = localStorage.getItem(LAB_TESTS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const _setRawLocalLabTests = (labTests) => {
  localStorage.setItem(LAB_TESTS_STORAGE_KEY, JSON.stringify(labTests));
};

export const getAllLabTests = () => {
  return _getRawLocalLabTests();
};

export const fetchLabTestsFromApi = async () => {
  try {
    const apiLabTests = await labTestsApi.getAll();
    if (Array.isArray(apiLabTests)) {
      _setRawLocalLabTests(apiLabTests);
      return apiLabTests;
    }
  } catch (err) {
    console.warn("fetchLabTestsFromApi failed, returning local cache:", err.message);
  }
  return _getRawLocalLabTests();
};

export const saveLabTest = async (labTestData) => {
  const labTests = _getRawLocalLabTests();
  const index = labTests.findIndex((l) => l.id === labTestData.id);

  let updated;
  if (index >= 0) {
    updated = labTests.map((l) => (l.id === labTestData.id ? { ...l, ...labTestData } : l));
  } else {
    updated = [labTestData, ...labTests];
  }
  _setRawLocalLabTests(updated);

  try {
    const saved = await labTestsApi.save(labTestData);
    if (saved && saved.id) {
      const merged = updated.map((l) => (l.id === saved.id ? saved : l));
      _setRawLocalLabTests(merged);
      return saved;
    }
  } catch (err) {
    console.warn("Backend API save failed, saved locally:", err.message);
  }

  return labTestData;
};

export const deleteLabTest = async (id) => {
  const labTests = _getRawLocalLabTests();
  const updated = labTests.filter((l) => l.id !== id);
  _setRawLocalLabTests(updated);

  try {
    await labTestsApi.delete(id);
  } catch (err) {
    console.warn("Backend API delete failed, deleted locally:", err.message);
  }
};
