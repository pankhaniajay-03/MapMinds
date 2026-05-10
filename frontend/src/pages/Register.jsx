import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider";
import Header from "../components/Header";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import { Mail, Lock, User, Sparkles } from "lucide-react";

export default function Register() {
  const { registerEmail, loginGoogle } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    try {
      await registerEmail(email, pw, name);
      toast.success("Welcome to Traveloop!");
      nav("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand">
      <Header />
      <div className="max-w-md mx-auto px-6 py-16">
        <div className="overline mb-3">Begin the journey</div>
        <h1 className="font-heading text-4xl font-light tracking-tight mb-2">Create your account</h1>
        <p className="text-inkSoft text-sm mb-8">Three minutes to your first AI itinerary.</p>

        <form onSubmit={submit} className="space-y-4 clay-card p-6" data-testid="register-form">
          <div>
            <label className="text-xs uppercase tracking-wider text-inkSoft">Name</label>
            <div className="relative mt-1">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft" />
              <Input data-testid="register-name" className="pl-9" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" />
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-inkSoft">Email</label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft" />
              <Input data-testid="register-email" className="pl-9" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-inkSoft">Password</label>
            <div className="relative mt-1">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft" />
              <Input data-testid="register-password" className="pl-9" type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="6+ characters" />
            </div>
          </div>
          <Button type="submit" disabled={busy} className="w-full bg-terra hover:bg-terraDark text-white rounded-full h-11" data-testid="register-submit">
            <Sparkles className="w-4 h-4 mr-2" /> {busy ? "Creating…" : "Create account"}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-inkSoft">
          <div className="flex-1 h-px bg-edge" /> or <div className="flex-1 h-px bg-edge" />
        </div>

        <button onClick={loginGoogle} className="w-full pill-btn bg-white border border-edge hover:bg-sandDeep" data-testid="register-google">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="" />
          Continue with Google
        </button>

        <p className="text-sm text-inkSoft mt-8 text-center">
          Already have an account? <Link to="/login" className="text-terra hover:underline" data-testid="link-login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
