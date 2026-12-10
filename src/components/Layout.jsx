import React from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "../oral_screen.css";

export default function Layout({ children }) {
  return (
    <div className="ux4g-app-layout">
      {/* Top Clinical Header */}
      <Header />

      {/* Main Workspace with Sidebar and Content Area */}
      <div className="ux4g-app-body">
        <Sidebar />
        <main id="main-content" className="ux4g-main-viewport" role="main">
          <div className="ux4g-page-content-wrapper">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
