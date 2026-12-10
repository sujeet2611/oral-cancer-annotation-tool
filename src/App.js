import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import ErrorBoundary from './components/ErrorBoundary';
import RequireAuth from './components/RequireAuth';
import PublicRoute from './components/PublicRoute';
import './assets/styles/ux4g.css';

import Navbar from './scripts/Navbar';
import Home from './scripts/Home';
import Ribbon from './scripts/Ribbon';
import About from './scripts/About';
import Howitworks from './scripts/Howitworks';
import ContactForm from './scripts/ContactForm';
import Footer from './scripts/Footer';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import NotFound from './pages/NotFound';
import Dashboard from './pages/Dashboard';
import PatientRegistration from './pages/PatientRegistration';
import OralScreening from './pages/OralScreening';
import DoctorConsultation from './pages/DoctorConsultation';
import Reports from './pages/Reports';
import LaboratoryTests from './pages/LaboratoryTests';
import Profile from './pages/Profile';
import DataUpload from './pages/DataUpload';
import DataAnnotation from './pages/DataAnnotation';
import Patients from './pages/Patients';
import PatientDetailHistory from './pages/PatientDetailHistory';
import Prescription from './pages/Prescription';

function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <ErrorBoundary>
        <Router>
          <Routes>
            {/* Landing page — accessible to guests; logged-in users redirected to /dashboard */}
            <Route
              path="/"
              element={
                <PublicRoute>
                  <Navbar />
                  <div id="main-content">
                    <Home />
                    <Ribbon />
                    <About />
                    <Howitworks />
                    <ContactForm />
                  </div>
                  <Footer />
                </PublicRoute>
              }
            />

            {/* Auth routes — accessible to guests; logged-in users redirected to /dashboard */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Clinical workspace routes — require login */}
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/patient-registration" element={<RequireAuth><PatientRegistration /></RequireAuth>} />
            <Route path="/patients" element={<RequireAuth><Patients /></RequireAuth>} />
            <Route path="/patients/:id" element={<RequireAuth><PatientDetailHistory /></RequireAuth>} />
            <Route path="/prescription" element={<RequireAuth><Prescription /></RequireAuth>} />
            <Route path="/doctor-consultation" element={<RequireAuth><DoctorConsultation /></RequireAuth>} />
            <Route path="/oral-screening" element={<RequireAuth><OralScreening /></RequireAuth>} />
            <Route path="/reports" element={<RequireAuth><Reports /></RequireAuth>} />
            <Route path="/laboratory-tests" element={<RequireAuth><LaboratoryTests /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/data-upload" element={<RequireAuth><DataUpload /></RequireAuth>} />
            <Route path="/data-annotation" element={<RequireAuth><DataAnnotation /></RequireAuth>} />

            {/* Catch-all — unmatched URLs previously rendered a blank page */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
        </ErrorBoundary>
      </AuthProvider>
    </AccessibilityProvider>
  );
}

export default App;
