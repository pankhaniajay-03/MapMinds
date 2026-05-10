import React, { useMemo, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const CATS = [
  { id: "transport", label: "Transport", color: "#219EBC" },
  { id: "lodging", label: "Lodging", color: "#E07A5F" },
  { id: "food", label: "Food", color: "#F4A261" },
  { id: "activities", label: "Activities", color: "#8CB369" },
  { id: "shopping", label: "Shopping", color: "#8ECAE6" },
  { id: "misc", label: "Misc", color: "#5C677D" },
];

export default function BudgetTracker({ items = [], onChange }) {
  const [cat, setCat] = useState("food");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");

  const totals = useMemo(() => {
    const m = {};
    items.forEach((i) => { m[i.category] = (m[i.category] || 0) + Number(i.amount || 0); });
    return CATS.map((c) => ({ name: c.label, value: m[c.id] || 0, color: c.color })).filter((d) => d.value > 0);
  }, [items]);

  const total = items.reduce((s, i) => s + Number(i.amount || 0), 0);

  const add = () => {
    if (!label || !amount) return;
    onChange([...items, { id: `bi_${Math.random().toString(36).slice(2, 10)}`, category: cat, label, amount: Number(amount) }]);
    setLabel(""); setAmount("");
  };
  const remove = (id) => onChange(items.filter((i) => i.id !== id));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6" data-testid="budget-tracker">
      <div className="clay-card p-6 lg:col-span-2">
        <div className="overline mb-2">Total budget</div>
        <div className="font-heading text-4xl font-light tracking-tight">${total.toLocaleString()}</div>
        <div className="h-56 mt-2">
          {totals.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={totals} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {totals.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full grid place-items-center text-inkSoft text-sm">No budget items yet</div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {totals.map((t) => (
            <div key={t.name} className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />
              <span className="text-inkSoft">{t.name}</span>
              <span className="ml-auto font-medium">${t.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="clay-card p-6 lg:col-span-3">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-lg font-medium">Line items</h3>
          <span className="text-xs text-inkSoft">{items.length} entries</span>
        </div>

        <div className="grid grid-cols-12 gap-2 mb-4">
          <div className="col-span-3">
            <Select value={cat} onValueChange={setCat}>
              <SelectTrigger data-testid="budget-category-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATS.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Input className="col-span-5" placeholder="Description (e.g. Hotel 3 nights)" value={label} onChange={(e) => setLabel(e.target.value)} data-testid="budget-label-input" />
          <Input className="col-span-2" type="number" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="budget-amount-input" />
          <Button className="col-span-2 bg-terra hover:bg-terraDark text-white" onClick={add} data-testid="budget-add-btn">
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>

        <div className="divide-y divide-edge max-h-72 overflow-auto">
          {items.length === 0 && <div className="text-sm text-inkSoft italic py-6 text-center">Start tracking expenses for this trip.</div>}
          {items.map((i) => {
            const c = CATS.find((x) => x.id === i.category) || CATS[5];
            return (
              <div key={i.id} className="flex items-center gap-3 py-2.5" data-testid={`budget-item-${i.id}`}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                <span className="text-xs uppercase tracking-wider text-inkSoft w-20">{c.label}</span>
                <span className="flex-1 text-sm">{i.label}</span>
                <span className="font-medium">${Number(i.amount).toLocaleString()}</span>
                <button onClick={() => remove(i.id)} className="text-inkSoft hover:text-destructive p-1" data-testid={`budget-remove-${i.id}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
