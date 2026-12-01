"use client";

import { Suspense, useEffect, useState, use } from "react";
import Link from "next/link";
import { supabase, ListItem, ShoppingListRecord } from "@/lib/supabase";
import {
  ArrowLeft,
  Check,
  Share2,
  CheckCircle2,
  ShoppingBag,
  Loader2,
} from "lucide-react";

function ActiveListContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [list, setList] = useState<ShoppingListRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchList = async () => {
      const { data, error } = await supabase
        .from("shopping_lists")
        .select("*")
        .eq("id", id)
        .single();

      if (!error && data) {
        setList(data as ShoppingListRecord);
      }
      setLoading(false);
    };

    fetchList();

    const channel = supabase
      .channel(`shopping-list-${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "shopping_lists",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          setList(payload.new as ShoppingListRecord);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const handleToggleBought = async (itemId: string) => {
    if (!list) return;

    const updatedItems = list.items.map((item) =>
      item.id === itemId ? { ...item, bought: !item.bought } : item,
    );

    setList({ ...list, items: updatedItems });

    await supabase
      .from("shopping_lists")
      .update({ items: updatedItems })
      .eq("id", id);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: list?.name || "Lista de Compras",
          text: `Acompanhe e marque os itens da ${list?.name} em tempo real:`,
          url,
        });
      } catch {
        // Utilizador cancelou a partilha
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!list) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 text-center">
        <p className="text-slate-600 mb-4">Lista não encontrada.</p>
        <Link
          href="/minhas-listas"
          className="text-emerald-600 font-semibold underline"
        >
          Voltar para Minhas Listas
        </Link>
      </div>
    );
  }

  const pendingItems = list.items.filter((i) => !i.bought);
  const boughtItems = list.items.filter((i) => i.bought);
  const totalCount = list.items.length;
  const progress =
    totalCount > 0 ? Math.round((boughtItems.length / totalCount) * 100) : 0;

  const pendingByCategory = pendingItems.reduce<Record<string, ListItem[]>>(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {},
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 bg-emerald-600 text-white shadow-md">
        <div className="max-w-lg mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/minhas-listas"
              className="p-1.5 -ml-1.5 rounded-lg hover:bg-emerald-700 transition"
              title="Minhas Listas"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="font-bold text-base sm:text-lg truncate">
              {list.name}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium shrink-0 transition"
          >
            <Share2 className="w-4 h-4" />
            {copied ? "Link Copiado!" : "Compartilhar"}
          </button>
        </div>

        <div className="bg-emerald-800/60 px-4 py-2">
          <div className="max-w-lg mx-auto">
            <div className="flex justify-between text-xs text-emerald-100 mb-1">
              <span>
                {boughtItems.length} de {totalCount} comprados
              </span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-emerald-950/50 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-300 h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-6">
        <section>
          <div className="flex items-center gap-2 mb-3">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-slate-800 text-base">
              Pendentes ({pendingItems.length})
            </h2>
          </div>

          {pendingItems.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="font-bold text-emerald-900">Compras concluídas!</p>
              <p className="text-sm text-emerald-700">
                Todos os itens desta lista já estão no carrinho.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(pendingByCategory).map(([category, items]) => (
                <div
                  key={category}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div className="bg-slate-100/80 px-4 py-2 border-b border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {category}
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleToggleBought(item.id)}
                        className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left active:bg-emerald-50 transition"
                      >
                        <div className="w-6 h-6 rounded-md border-2 border-slate-300 bg-white shrink-0" />
                        <span className="text-slate-800 font-medium text-sm sm:text-base">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {boughtItems.length > 0 && (
          <section className="pt-2">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-slate-400" />
              <h2 className="font-bold text-slate-500 text-base">
                Comprados ({boughtItems.length})
              </h2>
            </div>

            <div className="bg-white/70 rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {boughtItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleBought(item.id)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-100/60 transition"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 strokeWidth={3}" />
                    </div>
                    <div>
                      <p className="text-slate-400 line-through text-sm sm:text-base">
                        {item.name}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        {item.category}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function ActiveListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <ActiveListContent params={params} />
    </Suspense>
  );
}
