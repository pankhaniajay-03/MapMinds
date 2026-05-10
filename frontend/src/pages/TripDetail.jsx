import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import DayCard from "../components/DayCard";
import BudgetTracker from "../components/BudgetTracker";
import { Button } from "../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "../components/ui/dialog";
import { Sparkles, ArrowLeft, Trash2, Calendar, MapPin, Wallet, Wand2 } from "lucide-react";
import { api } from "../lib/api";
import { toast } from "sonner";

export default function TripDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [trip, setTrip] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [style, setStyle] = useState("balanced");

  const load = async () => {
    try {
      const { data } = await api.get(`/trips/${id}`);
      setTrip(data);
    } catch {
      toast.error("Trip not found");
      nav("/dashboard");
    }
  };

  useEffect(() => { load(); }, [id]);

  const generate = async () => {
    setGenerating(true);
    setAiOpen(false);
    try {
      const { data } = await api.post(`/trips/${id}/generate`, { travel_style: style });
      setTrip(data);
      toast.success("Itinerary generated!");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const updateBudget = async (items) => {
    const total = items.reduce((s, i) => s + Number(i.amount || 0), 0);
    setTrip((t) => ({ ...t, budget_items: items, budget_total: total }));
    try {
      await api.put(`/trips/${id}`, { budget_items: items, budget_total: total });
    } catch { toast.error("Couldn't save budget"); }
  };

  const removeTrip = async () => {
    if (!confirm("Delete this trip? This cannot be undone.")) return;
    try {
      await api.delete(`/trips/${id}`);
      toast.success("Trip deleted");
      nav("/dashboard");
    } catch { toast.error("Delete failed"); }
  };

  if (!trip) {
    return (
      <div className="min-h-screen bg-sand">
        <Header />
        <div className="grid place-items-center h-96"><div className="w-10 h-10 rounded-full border-2 border-terra border-t-transparent animate-spin" /></div>
      </div>
    );
  }

  const cover = trip.cover_image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80";

  return (
    <div className="min-h-screen bg-sand">
      <Header />

      {/* Hero */}
      <div className="relative h-[42vh] min-h-[320px] overflow-hidden" data-testid="trip-hero">
        <img src={cover} alt={trip.destination} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-6 md:px-10 h-full flex flex-col justify-end pb-10 text-white">
          <button onClick={() => nav("/dashboard")} className="self-start text-xs uppercase tracking-widest opacity-80 hover:opacity-100 mb-4 inline-flex items-center gap-1.5" data-testid="back-to-dash">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="text-xs uppercase tracking-widest text-skySoft mb-2">{trip.destination}</div>
          <h1 className="font-heading text-4xl md:text-6xl font-light tracking-tight max-w-3xl">{trip.title}</h1>
          <div className="flex flex-wrap gap-5 mt-4 text-sm">
            <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4" />{trip.days_count} days</span>
            <span className="inline-flex items-center gap-1.5"><Wallet className="w-4 h-4" />${Math.round(trip.budget_total)}</span>
            {trip.interests?.length > 0 && (
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" />{trip.interests.join(" · ")}</span>
            )}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 md:px-10 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <Dialog open={aiOpen} onOpenChange={setAiOpen}>
            <DialogTrigger asChild>
              <Button className="bg-terra hover:bg-terraDark text-white rounded-full h-11 px-6" disabled={generating} data-testid="generate-btn">
                <Wand2 className="w-4 h-4 mr-2" />
                {generating ? "Crafting your itinerary…" : "Generate with AI"}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl font-light">Generate itinerary</DialogTitle>
                <DialogDescription>Claude will craft a {trip.days_count}-day plan tailored to your interests.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <label className="text-xs uppercase tracking-wider text-inkSoft">Travel pace</label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger data-testid="ai-style"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relaxed">Relaxed — 3 stops/day</SelectItem>
                    <SelectItem value="balanced">Balanced — 4–5 stops/day</SelectItem>
                    <SelectItem value="packed">Packed — 6 stops/day</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-inkSoft">This will replace existing days and budget items.</p>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setAiOpen(false)}>Cancel</Button>
                <Button onClick={generate} className="bg-terra hover:bg-terraDark text-white" data-testid="ai-confirm">
                  <Sparkles className="w-4 h-4 mr-2" /> Generate
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="ghost" className="text-destructive hover:bg-destructive/5" onClick={removeTrip} data-testid="delete-trip">
            <Trash2 className="w-4 h-4 mr-1.5" /> Delete trip
          </Button>
        </div>

        <Tabs defaultValue="itinerary" className="w-full">
          <TabsList className="bg-sandDeep">
            <TabsTrigger value="itinerary" data-testid="tab-itinerary">Itinerary</TabsTrigger>
            <TabsTrigger value="budget" data-testid="tab-budget">Budget</TabsTrigger>
          </TabsList>

          <TabsContent value="itinerary" className="mt-6">
            {generating && (
              <div className="clay-card p-6 mb-4 flex items-center gap-3" data-testid="generating-banner">
                <div className="w-5 h-5 border-2 border-terra border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Designing day-by-day plan with Claude…</span>
              </div>
            )}
            <div className="overflow-x-auto pb-4 -mx-2 px-2" data-testid="itinerary-board">
              <div className="flex gap-5 snap-x snap-mandatory">
                {(trip.days || []).map((d, i) => <DayCard key={d.id} day={d} index={i} />)}
              </div>
            </div>
            {(!trip.days || trip.days.length === 0) && (
              <div className="clay-card p-10 text-center text-inkSoft">No days yet. Generate or update via the trip settings.</div>
            )}
          </TabsContent>

          <TabsContent value="budget" className="mt-6">
            <BudgetTracker items={trip.budget_items || []} onChange={updateBudget} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
