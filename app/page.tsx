"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SHOPPING_CATALOG } from "@/data/catalog";
import { supabase, ListItem } from "@/lib/supabase";
import {
  ChevronDown,
  ChevronUp,
  Check,
  ShoppingCart,
  FolderOpen,
  Loader2,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});
  const [selectedItems, setSelectedItems] = useState<Record<string, string>>(
    {},
  ); // key: "categoria::item"
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [listName, setListName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  const selectedCount = Object.keys(selectedItems).length;

  const getCategorySelectedCount = (category: string) => {
    return Object.keys(selectedItems).filter((key) =>
      key.startsWith(`${category}::`),
    ).length;
  };

  const handleOpenFinishModal = () => {
    const currentMonth = new Date().toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
    setListName(
      `Lista ${currentMonth.charAt(0).toUpperCase() + currentMonth.slice(1)}`,
    );
    setIsModalOpen(true);
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listName.trim() || selectedCount === 0) return;

    setIsSaving(true);

    const formattedItems: ListItem[] = Object.entries(selectedItems).map(
      ([key, category], index) => {
        const itemName = key.split("::")[1];
        return {
          id: `${Date.now()}-${index}`,
          name: itemName,
          category,
          bought: false,
        };
      },
    );

    const { data, error } = await supabase
      .from("shopping_lists")
      .insert([{ name: listName.trim(), items: formattedItems }])
      .select("id")
      .single();

    setIsSaving(false);

    if (error) {
      alert("Erro ao salvar lista: " + error.message);
      return;
    }

    router.push(`/lista/${data.id}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Cabeçalho fixo */}
      <header className="sticky top-0 z-20 bg-emerald-600 text-white px-4 py-4 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-6 h-6" />
          <h1 className="text-lg font-bold tracking-tight">Nova Lista</h1>
        </div>
        <Link
          href="/minhas-listas"
          className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg text-sm font-medium transition"
        >
          <FolderOpen className="w-4 h-4" />
          Minhas Listas
        </Link>
      </header>

      {/* Instrução rápida */}
      <div className="max-w-lg mx-auto px-4 pt-4">
        <p className="text-sm text-slate-600 mb-3">
          Toque nas categorias abaixo para expandir e selecionar os itens que
          precisa comprar:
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
                              <Check className="w-4 h-4 strokeWidth={3}" />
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

      {/* Barra inferior fixa com botão Finalizar */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 shadow-lg z-20">
        <div className="max-w-lg mx-auto">
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={handleOpenFinishModal}
            className="w-full py-3.5 px-6 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed shadow-sm transition flex items-center justify-center gap-2 text-base"
          >
            Finalizar Seleção ({selectedCount}{" "}
            {selectedCount === 1 ? "item" : "itens"})
          </button>
        </div>
      </div>

      {/* Modal para nomear a lista */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleCreateList}
            className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <h2 className="text-lg font-bold text-slate-800">
              Nomear Lista de Compras
            </h2>
            <p className="text-sm text-slate-500">
              Dê um nome para identificar esta compra no seu histórico (ex:
              Compras Dezembro).
            </p>
            <input
              type="text"
              required
              autoFocus
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              placeholder="Ex: Lista mês de dezembro"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 rounded-xl font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 py-3 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Ir para Lista"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
