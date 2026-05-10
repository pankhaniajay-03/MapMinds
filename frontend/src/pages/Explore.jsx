import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import { api } from "../lib/api";
import { motion } from "framer-motion";
import { Search, MapPin, Sparkles } from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { useAuth } from "../components/AuthProvider";

const TAGS = ["all", "food", "culture", "nature", "beach", "adventure", "romance"];

export default function Explore() {
  const [destinations, setDestinations] = useState([]);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("all");
  const [params] = useSearchParams();
  const focus = params.get("focus");
  const { user } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    api.get("/destinations").then((r) => setDestinations(r.data));
  }, []);

  useEffect(() => {
    if (focus) {
      const el = document.getElementById(`dest-${focus}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focus, destinations]);

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      const matchesQ = !q || d.name.toLowerCase().includes(q.toLowerCase()) || d.country.toLowerCase().includes(q.toLowerCase());
      const matchesT = tag === "all" || (d.tags || []).includes(tag);
      return matchesQ && matchesT;
    });
  }, [destinations, q, tag]);

  const startTrip = (d) => {
    if (!user) return nav("/register");
    nav("/dashboard");
  };

  return (
    <div className="min-h-screen bg-sand">
      <Header />
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <div className="overline mb-3">Find your spark</div>
        <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight max-w-2xl">Explore <span className="italic text-terra">handpicked</span> destinations.</h1>

        <div className="mt-8 flex flex-col md:flex-row gap-4 md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-inkSoft" />
            <Input className="pl-9" placeholder="Search city or country" value={q} onChange={(e) => setQ(e.target.value)} data-testid="explore-search" />
          </div>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((t) => (
              <button
                key={t}
                onClick={() => setTag(t)}
                className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider border transition ${tag === t ? "bg-ink text-white border-ink" : "bg-white border-edge text-inkSoft hover:border-ink"}`}
                data-testid={`tag-${t}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="explore-grid">
          {filtered.map((d, i) => (
            <motion.div
              key={d.id}
              id={`dest-${d.id}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              whileHover={{ y: -6 }}
              className="clay-card overflow-hidden group"
              data-testid={`explore-card-${d.id}`}
            >
              <div className="relative h-56 overflow-hidden">
                <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 text-white">
                  <div className="text-[10px] uppercase tracking-widest opacity-80">{d.country}</div>
                  <div className="font-heading text-xl font-medium">{d.name}</div>
                </div>
              </div>
              <div className="p-5">
                <p className="text-sm text-inkSoft italic">"{d.tagline}"</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(d.tags || []).map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-sandDeep text-inkSoft">{t}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-inkSoft inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{d.best_season}</span>
                  <Button size="sm" className="bg-terra hover:bg-terraDark text-white rounded-full" onClick={() => startTrip(d)} data-testid={`explore-plan-${d.id}`}>
                    <Sparkles className="w-3.5 h-3.5 mr-1" /> Plan trip
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="clay-card p-10 text-center text-inkSoft">No destinations match your filters.</div>
        )}
      </main>
    </div>
  );
}
