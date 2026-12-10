// ============================================================
//   ICMR ORAL CANCER - BACKEND API CLIENT SERVICE
//   Communicates with Node.js Express API on http://localhost:5001
// ============================================================

const getApiBaseUrl = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL;
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    return `http://${window.location.hostname}:5001/api`;
  }
  return 'http://localhost:5001/api';
};

const API_BASE_URL = getApiBaseUrl();
const TOKEN_KEY = 'icmr_auth_token';

export const getAuthToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

const getHeaders = (customHeaders = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders
  };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// Generic Fetch Wrapper
const request = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    ...options,
    headers: getHeaders(options.headers)
  };

  try {
    const response = await fetch(url, config);
    const contentType = response.headers.get('content-type');
    let data = null;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorMessage = (data && data.message) ? data.message : `API Error: ${response.status} ${response.statusText}`;
      const httpError = new Error(errorMessage);
      httpError.status = response.status;
      throw httpError;
    }

    return data;
  } catch (error) {
    console.warn(`[API Client Error] Request to ${url} failed:`, error.message);
    throw error;
  }
};

// Fetch wrapper for multipart/form-data uploads (no JSON Content-Type — the
// browser sets the multipart boundary itself)
const uploadRequest = async (endpoint, formData) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {};
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const response = await fetch(url, { method: 'POST', headers, body: formData });
    const data = await response.json();
    if (!response.ok) {
      const httpError = new Error(data?.message || `API Error: ${response.status} ${response.statusText}`);
      httpError.status = response.status;
      throw httpError;
    }
    return data;
  } catch (error) {
    console.warn(`[API Client Error] Upload to ${url} failed:`, error.message);
    throw error;
  }
};

// AUTH API CALLS
export const authApi = {
  login: async (email, password) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data && data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  register: async (name, email, password, phone, role) => {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone, role })
    });
    if (data && data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  getCurrentUser: async () => {
    return await request('/auth/me', { method: 'GET' });
  },

  getDoctors: async () => {
    return await request('/auth/doctors', { method: 'GET' });
  },

  updateProfile: async (profileData) => {
    return await request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  },

  logout: () => {
    setAuthToken(null);
  }
};

// PATIENTS API CALLS
export const patientsApi = {
  getAll: async () => {
    return await request('/patients', { method: 'GET' });
  },

  getById: async (id) => {
    return await request(`/patients/${id}`, { method: 'GET' });
  },

  save: async (patientData) => {
    if (patientData.id) {
      // Check if updating or creating
      return await request(`/patients/${patientData.id}`, {
        method: 'PUT',
        body: JSON.stringify(patientData)
      });
    } else {
      return await request('/patients', {
        method: 'POST',
        body: JSON.stringify(patientData)
      });
    }
  },

  delete: async (id) => {
    return await request(`/patients/${id}`, { method: 'DELETE' });
  },

  importBulk: async (patientsArray) => {
    return await request('/patients/import', {
      method: 'POST',
      body: JSON.stringify(patientsArray)
    });
  }
};

// DOCTOR CONSULTATIONS API CALLS
export const consultationsApi = {
  getAll: async (patientId) => {
    const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
    return await request(`/consultations${qs}`, { method: "GET" });
  },

  getById: async (id) => {
    return await request(`/consultations/${id}`, { method: "GET" });
  },

  save: async (consultData) => {
    return await request("/consultations", {
      method: "POST",
      body: JSON.stringify(consultData)
    });
  },

  update: async (id, consultData) => {
    return await request(`/consultations/${id}`, {
      method: "PUT",
      body: JSON.stringify(consultData)
    });
  },

  delete: async (id) => {
    return await request(`/consultations/${id}`, { method: "DELETE" });
  }
};

// REPORTS API CALLS
export const reportsApi = {
  getAll: async (patientId) => {
    const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
    return await request(`/reports${qs}`, { method: "GET" });
  },

  save: async (reportData) => {
    return await request("/reports", {
      method: "POST",
      body: JSON.stringify(reportData)
    });
  },

  delete: async (id) => {
    return await request(`/reports/${id}`, { method: "DELETE" });
  }
};

// LABORATORY TESTS API CALLS
export const labTestsApi = {
  getAll: async (patientId) => {
    const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
    return await request(`/lab-tests${qs}`, { method: "GET" });
  },

  save: async (labTestData) => {
    return await request("/lab-tests", {
      method: "POST",
      body: JSON.stringify(labTestData)
    });
  },

  delete: async (id) => {
    return await request(`/lab-tests/${id}`, { method: "DELETE" });
  }
};

// PRESCRIPTIONS API CALLS
export const prescriptionsApi = {
  getAll: async (patientId) => {
    const qs = patientId ? `?patientId=${encodeURIComponent(patientId)}` : "";
    return await request(`/prescriptions${qs}`, { method: "GET" });
  },

  save: async (prescriptionData) => {
    return await request("/prescriptions", {
      method: "POST",
      body: JSON.stringify(prescriptionData)
    });
  },

  delete: async (id) => {
    return await request(`/prescriptions/${id}`, { method: "DELETE" });
  }
};

// DATASET IMAGES API CALLS (AI/ML training corpus ingestion)
export const datasetImagesApi = {
  uploadImages: async (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    return await uploadRequest('/dataset-images/upload', formData);
  },

  uploadZip: async (zipFile) => {
    const formData = new FormData();
    formData.append('zip', zipFile);
    return await uploadRequest('/dataset-images/upload-zip', formData);
  },

  getAll: async () => {
    return await request('/dataset-images', { method: 'GET' });
  }
};

// DASHBOARD API CALLS
export const dashboardApi = {
  getSummary: async () => {
    return await request("/dashboard", { method: "GET" });
  }
};

const api = {
  authApi,
  patientsApi,
  consultationsApi,
  reportsApi,
  labTestsApi,
  prescriptionsApi,
  datasetImagesApi,
  dashboardApi,
  getAuthToken,
  setAuthToken
};

export default api;
