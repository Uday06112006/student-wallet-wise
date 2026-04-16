import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getFixedExpenses, addFixedExpense, deleteFixedExpense, getCategories, addTransaction } from "@/lib/supabase-helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2, CreditCard, AlertCircle } from "lucide-react";

export default function Bills() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    getFixedExpenses(user.id).then(setExpenses).catch(console.error);
    getCategories().then(setCategories).catch(console.error);
  }, [user, refreshKey]);

  const billCategories = categories.filter((c) => ["Rent", "Recharge"].includes(c.name));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await addFixedExpense(user.id, {
        category_id: categoryId,
        name,
        amount: parseFloat(amount),
        due_day: parseInt(dueDay),
      });
      toast.success("Bill added!");
      setName(""); setAmount(""); setDueDay(""); setCategoryId("");
      setOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (expense: any) => {
    if (!user) return;
    try {
      await addTransaction(user.id, {
        category_id: expense.category_id,
        amount: Number(expense.amount),
        note: `${expense.name} (Fixed Bill)`,
        is_fixed_expense: true,
      });
      toast.success(`Paid ${expense.name}!`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFixedExpense(id);
      toast.success("Bill removed");
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const today = new Date().getDate();

  const formatCurrency = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Fixed Bills</h1>
          <p className="text-muted-foreground text-sm">Manage recurring monthly expenses</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4" />Add Bill</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">Add Fixed Bill</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hostel Rent" required />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId} required>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {billCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Amount (₹)</Label>
                  <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required min={1} />
                </div>
                <div className="space-y-2">
                  <Label>Due Day</Label>
                  <Input type="number" value={dueDay} onChange={(e) => setDueDay(e.target.value)} placeholder="1-31" required min={1} max={31} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Adding..." : "Add Bill"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {expenses.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-12 text-center text-muted-foreground">
            No fixed bills yet. Add your rent, recharges, etc.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {expenses.map((exp) => {
            const isDueSoon = exp.due_day >= today && exp.due_day <= today + 3;
            const isPastDue = exp.due_day < today;
            return (
              <Card key={exp.id} className="border-border/50 animate-fade-in">
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDueSoon ? "bg-warning/10" : "bg-muted"}`}>
                      {isDueSoon ? (
                        <AlertCircle className="w-5 h-5 text-warning" />
                      ) : (
                        <CreditCard className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{exp.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {exp.categories?.name} · Due on {exp.due_day}th
                        {isDueSoon && <span className="ml-1 text-warning font-medium">· Due soon!</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-foreground">{formatCurrency(Number(exp.amount))}</span>
                    <Button size="sm" variant="outline" onClick={() => handlePay(exp)}>Pay Now</Button>
                    <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive h-8 w-8" onClick={() => handleDelete(exp.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
