import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return setError("Email and password are required.");
    setError("");
    const result = await login(email, password);
    if (result && result.success) {
      navigate("/dashboard", { replace: true });
    } else {
      setError((result && result.message) || "Failed to log in");
    }
  };
  return (
    <div style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#f1f5f9"}}>
      <form onSubmit={onSubmit} className="card" style={{minWidth:320}}>
        <h2>Login</h2>
        {error && <div style={{color:"crimson", marginBottom:8}}>{error}</div>}
        <div style={{display:"grid",gap:8}}>
          <input className="input" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
          <button className="button" type="submit">Sign in</button>
          <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
            <Link to="/register">Register</Link>
            <Link to="/">Back to Home</Link>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
        </div>
      </form>
    </div>
  ); }