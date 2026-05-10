import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import TripCard from "../components/TripCard";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "../components/ui/dialog";
import { Plus, Sparkles, MapPin, Calendar } from "lucide-react";
import { api } from "../lib/api";
import { toast } from "sonner";
import { useAuth } from "../components/AuthProvider";

const INTERESTS = ["food", "culture", "nature", "adventure", "wellness", "shopping", "nightlife", "history", "beach"];

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    title: "", destination: "", destination_id: "", days_count: 5, start_date: "", end_date: "",
    interests: [], budget_total: 0,
  });

  const load = async () => {
    try {
      const r = await api.get("/trips");
      setTrips(r.data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    load();
    api.get("/destinations").then((r) => setDestinations(r.data)).catch(() => {});
  }, []);

  const toggleInterest = (i) => {
    setForm((f) => ({ ...f, interests: f.interests.includes(i) ? f.interests.filter((x) => x !== i) : [...f.interests, i] }));
  };

  const create = async () => {
    if (!form.title || !form.destination) return toast.error("Title and destination required");
    setBusy(true);
    try {
      const dest = destinations.find((d) => d.id === form.destination_id);
      const payload = {
        title: form.title,
        destination: form.destination,
        days_count: Number(form.days_count) || 5,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        interests: form.interests,
        budget_total: Number(form.budget_total) || 0,
        cover_image: dest?.image || null,
      };
      const { data } = await api.post("/trips", payload);
      toast.success("Trip created!");
      setOpen(false);
      nav(`/trips/${data.trip_id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to create trip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand">
      <Header />
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-10">
          <div>
            <div className="overline mb-2">Your boards</div>
            <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight">
              Hi {user?.name?.split(" ")[0] || "traveler"} — <span className="italic text-terra">where to next?</span>
            </h1>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-terra hover:bg-terraDark text-white rounded-full h-11 px-6" data-testid="new-trip-btn">
                <Plus className="w-4 h-4 mr-1.5" /> New trip
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-heading text-2xl font-light">Create a new trip</DialogTitle>
                <DialogDescription>Sketch the basics — you can refine and AI-generate later.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-wider text-inkSoft">Trip title</label>
                  <Input data-testid="form-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Summer in Tokyo" />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-inkSoft">Destination</label>
                  <Select value={form.destination_id} onValueChange={(v) => {
                    const d = destinations.find((x) => x.id === v);
                    setForm({ ...form, destination_id: v, destination: d ? `${d.name}, ${d.country}` : "" });
                  }}>
                    <SelectTrigger data-testid="form-destination"><SelectValue placeholder="Choose a destination" /></SelectTrigger>
                    <SelectContent>
                      {destinations.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}, {d.country}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs uppercase tracking-wider text-inkSoft">Days</label>
                    <Input data-testid="form-days" type="number" min={1} max={30} value={form.days_count} onChange={(e) => setForm({ ...form, days_count: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-wider text-inkSoft">Start</label>
                    <Input data-testid="form-start" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-wider text-inkSoft">Budget ($)</label>
                    <Input data-testid="form-budget" type="number" value={form.budget_total} onChange={(e) => setForm({ ...form, budget_total: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-inkSoft mb-2 block">Interests</label>
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS.map((i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => toggleInterest(i)}
                        className={`px-3 py-1.5 rounded-full text-xs border transition ${form.interests.includes(i) ? "bg-terra text-white border-terra" : "bg-white border-edge text-inkSoft hover:border-terra"}`}
                        data-testid={`interest-${i}`}
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={busy} className="bg-terra hover:bg-terraDark text-white" data-testid="form-submit">
                  <Sparkles className="w-4 h-4 mr-1.5" /> {busy ? "Creating…" : "Create trip"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {trips.length === 0 ? (
          <div className="clay-card p-16 text-center" data-testid="empty-state">
            <div className="w-16 h-16 rounded-2xl bg-terra/10 grid place-items-center mx-auto mb-5">
              <MapPin className="w-7 h-7 text-terra" />
            </div>
            <h3 className="font-heading text-2xl font-light mb-2">No trips yet</h3>
            <p className="text-inkSoft text-sm mb-6 max-w-sm mx-auto">Click "New trip" to start your first adventure. Traveloop can auto-generate the entire itinerary in seconds.</p>
            <Button className="bg-terra hover:bg-terraDark text-white rounded-full" onClick={() => setOpen(true)} data-testid="empty-cta">
              <Plus className="w-4 h-4 mr-1.5" /> Plan first trip
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="trips-grid">
            {trips.map((t) => <TripCard key={t.trip_id} trip={t} />)}
          </div>
        )}
      </main>
    </div>
  );
}
