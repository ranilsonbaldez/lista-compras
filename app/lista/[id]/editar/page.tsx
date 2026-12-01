"use client";

import { Suspense, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SHOPPING_CATALOG } from "@/data/catalog";
import { supabase, ListItem, ShoppingListRecord } from "@/lib/supabase";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  Loader2,
  Save,
} from "lucide-react";

function EditListContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [listName, setListName] = useState("");
  const [originalItems, setOriginalItems] = useState<ListItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Record<string, string>>(
    {},
  ); // "categoria::item" -> categoria
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadList() {
      const { data, error } = await supabase
        .from("shopping_lists")
        .select("*")
        .eq("id", id)
        .single();

      if (!active) return;

      setTimeout(() => {
        if (!active) return;
        if (!error && data) {
          const record = data as ShoppingListRecord;
          setListName(record.name);
          setOriginalItems(record.items);

          // Pré-marca os itens que já estavam na lista
          const initialSelected: Record<string, string> = {};
          const initialExpanded: Record<string, boolean> = {};

          record.items.forEach((item) => {
            initialSelected[`${item.category}::${item.name}`] = item.category;
            initialExpanded[item.category] = true;
          });

          setSelectedItems(initialSelected);
          setExpandedCategories(initialExpanded);
        }
        setLoading(false);
      }, 0);
    }

    loadList();

    return () => {
      active = false;
    };
  }, [id]);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const toggleItem = (category: string, item: string) => {
    const key = `${category}::${item}`;
    setSelectedItems((prev) => {
      const updated = { ...prev };
      if (updated[key]) {
        delete updated[key];
      } else {
        updated[key] = category;
      }
      return updated;
    });
  };

  const getCategorySelectedCount = (category: string) => {
    return Object.keys(selectedItems).filter((key) =>
      key.startsWith(`${category}::`),
    ).length;
  };

  const selectedCount = Object.keys(selectedItems).length;

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listName.trim() || selectedCount === 0) return;

    setSaving(true);

    // Mapeia os itens existentes para preservar id e status "bought"
    const existingMap = new Map<string, ListItem>();
    originalItems.forEach((item) => {
      existingMap.set(`${item.category}::${item.name}`, item);
    });

    const nextItems: ListItem[] = Object.entries(selectedItems).map(
      ([key, category], index) => {
        const existing = existingMap.get(key);
        if (existing) {
          return existing;
        }
        const itemName = key.split("::")[1];
        return {
          id: `${Date.now()}-${index}`,
          name: itemName,
          category,
          bought: false,
        };
      },
    );

    const { error } = await supabase
      .from("shopping_lists")
      .update({
        name: listName.trim(),
        items: nextItems,
      })
      .eq("id", id);

    setSaving(false);

    if (error) {
      alert("Erro ao salvar alterações: " + error.message);
      return;
    }

    router.push(`/lista/${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSaveChanges}
      className="min-h-screen bg-slate-50 pb-28"
    >
      <header className="sticky top-0 z-20 bg-emerald-600 text-white px-4 py-4 shadow-md">
        <div className="max-w-lg mx-auto flex items-center gap-2">
          <Link
            href="/minhas-listas"
            className="p-1.5 -ml-1.5 rounded-lg hover:bg-emerald-700 transition"
            title="Voltar para Minhas Listas"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold">Editar Lista</h1>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {/* Campo para ajustar o nome da lista se quiser */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Nome da lista
          </label>
          <input
            type="text"
            required
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <p className="text-sm text-slate-600">
          Marque novos itens para incluir ou desmarque para remover da lista:
        </p>

        {/* Acordeão de Categorias */}
        <div className="space-y-2.5">
          {SHOPPING_CATALOG.map(({ category, items }) => {
            const isExpanded = !!expandedCategories[category];
            const countInCat = getCategorySelectedCount(category);

            return (
              <div
                key={category}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(category)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 text-sm sm:text-base">
                      {category}
                    </span>
                    {countInCat > 0 && (
                      <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-full">
                        {countInCat}
                      </span>
                    )}
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 divide-y divide-slate-100 bg-slate-50/50">
                    {items.map((item) => {
                      const isChecked = !!selectedItems[`${category}::${item}`];
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleItem(category, item)}
                          className={`w-full px-4 py-3 flex items-center justify-between text-left transition ${
                            isChecked
                              ? "bg-emerald-50/80"
                              : "hover:bg-slate-100/70"
                          }`}
                        >
                          <span
                            className={`text-sm ${
                              isChecked
                                ? "font-semibold text-emerald-900"
                                : "text-slate-700"
                            }`}
                          >
                            {item}
                          </span>
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center border transition ${
                              isChecked
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isChecked && (
                              <Check className="w-4 h-4" strokeWidth={3} />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra inferior fixa para salvar alterações */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 shadow-lg z-20">
        <div className="max-w-lg mx-auto">
          <button
            type="submit"
            disabled={saving || selectedCount === 0}
            className="w-full py-3.5 px-6 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed shadow-sm transition flex items-center justify-center gap-2 text-base"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                Salvar Lista ({selectedCount}{" "}
                {selectedCount === 1 ? "item" : "itens"})
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function EditListPage({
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
      <EditListContent params={params} />
    </Suspense>
  );
}
