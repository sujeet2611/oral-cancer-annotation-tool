import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authApi, getAuthToken } from "../services/api";
import { fetchPatientsFromApi } from "../utils/patientStorage";
import { fetchReportsFromApi } from "../utils/reportStorage";

const AuthContext = createContext(null);

// Default recognized demo accounts (used for testing / offline mode)
const DEFAULT_DEMO_ACCOUNTS = [
  { email: "doctor@icmr.gov.in", passwords: ["Doctor@123", "password123", "doctor123"], name: "Dr. A. Sharma", role: "doctor" },
  { email: "admin@icmr.gov.in", passwords: ["Admin@123", "password123", "admin123"], name: "Admin Officer", role: "admin" },
  { email: "lab@icmr.gov.in", passwords: ["Lab@123", "password123", "lab123"], name: "R. Verma (Lab Tech)", role: "lab" },
  { email: "reception@icmr.gov.in", passwords: ["Reception@123", "password123", "reception123"], name: "P. Singh (Reception)", role: "reception" },
];

const getRegisteredUsers = () => {
  try {
    const raw = localStorage.getItem("icmr_registered_users");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveRegisteredUser = (newUser) => {
  try {
    const users = getRegisteredUsers();
    const existingIndex = users.findIndex(u => u.email.toLowerCase() === newUser.email.toLowerCase());
    if (existingIndex >= 0) {
      users[existingIndex] = newUser;
    } else {
      users.push(newUser);
    }
    localStorage.setItem("icmr_registered_users", JSON.stringify(users));
  } catch (e) {
    console.warn("Failed to save registered user locally", e);
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("icmr_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // Sync session with backend on load if token exists
  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const res = await authApi.getCurrentUser();
          if (res && res.user) {
            setUser(res.user);
            localStorage.setItem("icmr_user", JSON.stringify(res.user));
            fetchPatientsFromApi().catch(() => {});
            fetchReportsFromApi().catch(() => {});
          }
        } catch (err) {
          if (err.status === 401 || err.status === 403) {
            // Token expired or invalid
            logout();
          } else {
            console.warn("Backend session validation fallback to local cache");
          }
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem("icmr_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("icmr_user");
    }
  }, [user]);

  const login = async (email, password) => {
    const cleanEmail = (email || "").trim();
    const cleanPassword = (password || "").trim();

    if (!cleanEmail || !cleanPassword) {
      return { success: false, message: "Email and password are required." };
    }

    try {
      const data = await authApi.login(cleanEmail, cleanPassword);
      if (data && data.user) {
        localStorage.setItem("icmr_user", JSON.stringify(data.user));
        setUser(data.user);
        fetchPatientsFromApi().catch(() => {});
        fetchReportsFromApi().catch(() => {});
        return { success: true, user: data.user };
      }
      return { success: false, message: "Invalid email or password." };
    } catch (err) {
      if (err.status && err.status !== 500) {
        // Backend responded with client error (e.g. 401 Unauthorized, 429 Too Many Requests, 400 Bad Request)
        return { success: false, message: err.message || "Invalid email or password." };
      }

      // Backend unreachable or database offline (500): check against registered local users and predefined demo accounts
      const normalizedEmail = cleanEmail.toLowerCase();
      
      // Check registered users in local storage
      const registeredUsers = getRegisteredUsers();
      const localRegistered = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.password === cleanPassword
      );

      if (localRegistered) {
        const safeUser = {
          id: localRegistered.id || Date.now(),
          name: localRegistered.name,
          email: localRegistered.email,
          role: localRegistered.role || "doctor",
          phone: localRegistered.phone || "",
          bio: localRegistered.bio || "",
          avatar: localRegistered.avatar || ""
        };
        localStorage.setItem("icmr_user", JSON.stringify(safeUser));
        setUser(safeUser);
        // Try to obtain a real JWT from the backend demo-token endpoint
        try {
          const baseUrl = `http://${window.location.hostname}:5001/api`;
          const tokenRes = await fetch(`${baseUrl}/auth/demo-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail, password: cleanPassword })
          });
          if (tokenRes.ok) {
            const tokenData = await tokenRes.json();
            if (tokenData.token) localStorage.setItem("icmr_auth_token", tokenData.token);
          }
        } catch { /* backend still unreachable, proceed without token */ }
        return { success: true, user: safeUser };
      }

      // Check default demo accounts
      const demoMatch = DEFAULT_DEMO_ACCOUNTS.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.passwords.includes(cleanPassword)
      );

      if (demoMatch) {
        const safeUser = {
          id: Date.now(),
          name: demoMatch.name,
          email: demoMatch.email,
          role: demoMatch.role,
          phone: "",
          bio: "",
          avatar: ""
        };
        localStorage.setItem("icmr_user", JSON.stringify(safeUser));
        setUser(safeUser);
        // Try to obtain a real JWT from the backend demo-token endpoint
        try {
          const baseUrl = `http://${window.location.hostname}:5001/api`;
          const tokenRes = await fetch(`${baseUrl}/auth/demo-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail, password: cleanPassword })
          });
          if (tokenRes.ok) {
            const tokenData = await tokenRes.json();
            if (tokenData.token) localStorage.setItem("icmr_auth_token", tokenData.token);
          }
        } catch { /* backend still unreachable, proceed without token */ }
        return { success: true, user: safeUser };
      }

      // Explicitly reject invalid credentials — never auto-login with wrong credentials
      return { success: false, message: "Invalid email or password. Please try again." };
    }
  };

  const register = async (name, email, password, phone, role) => {
    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim();
    const cleanPassword = (password || "").trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      return { success: false, message: "All required fields must be provided." };
    }

    try {
      const data = await authApi.register(cleanName, cleanEmail, cleanPassword, phone, role);
      if (data && data.user) {
        localStorage.setItem("icmr_user", JSON.stringify(data.user));
        setUser(data.user);
        fetchPatientsFromApi().catch(() => {});
        fetchReportsFromApi().catch(() => {});
        return { success: true, user: data.user };
      }
      return { success: false, message: "Registration failed" };
    } catch (err) {
      if (err.status && err.status !== 500) {
        // Backend responded with client error (e.g. 400 Bad Request, 409 Duplicate Email)
        return { success: false, message: err.message || "Registration failed" };
      }

      // Backend unreachable or database offline (500): register locally as fallback
      const normalizedEmail = cleanEmail.toLowerCase();
      const registeredUsers = getRegisteredUsers();

      const emailExists = registeredUsers.some(u => u.email.toLowerCase() === normalizedEmail) ||
        DEFAULT_DEMO_ACCOUNTS.some(u => u.email.toLowerCase() === normalizedEmail);

      if (emailExists) {
        return { success: false, message: "An account with this email already exists." };
      }

      const normalizedRole = (role || "").toLowerCase().replace("receptionist", "reception").replace("lab technician", "lab");
      const assignedRole = ["admin", "doctor", "lab", "reception"].includes(normalizedRole)
        ? normalizedRole
        : "doctor";

      const newUser = {
        id: Date.now(),
        name: cleanName,
        email: normalizedEmail,
        password: cleanPassword,
        phone: phone || "",
        role: assignedRole,
        bio: "",
        avatar: ""
      };
      saveRegisteredUser(newUser);

      const safeUser = { ...newUser };
      delete safeUser.password;
      localStorage.setItem("icmr_user", JSON.stringify(safeUser));
      setUser(safeUser);
      return { success: true, user: safeUser };
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem("icmr_user");
      localStorage.removeItem("icmr_auth_token");
      sessionStorage.clear();
    } catch (e) {
      console.warn("Error clearing local session storage", e);
    }
    authApi.logout();
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const data = await authApi.updateProfile(profileData);
      if (data && data.user) {
        localStorage.setItem("icmr_user", JSON.stringify(data.user));
        setUser(data.user);
        return { success: true, user: data.user };
      }
      return { success: false, message: 'Update failed' };
    } catch (err) {
      // Fallback: update local state only
      const merged = { ...user, ...profileData };
      delete merged.currentPassword;
      delete merged.newPassword;
      localStorage.setItem("icmr_user", JSON.stringify(merged));
      setUser(merged);
      return { success: true, user: merged, fallback: true, message: err.message };
    }
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateProfile }),
    [user, loading] // eslint-disable-line
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}