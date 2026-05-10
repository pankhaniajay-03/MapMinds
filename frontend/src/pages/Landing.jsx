import React, { useEffect, useState, lazy, Suspense } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles, Compass, Map as MapIcon, Wallet, Brain, Globe2 } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import Header from "../components/Header";
import { api } from "../lib/api";

const GlobeHero = lazy(() => import("../components/GlobeHero"));

const FEATURES = [
  { icon: Brain, title: "AI-crafted itineraries", body: "Tell Traveloop your vibe — Claude designs every day, hour by hour." },
  { icon: Wallet, title: "Real-time budgeting", body: "Track every dollar across transport, lodging, food and experiences." },
  { icon: MapIcon, title: "Day-by-day boards", body: "Drag, edit, and reorder activities with a delightful kanban-style flow." },
  { icon: Globe2, title: "Global exploration", body: "Spin the globe, click a city, and start dreaming in seconds." },
];

const STEPS = [
  { n: "01", title: "Pick a place", body: "Spin the globe or browse curated destinations to find your next escape." },
  { n: "02", title: "Set the vibe", body: "Choose dates, interests, and travel pace — relaxed, balanced, or packed." },
  { n: "03", title: "Generate the magic", body: "AI builds a full itinerary plus a starting budget — tweak it freely." },
];

