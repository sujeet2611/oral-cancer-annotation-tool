import React, { useState } from "react";
import { Link } from "react-router-dom";
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const onSubmit = (e) => { e.preventDefault(); if (email) setSent(true); };
  return (
    <div style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#f1f5f9"}}>
      <form onSubmit={onSubmit} className="card" style={{minWidth:320}}>
        <h2>Reset password</h2>
        {!sent ? (
          <div style={{display:"grid",gap:8}}>
            <input className="input" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
            <button className="button" type="submit">Send reset link</button>
            <div><Link to="/login">Back to login</Link></div>
          </div>
        ) : (
          <div>
            <p>Check your email for reset instructions.</p>
            <div><Link to="/login">Back to login</Link></div>
          </div>
        )}
      </form>
    </div>
  ); }