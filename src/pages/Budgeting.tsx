import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getCategories, getBudgets, upsertBudget, getTransactions } from "@/lib/supabase-helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Save } from "lucide-react";

export default function Budgeting() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<Record<string, number>>({});
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const now = new Date();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const cats = await getCategories();
      // Only budgetable categories
      const budgetCats = cats.filter((c: any) => !["Rent", "Recharge"].includes(c.name));
      setCategories(budgetCats);

      const bds = await getBudgets(user.id, now);
      const budgetMap: Record<string, number> = {};
      bds.forEach((b: any) => { budgetMap[b.category_id] = Number(b.amount); });
      setBudgets(budgetMap);

      const txs = await getTransactions(user.id, now);
      const spentMap: Record<string, number> = {};
      txs.forEach((t: any) => { spentMap[t.category_id] = (spentMap[t.category_id] || 0) + Number(t.amount); });
      setSpent(spentMap);
    };
    load().catch(console.error);
  }, [user]);

  const handleSave = async (categoryId: string) => {
    if (!user) return;
    const val = parseFloat(editValues[categoryId] || "0");
    if (isNaN(val) || val < 0) return;
    setLoading((l) => ({ ...l, [categoryId]: true }));
    try {
      await upsertBudget(user.id, categoryId, val, now);
      setBudgets((b) => ({ ...b, [categoryId]: val }));
      setEditValues((e) => { const n = { ...e }; delete n[categoryId]; return n; });
      toast.success("Budget saved!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading((l) => ({ ...l, [categoryId]: false }));
    }
  };

  const formatCurrency = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Budget Planner</h1>
        <p className="text-muted-foreground text-sm">
          Set monthly limits for {now.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="grid gap-4">
        {categories.map((cat) => {
          const budget = budgets[cat.id] || 0;
          const catSpent = spent[cat.id] || 0;
          const remaining = budget - catSpent;
          const pct = budget > 0 ? Math.min(100, (catSpent / budget) * 100) : 0;
          const isEditing = editValues[cat.id] !== undefined;
          const isOver = remaining < 0;

          return (
            <Card key={cat.id} className="border-border/50 animate-fade-in">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display font-semibold text-foreground">{cat.name}</h3>
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Input
                          type="number"
                          value={editValues[cat.id]}
                          onChange={(e) => setEditValues((v) => ({ ...v, [cat.id]: e.target.value }))}
                          className="w-28 h-8 text-sm"
                          min={0}
                        />
                        <Button size="sm" variant="outline" onClick={() => handleSave(cat.id)} disabled={loading[cat.id]}>
                          <Save className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditValues((v) => ({ ...v, [cat.id]: String(budget) }))}
                      >
                        {budget > 0 ? formatCurrency(budget) : "Set Budget"}
                      </Button>
                    )}
                  </div>
                </div>
                {budget > 0 && (
                  <>
                    <Progress
                      value={pct}
                      className="h-2 mb-2"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Spent: {formatCurrency(catSpent)}</span>
                      <span className={isOver ? "text-destructive font-medium" : "text-success font-medium"}>
                        {isOver ? `Over by ${formatCurrency(Math.abs(remaining))}` : `${formatCurrency(remaining)} left`}
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
