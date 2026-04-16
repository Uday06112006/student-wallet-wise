import { supabase } from "@/integrations/supabase/client";

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, updates: { monthly_revenue?: number; onboarding_complete?: boolean; full_name?: string }) {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name");
  if (error) throw error;
  return data;
}

export async function getTransactions(userId: string, month?: Date) {
  let query = supabase
    .from("transactions")
    .select("*, categories(name, icon)")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false });

  if (month) {
    const start = new Date(month.getFullYear(), month.getMonth(), 1).toISOString().split("T")[0];
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 0).toISOString().split("T")[0];
    query = query.gte("transaction_date", start).lte("transaction_date", end);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function addTransaction(userId: string, tx: { category_id: string; amount: number; note?: string; transaction_date?: string; is_fixed_expense?: boolean }) {
  const { data, error } = await supabase
    .from("transactions")
    .insert({ ...tx, user_id: userId })
    .select("*, categories(name, icon)")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTransaction(id: string) {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}

export async function getBudgets(userId: string, month: Date) {
  const monthStr = new Date(month.getFullYear(), month.getMonth(), 1).toISOString().split("T")[0];
  const { data, error } = await supabase
    .from("budgets")
    .select("*, categories(name, icon)")
    .eq("user_id", userId)
    .eq("month", monthStr);
  if (error) throw error;
  return data;
}

export async function upsertBudget(userId: string, categoryId: string, amount: number, month: Date) {
  const monthStr = new Date(month.getFullYear(), month.getMonth(), 1).toISOString().split("T")[0];
  const { data, error } = await supabase
    .from("budgets")
    .upsert({ user_id: userId, category_id: categoryId, amount, month: monthStr }, { onConflict: "user_id,category_id,month" })
    .select("*, categories(name, icon)")
    .single();
  if (error) throw error;
  return data;
}

export async function getFixedExpenses(userId: string) {
  const { data, error } = await supabase
    .from("fixed_expenses")
    .select("*, categories(name, icon)")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("due_day");
  if (error) throw error;
  return data;
}

export async function addFixedExpense(userId: string, expense: { category_id: string; name: string; amount: number; due_day: number }) {
  const { data, error } = await supabase
    .from("fixed_expenses")
    .insert({ ...expense, user_id: userId })
    .select("*, categories(name, icon)")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteFixedExpense(id: string) {
  const { error } = await supabase.from("fixed_expenses").update({ is_active: false }).eq("id", id);
  if (error) throw error;
}
