// ============================================================
//  doctorStorage.js
//  Resolves the list of registered doctors for popup dropdowns.
//
//  Priority order:
//   1. Live API response  (GET /api/auth/doctors  → { doctors: [...] })
//   2. Locally registered users stored in localStorage by AuthContext
//      (key: "icmr_registered_users") with role === "doctor"
//   3. Built-in demo doctor account as last-resort seed
//
//  All three sources are merged and deduplicated by email so that
//  doctors registered while the backend was offline still appear.
// ============================================================

import { authApi } from "../services/api";

/** Demo doctor seed – mirrors the DEMO_ACCOUNTS entry in AuthContext */
const DEMO_DOCTOR = {
  id: "demo_doctor",
  name: "Dr. A. Sharma",
  email: "doctor@icmr.gov.in",
  role: "doctor"
};

/**
 * Read locally-registered users (saved by AuthContext when backend is offline)
 * and return only those whose role is "doctor".
 */
const getLocalDoctors = () => {
  try {
    const raw = localStorage.getItem("icmr_registered_users");
    const users = raw ? JSON.parse(raw) : [];
    return users
      .filter((u) => u.role === "doctor")
      .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
  } catch {
    return [];
  }
};

/**
 * Merge multiple doctor arrays, deduplicating by lowercase email.
 * Sources listed earlier take precedence.
 */
const mergeDoctors = (...sources) => {
  const seen = new Set();
  const result = [];
  for (const list of sources) {
    for (const doc of list) {
      const key = (doc.email || "").toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(doc);
      }
    }
  }
  return result;
};

/**
 * Fetch all doctors for use in popup select fields.
 *
 * Always resolves (never rejects) — falls back gracefully so the
 * dropdown is never empty as long as at least one doctor exists anywhere.
 *
 * @returns {Promise<Array<{id, name, email, role}>>}
 */
export const fetchDoctors = async () => {
  let apiDoctors = [];
  try {
    const data = await authApi.getDoctors();
    if (data && Array.isArray(data.doctors)) {
      apiDoctors = data.doctors;
    }
  } catch {
    // backend unreachable – proceed with local sources only
  }

  const localDoctors = getLocalDoctors();

  // Build final merged list: API first, then local offline registrations,
  // then the built-in demo doctor as a fallback seed.
  const merged = mergeDoctors(apiDoctors, localDoctors, [DEMO_DOCTOR]);

  return merged;
};
