import React from "react";
import { Clock, MapPin, DollarSign } from "lucide-react";
import { motion } from "framer-motion";

export default function DayCard({ day, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="min-w-[300px] max-w-[340px] clay-card p-5 snap-start"
      data-testid={`day-card-${day.day_number}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="overline">Day {day.day_number}</div>
        <span className="text-xs text-inkSoft">{day.activities?.length || 0} stops</span>
      </div>
      <h3 className="font-heading text-lg font-medium mb-4 leading-snug">{day.title || `Day ${day.day_number}`}</h3>
      <div className="space-y-3">
        {(day.activities || []).map((a) => (
          <div key={a.id} className="border-l-2 border-terra/60 pl-3 py-1" data-testid={`activity-${a.id}`}>
            <div className="flex items-center gap-2 text-xs text-inkSoft mb-0.5">
              {a.time && <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{a.time}</span>}
              {a.cost > 0 && <span className="inline-flex items-center gap-1"><DollarSign className="w-3 h-3" />{a.cost}</span>}
            </div>
            <div className="font-medium text-sm text-ink leading-snug">{a.title}</div>
            {a.description && <div className="text-xs text-inkSoft mt-1 leading-relaxed">{a.description}</div>}
            {a.location && (
              <div className="text-xs text-sky inline-flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3" />{a.location}
              </div>
            )}
          </div>
        ))}
        {(!day.activities || day.activities.length === 0) && (
          <div className="text-sm text-inkSoft italic">No activities yet — generate with AI or add manually.</div>
        )}
      </div>
    </motion.div>
  );
}
