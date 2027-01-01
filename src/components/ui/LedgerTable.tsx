import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "../../lib/format";

export interface LedgerColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  className?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export function LedgerTable<T>({
  rows,
  columns,
  rowKey,
  searchPlaceholder = "Filter rows…",
  searchText,
  pageSize = 20,
  emptyTitle = "No records",
  emptyDescription = "No entries match the current filter.",
  selectedKey,
  onRowClick,
  toolbarExtra,
  defaultSortKey,
  defaultSortDir = "asc",
}: {
  rows: T[];
  columns: LedgerColumn<T>[];
  rowKey: (row: T) => string | number;
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  selectedKey?: string | number | null;
  onRowClick?: (row: T) => void;
  toolbarExtra?: React.ReactNode;
  defaultSortKey?: string;
  defaultSortDir?: "asc" | "desc";
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDir);
  const [page, setPage] = useState(0);
  const [dense, setDense] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchText) return rows;
    return rows.filter((r) => searchText(r).toLowerCase().includes(q));
  }, [rows, query, searchText]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const get = col.sortValue;
    return [...filtered].sort((a, b) => {
      const av = get(a);
      const bv = get(b);
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const slice = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (key: string) => {
    setPage(0);
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <div className="w-full min-w-0">
      {(searchText || toolbarExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-[var(--rule)] px-surface min-w-0">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            {searchText && (
              <div className="relative flex-1 min-w-[160px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg text-xs bg-[var(--sheet-alt)] border border-[var(--rule)] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--signal)] outline-none"
                />
              </div>
            )}
            {toolbarExtra}
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--ink-muted)] shrink-0">
            <span className="tabular-nums">{sorted.length} rows</span>
            <button
              type="button"
              onClick={() => setDense((d) => !d)}
              className="px-2.5 py-1 rounded-lg border border-[var(--rule)] hover:text-[var(--ink)] hover:border-[var(--rule-strong)] cursor-pointer transition-colors"
            >
              {dense ? "Standard" : "Compact"}
            </button>
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[var(--rule)] px-surface-alt">
              {columns.map((col) => {
                const sortable = Boolean(col.sortValue);
                const isActive = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-2.5 font-mono text-[11px] font-medium text-[var(--ink-muted)] whitespace-nowrap select-none",
                      col.align === "right" ? "text-right" : "text-left",
                      col.className
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer",
                          col.align === "right" && "flex-row-reverse",
                          isActive && "text-[var(--signal-ink)]"
                        )}
                      >
                        <span>{col.header}</span>
                        {isActive ? (
                          sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                        ) : null}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-10 text-left">
                  <div className="text-sm font-semibold text-[var(--ink)]">{emptyTitle}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">{emptyDescription}</div>
                </td>
              </tr>
            ) : (
              slice.map((row) => {
                const rk = rowKey(row);
                const selected = selectedKey !== undefined && selectedKey !== null && rk === selectedKey;
                return (
                  <tr
                    key={rk}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      "transition-colors",
                      onRowClick && "cursor-pointer",
                      selected
                        ? "bg-[var(--signal-wash)]"
                        : "hover:bg-[var(--sheet-hover)]"
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "px-4 align-middle",
                          dense ? "py-1.5" : "py-2.5",
                          col.align === "right" ? "text-right" : "text-left",
                          col.className
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 sm:px-6 h-10 border-t border-[var(--rule)] px-surface-alt font-mono text-[11px] text-[var(--ink-muted)]">
          <span className="tabular-nums">
            {safePage * pageSize + 1}–{Math.min(sorted.length, (safePage + 1) * pageSize)} of {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1 rounded disabled:opacity-30 hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[var(--ink)] tabular-nums">
              {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="p-1 rounded disabled:opacity-30 hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
