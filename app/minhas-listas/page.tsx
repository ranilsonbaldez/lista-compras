"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase, ShoppingListRecord } from "@/lib/supabase";
import {
  Plus,
  Trash2,
  Pencil,
  Calendar,
  ChevronRight,
  ShoppingCart,
  Loader2,
} from "lucide-react";

export default function MyListsPage() {
  const router = useRouter();
  const [lists, setLists] = useState<ShoppingListRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadInitialLists = async () => {
      const { data, error } = await supabase
        .from("shopping_lists")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;

      setTimeout(() => {
        if (!active) return;
        if (!error && data) {
          setLists(data as ShoppingListRecord[]);
        }
        setLoading(false);
      }, 0);
    };

    loadInitialLists();

    return () => {
      active = false;
    };
  }, []);

  const handleEditList = (e: React.MouseEvent, listId: string) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/lista/${listId}/editar`);
  };

  const handleDelete = async (
    e: React.MouseEvent,
    id: string,
    name: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Deseja realmente excluir "${name}"?`)) return;

    setLists((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("shopping_lists").delete().eq("id", id);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 bg-emerald-600 text-white px-4 py-4 shadow-md">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-6 h-6" />
            <h1 className="text-lg font-bold">Minhas Listas</h1>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1 bg-white text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-lg text-sm font-bold shadow-xs transition"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Nova Lista
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : lists.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
            <p className="text-slate-600">
              Você ainda não criou nenhuma lista de compras.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-5 py-3 rounded-xl hover:bg-emerald-700 transition"
            >
              <Plus className="w-5 h-5" />
              Criar Primeira Lista
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {lists.map((list) => {
              const total = list.items.length;
              const bought = list.items.filter((i) => i.bought).length;
              const isDone = total > 0 && bought === total;
              const formattedDate = new Date(
                list.created_at,
              ).toLocaleDateString("pt-BR");

              return (
                <Link
                  key={list.id}
                  href={`/lista/${list.id}`}
                  className="block bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-emerald-400 transition"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-slate-800 truncate">
                          {list.name}
                        </h2>
                        {isDone && (
                          <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0">
                            Concluída
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formattedDate}
                        </span>
                        <span>•</span>
                        <span className="font-medium text-slate-700">
                          {bought}/{total} itens comprados
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleEditList(e, list.id)}
                        className="p-2 text-slate-400 hover:text-emerald-600 rounded-lg transition"
                        title="Editar itens da lista"
                        aria-label={`Editar itens da lista ${list.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, list.id, list.name)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition"
                        title="Excluir lista"
                        aria-label={`Excluir lista ${list.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
