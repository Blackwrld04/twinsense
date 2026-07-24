"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/dashboard");
  };

  return (
    <div className="login-wrap fade-in">
      <div className="login-left">
        <div style={{ maxWidth: 400, width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 40 }}>
            <svg width="32" height="32" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="3" fill="currentColor" />
              <circle cx="10" cy="3"  r="1.5" fill="currentColor" opacity=".7" />
              <circle cx="10" cy="17" r="1.5" fill="currentColor" opacity=".7" />
              <circle cx="3"  cy="10" r="1.5" fill="currentColor" opacity=".7" />
              <circle cx="17" cy="10" r="1.5" fill="currentColor" opacity=".7" />
            </svg>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>TwinSense</h1>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-1px", marginBottom: 8, textAlign: "center" }}>Welcome back</h2>
          <p className="muted" style={{ marginBottom: 32, fontSize: 15, textAlign: "center" }}>
            Sign in to access your health twin dashboard.
          </p>

          <form onSubmit={handleLogin} style={{ width: "100%" }}>
            <div className="field" style={{ marginBottom: 16 }}>
              <label>Email address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="patient@example.com" />
            </div>
            <div className="field" style={{ marginBottom: 24 }}>
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <button className="btn-primary btn-full bounce-on-hover" type="submit" style={{ padding: "14px 24px", fontSize: 15 }}>
              Sign in
            </button>
          </form>

          <p className="muted" style={{ marginTop: 20, textAlign: "center", fontSize: 12 }}>
            Demo credentials: any email / password
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-right-overlay">
          <h2>Preventive Health.<br />Powered by your<br />digital twin.</h2>
          <p>Continuous sepsis surveillance via<br />deterministic digital twin state machines.</p>
        </div>
      </div>
    </div>
  );
}
