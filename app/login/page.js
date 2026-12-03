"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      router.replace("/"); router.refresh();
    } catch (cause) { setError(cause.message); setBusy(false); }
  }
  return <main className="login-page"><form className="lgn" onSubmit={submit}><h1>SM Fitness Admin</h1><label className="lab">Username<input autoFocus type="text" value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username"/></label><label className="lab">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password"/></label>{error&&<div className="err" role="alert">{error}</div>}<button className="btn" disabled={busy}>{busy?"Verifying…":"Continue"}</button></form><style>{`.login-page{min-height:100vh;display:grid;place-items:center;padding:24px}.lgn{width:min(420px,100%);display:grid;gap:16px;padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--card)}.lgn h1{margin:0;font-size:24px}.lgn .lab{display:grid;gap:7px}.lgn input{width:100%;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--fg)}.lgn .btn{width:100%}`}</style></main>;
}
