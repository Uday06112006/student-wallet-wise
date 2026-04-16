import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getTransactions, deleteTransaction } from "@/lib/supabase-helpers";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    getTransactions(user.id).then(setTransactions).catch(console.error);
  }, [user, refreshKey]);

  const handleDelete = async (id: string) => {
    try {
      await deleteTransaction(id);
      toast.success("Transaction deleted");
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const formatCurrency = (n: number) =>
    "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  // Group by date
  const grouped = transactions.reduce((acc: Record<string, any[]>, tx: any) => {
    const d = tx.transaction_date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(tx);
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Transactions</h1>
          <p className="text-muted-foreground text-sm">All your expenses in one place</p>
        </div>
        <AddTransactionDialog onAdded={() => setRefreshKey((k) => k + 1)} />
      </div>

      {Object.keys(grouped).length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-12 text-center text-muted-foreground">
            No transactions yet. Start tracking your spending!
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([date, txs]: [string, any[]]) => (
          <Card key={date} className="border-border/50 animate-fade-in">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {new Date(date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {txs.map((tx: any) => (
                <div key={tx.id} className="flex items-center justify-between py-3 border-b border-border/30 last:border-0 group">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{tx.note || tx.categories?.name}</p>
                    <p className="text-xs text-muted-foreground">{tx.categories?.name}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-destructive whitespace-nowrap">
                      -{formatCurrency(Number(tx.amount))}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(tx.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
