import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled UI error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f5f9", padding: "24px" }}>
          <div style={{ background: "#ffffff", padding: "32px", borderRadius: "12px", border: "1px solid #e2e8f0", maxWidth: "520px", textAlign: "center" }}>
            <h2 style={{ color: "#dc2626", marginTop: 0 }}>Something went wrong</h2>
            <p style={{ color: "#64748b", fontSize: "14px" }}>{this.state.error.message}</p>
            <button
              type="button"
              className="ux4g-btn ux4g-btn-primary"
              onClick={() => {
                this.setState({ error: null });
                window.location.href = "/dashboard";
              }}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