export default function Landing() {
  const nav = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const { scrollYProgress } = useScroll();
  const yA = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const yB = useTransform(scrollYProgress, [0, 1], [0, -120]);

  useEffect(() => {
    api.get("/destinations").then((r) => setDestinations(r.data)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-sand relative overflow-x-hidden">
      <Header />

      {/* HERO */}
      <section className="relative pt-10 md:pt-16 pb-24 px-6 md:px-10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="lg:col-span-5"
          >
            <div className="overline mb-5" data-testid="hero-overline">Plan · Visualize · Wander</div>
            <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl tracking-tight font-light leading-[1.02] text-ink">
              Travel planning,<br />
              <span className="italic font-normal text-terra">finally beautiful.</span>
            </h1>
            <p className="mt-6 text-base md:text-lg text-inkSoft leading-relaxed max-w-md">
              Traveloop turns scattered tabs and spreadsheets into one cinematic, AI-powered space to dream, design, and budget your next adventure.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <button onClick={() => nav("/register")} className="pill-btn-primary" data-testid="hero-cta-primary">
                <Sparkles className="w-4 h-4" /> Start free
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/explore" className="pill-btn-ghost border border-edge" data-testid="hero-cta-explore">
                <Compass className="w-4 h-4" /> Explore destinations
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-6 text-sm text-inkSoft">
              <div><span className="font-heading text-2xl font-medium text-ink">12+</span> Curated cities</div>
              <div className="w-px h-8 bg-edge" />
              <div><span className="font-heading text-2xl font-medium text-ink">AI</span> Itineraries</div>
              <div className="w-px h-8 bg-edge" />
              <div><span className="font-heading text-2xl font-medium text-ink">$0</span> To start</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1 }}
            className="lg:col-span-7 relative"
            data-testid="hero-globe-wrap"
          >
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-skySoft/30 via-transparent to-terra/10 blur-3xl" />
            <Suspense fallback={<div className="aspect-square max-w-[640px] mx-auto rounded-full bg-skySoft/30 animate-pulse" />}>
              <GlobeHero
                destinations={destinations}
                onSelect={(d) => nav(`/explore?focus=${d.id}`)}
              />
            </Suspense>
            <div className="text-center text-xs text-inkSoft mt-2">Click a glowing point to explore →</div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES — parallax */}
      <section className="relative py-24 px-6 md:px-10 bg-sandDeep" id="features">
        <motion.div style={{ y: yB }} className="absolute -top-12 right-10 w-72 h-72 rounded-full bg-terra/10 blur-3xl pointer-events-none" />
        <motion.div style={{ y: yA }} className="absolute bottom-0 left-10 w-80 h-80 rounded-full bg-sky/10 blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto relative">
          <div className="overline mb-3">Why Traveloop</div>
          <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight max-w-2xl">A studio for trip designers — even if you've never planned one.</h2>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -6 }}
                className="clay-card p-6"
                data-testid={`feature-card-${i}`}
              >
                <span className="w-11 h-11 rounded-2xl bg-terra/10 text-terra grid place-items-center mb-4">
                  <f.icon className="w-5 h-5" strokeWidth={1.6} />
                </span>
                <h3 className="font-heading text-lg font-medium mb-2">{f.title}</h3>
                <p className="text-sm text-inkSoft leading-relaxed">{f.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-24 px-6 md:px-10" id="how">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between flex-wrap gap-6 mb-12">
            <div>
              <div className="overline mb-3">Flow</div>
              <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight max-w-xl">From spark to itinerary in three taps.</h2>
            </div>
            <button onClick={() => nav("/register")} className="pill-btn-ghost border border-edge" data-testid="how-cta">
              Try it now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative p-8 rounded-[2rem] border border-edge bg-white overflow-hidden"
                data-testid={`step-${i}`}
              >
                <div className="absolute -top-6 -right-2 font-heading text-[8rem] text-sandDeep leading-none select-none">{s.n}</div>
                <div className="relative">
                  <h3 className="font-heading text-xl font-medium mb-2">{s.title}</h3>
                  <p className="text-sm text-inkSoft leading-relaxed">{s.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* DESTINATION STRIP */}
      <section className="pb-24 px-6 md:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <div className="overline mb-2">Inspiration</div>
              <h2 className="font-heading text-3xl md:text-4xl font-light tracking-tight">Trending destinations</h2>
            </div>
            <Link to="/explore" className="text-sm text-terra hover:underline" data-testid="destinations-see-all">See all →</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {destinations.slice(0, 8).map((d, i) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className="relative h-56 rounded-2xl overflow-hidden cursor-pointer group"
                onClick={() => nav(`/explore?focus=${d.id}`)}
                data-testid={`landing-dest-${d.id}`}
              >
                <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="text-[10px] uppercase tracking-widest opacity-80">{d.country}</div>
                  <div className="font-heading text-lg font-medium">{d.name}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 md:px-10 pb-24">
        <div className="max-w-7xl mx-auto rounded-[2.5rem] bg-ink text-white p-10 md:p-16 relative overflow-hidden grain">
          <div className="absolute -right-20 -top-20 w-96 h-96 rounded-full bg-terra/30 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 w-96 h-96 rounded-full bg-sky/30 blur-3xl" />
          <div className="relative max-w-2xl">
            <div className="overline text-skySoft mb-4">Your next adventure</div>
            <h2 className="font-heading text-4xl md:text-6xl font-light leading-[1.05] tracking-tight">
              Stop dreaming.<br/>Start <span className="italic text-terra">designing.</span>
            </h2>
            <p className="text-white/70 mt-5 max-w-md">Free to start. No credit card. Just open Traveloop and plan your first trip in under five minutes.</p>
            <button onClick={() => nav("/register")} className="mt-8 pill-btn bg-white text-ink hover:bg-sandDeep" data-testid="footer-cta">
              <Sparkles className="w-4 h-4 text-terra" /> Create my first trip
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <footer className="px-6 md:px-10 py-10 border-t border-edge text-sm text-inkSoft flex items-center justify-between flex-wrap gap-3">
        <div>© {new Date().getFullYear()} Traveloop · Wander beautifully.</div>
        <div className="flex gap-5">
          <a href="#features" className="hover:text-ink">Features</a>
          <a href="#how" className="hover:text-ink">How it works</a>
          <Link to="/explore" className="hover:text-ink">Explore</Link>
        </div>
      </footer>
    </div>
  );
}
