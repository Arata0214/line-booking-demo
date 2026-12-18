"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, CalendarX2, Download, Zap } from "lucide-react";
import type { AppState, BookingStatus } from "@/lib/types";
import { formatDateTime, formatShortDate, todayYmd, yen } from "@/lib/date";
import { bookingKindLabel, STATUS_LABEL } from "@/lib/messages";
import { downloadCsv } from "@/lib/csv";
import { Button, EmptyState, StatusBadge, cn, useToast } from "@/components/ui";
import { Card, Pager, SearchInput, Select, StatusActions } from "./shared";

const PER = 12;
type Period = "all" | "upcoming" | "month" | "past";

export default function BookingsPanel({ state }: { state: AppState }) {
  const toast = useToast();
  const today = todayYmd();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [venue, setVenue] = useState("all");
  const [period, setPeriod] = useState<Period>("all");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);

  const memberMap = useMemo(() => new Map(state.members.map((m) => [m.id, m])), [state.members]);
  const venueMap = useMemo(() => new Map(state.venues.map((v) => [v.id, v])), [state.venues]);

  const base = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return state.bookings.filter((b) => {
      if (venue !== "all" && b.venueId !== venue) return false;
      if (period === "upcoming" && b.date < today) return false;
      if (period === "past" && b.date >= today) return false;
      if (period === "month" && !b.date.startsWith(today.slice(0, 7))) return false;
      if (!kw) return true;
      const m = memberMap.get(b.memberId);
      const v = venueMap.get(b.venueId);
      return [b.bookingNo, m?.name, m?.kana, m?.memberNo, v?.name, b.optionLabel, b.shopName, b.contactPhone]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(kw));
    });
  }, [state.bookings, q, venue, period, today, memberMap, venueMap]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: base.length };
    base.forEach((b) => (c[b.status] = (c[b.status] ?? 0) + 1));
    return c;
  }, [base]);

  const rows = useMemo(
    () =>
      base
        .filter((b) => status === "all" || b.status === status)
        .sort((a, b) => {
          const r = a.date + a.start < b.date + b.start ? -1 : 1;
          return asc ? r : -r;
        }),
    [base, status, asc],
  );
  const pageRows = rows.slice((page - 1) * PER, page * PER);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  const exportCsv = () => {
    downloadCsv(
      `予約一覧_${today}.csv`,
      ["受付番号", "種別", "会場", "利用日", "開始", "終了", "内容", "会員ID", "会員名", "申込者名", "電話番号", "人数", "屋号", "出店カテゴリ", "電源", "金額", "ステータス", "備考", "申込日時", "更新日時"],
      rows.map((b) => {
        const m = memberMap.get(b.memberId);
        const v = venueMap.get(b.venueId)!;
        return [
          b.bookingNo,
          bookingKindLabel(v),
          v.name,
          b.date,
          b.start,
          b.end,
          b.optionLabel,
          m?.memberNo,
          m?.name,
          b.contactName,
          b.contactPhone,
          b.people,
          b.shopName ?? "",
          b.category ?? "",
          b.needPower === undefined ? "" : b.needPower ? "あり" : "なし",
          b.fee,
          STATUS_LABEL[b.status],
          b.note,
          formatDateTime(b.createdAt),
          formatDateTime(b.updatedAt),
        ];
      }),
    );
    toast({ kind: "success", title: `予約一覧 ${rows.length}件をCSV出力しました`, desc: "UTF-8（BOM付き）・Excelでそのまま開けます" });
  };

  const tabs: (BookingStatus | "all")[] = ["all", "received", "paid", "confirmed", "completed", "cancelled"];

  return (
    <Card>
      <div className="space-y-3 border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={q} onChange={resetPage(setQ)} placeholder="受付番号・会員名・屋号・電話で検索" />
          <Select label="会場" value={venue} onChange={resetPage(setVenue)}>
            <option value="all">すべての会場</option>
            {state.venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.shortName}
              </option>
            ))}
          </Select>
          <Select label="期間" value={period} onChange={resetPage((v: string) => setPeriod(v as Period))}>
            <option value="all">全期間</option>
            <option value="upcoming">今日以降</option>
            <option value="month">今月</option>
            <option value="past">過去</option>
          </Select>
          <div className="ml-auto">
            <Button onClick={exportCsv} disabled={rows.length === 0}>
              <Download className="size-4" />
              CSV出力（{rows.length}件）
            </Button>
          </div>
        </div>
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => resetPage(setStatus)(t)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition",
                status === t ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
              )}
            >
              {t === "all" ? "すべて" : STATUS_LABEL[t]}
              <span className={cn("tabular rounded-full px-1.5 text-[10px]", status === t ? "bg-white/20" : "bg-slate-100 text-slate-500")}>{counts[t] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<CalendarX2 className="size-6" />} title="条件に一致する予約はありません" desc="検索キーワードや絞り込み条件を変更してください" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-500">
              <tr>
                <th className="px-5 py-2.5">受付番号</th>
                <th className="px-3 py-2.5">
                  <button onClick={() => setAsc((a) => !a)} className="flex items-center gap-1 hover:text-slate-800">
                    利用日時 <ArrowDownUp className="size-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5">会場・内容</th>
                <th className="px-3 py-2.5">会員</th>
                <th className="px-3 py-2.5 text-right">金額</th>
                <th className="px-3 py-2.5">ステータス</th>
                <th className="px-5 py-2.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((b) => {
                const m = memberMap.get(b.memberId);
                const v = venueMap.get(b.venueId)!;
                return (
                  <tr key={b.id} className="hover:bg-slate-50/60">
                    <td className="tabular px-5 py-3 font-mono text-xs text-slate-600">{b.bookingNo}</td>
                    <td className="tabular px-3 py-3 whitespace-nowrap">
                      <p className={cn("text-[13px] font-semibold", b.date === today ? "text-line" : "text-slate-900")}>
                        {formatShortDate(b.date)}
                        {b.date === today && <span className="ml-1 text-[10px]">今日</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.start}〜{b.end}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: v.color }} />
                        {v.shortName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {bookingKindLabel(v)}・{b.optionLabel}
                        {b.shopName && `・${b.shopName}`}
                        {b.needPower && <Zap className="ml-0.5 inline size-3 text-amber-500" aria-label="電源あり" />}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-[13px] font-semibold text-slate-900">{m?.name}</p>
                      <p className="tabular font-mono text-[11px] text-slate-400">{m?.memberNo}</p>
                    </td>
                    <td className="tabular px-3 py-3 text-right text-[13px] text-slate-700">{b.fee > 0 ? yen(b.fee) : "—"}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusActions id={b.id} bookingNo={b.bookingNo} status={b.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={rows.length} per={PER} onPage={setPage} />
    </Card>
  );
}
