import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../components/AuthProvider";

export default function AuthCallback() {
  const nav = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = window.location.hash || "";
    const m = hash.match(/session_id=([^&]+)/);
    if (!m) {
      nav("/login");
      return;
    }
    const session_id = m[1];

    (async () => {
      try {
        const { data } = await api.post("/auth/session", { session_id });
        if (data.token) localStorage.setItem("traveloop_token", data.token);
        setUser(data.user);
        // Strip hash and go to dashboard
        window.history.replaceState({}, "", "/dashboard");
        nav("/dashboard", { state: { user: data.user }, replace: true });
      } catch (e) {
        nav("/login?error=oauth", { replace: true });
      }
    })();
  }, [nav, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand" data-testid="auth-callback">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full border-2 border-terra border-t-transparent animate-spin mx-auto" />
        <p className="mt-4 text-inkSoft text-sm">Signing you in…</p>
      </div>
    </div>
  );
}
