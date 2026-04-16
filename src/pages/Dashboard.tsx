import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getProfile, getTransactions, getBudgets, getCategories } from "@/lib/supabase-helpers";
import { StatCard } from "@/components/StatCard";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { Wallet, TrendingDown, PiggyBank, ArrowLeftRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const CHART_COLORS = [
  "hsl(25, 95%, 53%)",
  "hsl(280, 60%, 55%)",
  "hsl(195, 75%, 50%)",
  "hsl(340, 75%, 55%)",
  "hsl(220, 15%, 60%)",
  "hsl(220, 65%, 40%)",
  "hsl(160, 60%, 40%)",
];

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const now = new Date();

  useEffect(() => {
    if (!user) return;
    getProfile(user.id).then(setProfile).catch(console.error);
    getTransactions(user.id, now).then(setTransactions).catch(console.error);
    getCategories().then(setCategories).catch(console.error);
  }, [user, refreshKey]);

  const totalExpenses = transactions.reduce((s, t) => s + Number(t.amount), 0);
  const revenue = Number(profile?.monthly_revenue || 0);
  const balance = revenue - totalExpenses;
  const savings = Math.max(0, balance);

  // Category breakdown for pie chart
  const categoryTotals = transactions.reduce((acc: Record<string, number>, t: any) => {
    const name = t.categories?.name || "Other";
    acc[name] = (acc[name] || 0) + Number(t.amount);
    return acc;
  }, {});
  const pieData = Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));

  // Daily spending for bar chart
  const dailySpending = transactions.reduce((acc: Record<string, { total: number; isWeekend: boolean }>, t: any) => {
    const d = t.transaction_date;
    const dayOfWeek = new Date(d).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    if (!acc[d]) acc[d] = { total: 0, isWeekend };
    acc[d].total += Number(t.amount);
    return acc;
  }, {});
  const barData = Object.entries(dailySpending)
    .map(([date, val]) => {
      const v = val as { total: number; isWeekend: boolean };
      return {
        date: new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        amount: v.total,
        isWeekend: v.isWeekend,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const recentTx = transactions.slice(0, 5);

  const formatCurrency = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Hey, {profile?.full_name?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="text-muted-foreground">Here's your financial overview for {now.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        </div>
        <AddTransactionDialog onAdded={() => setRefreshKey((k) => k + 1)} />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Available Balance"
          value={formatCurrency(balance)}
          subtitle={`of ${formatCurrency(revenue)} income`}
          icon={<Wallet className="w-5 h-5 text-primary-foreground" />}
          variant="hero"
        />
        <StatCard
          title="Total Spent"
          value={formatCurrency(totalExpenses)}
          subtitle={`${transactions.length} transactions`}
          icon={<TrendingDown className="w-5 h-5 text-destructive" />}
          variant="danger"
        />
        <StatCard
          title="Savings"
          value={formatCurrency(savings)}
          subtitle={revenue > 0 ? `${Math.round((savings / revenue) * 100)}% saved` : "—"}
          icon={<PiggyBank className="w-5 h-5 text-success-foreground" />}
          variant="success"
        />
        <StatCard
          title="Transactions"
          value={String(transactions.length)}
          subtitle="this month"
          icon={<ArrowLeftRight className="w-5 h-5 text-muted-foreground" />}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="font-display text-lg">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="flex flex-col items-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} innerRadius={45} dataKey="value" stroke="none">
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 mt-2 justify-center">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                      {d.name}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-10">No expenses yet this month</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="font-display text-lg">Daily Spending</CardTitle>
          </CardHeader>
          <CardContent>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 90%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(220, 10%, 46%)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(220, 10%, 46%)" tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {barData.map((entry, i) => (
                      <Cell key={i} fill={entry.isWeekend ? "hsl(0, 65%, 55%)" : "hsl(220, 65%, 40%)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-10">No data yet</p>
            )}
            <div className="flex gap-4 justify-center mt-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "hsl(220, 65%, 40%)" }} />
                Weekday
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "hsl(0, 65%, 55%)" }} />
                Weekend
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-display text-lg">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTx.length > 0 ? (
            <div className="space-y-3">
              {recentTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div>
                    <p className="font-medium text-sm text-foreground">{tx.note || tx.categories?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {tx.categories?.name} · {new Date(tx.transaction_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-destructive">-{formatCurrency(Number(tx.amount))}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-6">No transactions yet. Add your first one!</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
