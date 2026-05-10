import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider";
import Header from "../components/Header";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import { Mail, Lock, Sparkles } from "lucide-react";

export default function Login() {
  const { loginEmail, loginGoogle } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await loginEmail(email, pw);
      toast.success("Welcome back!");
      nav("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand">
      <Header />
      <div className="max-w-md mx-auto px-6 py-16">
        <div className="overline mb-3">Welcome back</div>
        <h1 className="font-heading text-4xl font-light tracking-tight mb-2">Sign in to Traveloop</h1>
        <p className="text-inkSoft text-sm mb-8">Pick up your itineraries right where you left them.</p>

        <form onSubmit={submit} className="space-y-4 clay-card p-6" data-testid="login-form">
          <div>
            <label className="text-xs uppercase tracking-wider text-inkSoft">Email</label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft" />
              <Input data-testid="login-email" className="pl-9" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-inkSoft">Password</label>
            <div className="relative mt-1">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft" />
              <Input data-testid="login-password" className="pl-9" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
            </div>
          </div>
          <Button type="submit" disabled={busy} className="w-full bg-terra hover:bg-terraDark text-white rounded-full h-11" data-testid="login-submit">
            <Sparkles className="w-4 h-4 mr-2" /> {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-inkSoft">
          <div className="flex-1 h-px bg-edge" /> or <div className="flex-1 h-px bg-edge" />
        </div>

        <button onClick={loginGoogle} className="w-full pill-btn bg-white border border-edge hover:bg-sandDeep" data-testid="login-google">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="" />
          Continue with Google
        </button>

        <p className="text-sm text-inkSoft mt-8 text-center">
          New here? <Link to="/register" className="text-terra hover:underline" data-testid="link-register">Create account</Link>
        </p>
      </div>
    </div>
  );
}
