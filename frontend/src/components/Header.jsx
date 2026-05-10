import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthProvider";
import { Compass, LogOut, Plane, User } from "lucide-react";
import { Button } from "./ui/button";

export default function Header() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const onAuthPages = ["/login", "/register"].includes(loc.pathname);

  return (
    <header className="glass sticky top-0 z-50 shadow-sm" data-testid="site-header">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group" data-testid="logo-link">
          <span className="w-9 h-9 rounded-2xl bg-terra grid place-items-center text-white shadow-md group-hover:rotate-12 transition-transform duration-500">
            <Plane className="w-4 h-4" strokeWidth={2.2} />
          </span>
          <span className="font-heading font-semibold text-lg tracking-tight">Traveloop</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm text-inkSoft">
          <Link to="/explore" className="hover:text-terra transition-colors" data-testid="nav-explore">Explore</Link>
          {user && <Link to="/dashboard" className="hover:text-terra transition-colors" data-testid="nav-dashboard">My Trips</Link>}
          <a href="/#how" className="hover:text-terra transition-colors" data-testid="nav-how">How it works</a>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-sandDeep" data-testid="user-chip">
                {user.picture ? (
                  <img src={user.picture} alt="" className="w-6 h-6 rounded-full" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-terra text-white grid place-items-center text-xs font-medium">
                    {(user.name || "U").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="text-sm">{user.name?.split(" ")[0]}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => { await logout(); nav("/"); }}
                data-testid="logout-btn"
              >
                <LogOut className="w-4 h-4 mr-1.5" /> Logout
              </Button>
            </>
          ) : !onAuthPages ? (
            <>
              <Link to="/login" className="text-sm text-inkSoft hover:text-ink hidden sm:inline" data-testid="nav-login">Sign in</Link>
              <Link to="/register" className="pill-btn-primary text-sm py-2 px-5" data-testid="nav-signup">
                <Compass className="w-4 h-4" /> Start planning
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
