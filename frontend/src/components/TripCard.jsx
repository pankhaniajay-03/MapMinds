import React from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Wallet, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

export default function TripCard({ trip }) {
  const cover = trip.cover_image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80";
  const days = trip.days_count || trip.days?.length || 0;
  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      className="clay-card overflow-hidden group"
      data-testid={`trip-card-${trip.trip_id}`}
    >
      <Link to={`/trips/${trip.trip_id}`} className="block">
        <div className="relative h-44 overflow-hidden">
          <img src={cover} alt={trip.destination} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
          <div className="absolute top-3 right-3 glass px-3 py-1 rounded-full text-xs font-medium" data-testid="trip-card-days">
            {days} days
          </div>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="text-xs uppercase tracking-widest opacity-90">{trip.destination}</div>
            <div className="font-heading text-xl font-medium leading-tight">{trip.title}</div>
          </div>
        </div>
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-inkSoft">
            <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4" />{trip.start_date || "TBD"}</span>
            <span className="inline-flex items-center gap-1.5"><Wallet className="w-4 h-4" />${Math.round(trip.budget_total || 0)}</span>
          </div>
          <span className="w-9 h-9 rounded-full bg-sandDeep grid place-items-center group-hover:bg-terra group-hover:text-white transition-colors">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
