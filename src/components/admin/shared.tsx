"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { BookingStatus } from "@/lib/types";
import { nextStatus, STATUS_LABEL } from "@/lib/messages";
import { setBookingStatus } from "@/lib/store";
import { formatJpDate } from "@/lib/date";
import { STAMP_GOAL } from "@/lib/seed";
import { cn, useToast } from "@/components/ui";

export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none placeholder:text-slate-400 focus:border-line focus:ring-2 focus:ring-line/20"
      />
    </div>
  );
}

export function Select({ value, onChange, children, label }: { value: string; onChange: (v: string) => void; children: ReactNode; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-line focus:ring-2 focus:ring-line/20"
    >
      {children}
    </select>
  );
}

export function Pager({ page, total, per, onPage }: { page: number; total: number; per: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      <span className="tabular">
        {total}件中 {(page - 1) * per + 1}–{Math.min(page * per, total)}件
      </span>
      <div className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30" aria-label="前へ">
          <ChevronLeft className="size-4" />
        </button>
        <span className="tabular px-2 font-semibold text-slate-700">
          {page} / {pages}
        </span>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30" aria-label="次へ">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

const NEXT_LABEL: Partial<Record<BookingStatus, string>> = {
  received: "入金確認",
  paid: "確定する",
  confirmed: "利用完了",
};

/** ステータス変更（ワンクリック）＋連動結果のトースト */
export function useStatusChanger() {
  const toast = useToast();
  return (id: string, bookingNo: string, to: BookingStatus) => {
    const r = setBookingStatus(id, to);
    if (r.stamped && r.member) {
      toast({
        kind: "success",
        title: `${bookingNo} を「利用完了」にしました`,
        desc: `${r.member.name}さん：スタンプ+1（${r.member.stamps}/${STAMP_GOAL}）・有効期限を${formatJpDate(r.member.expiresAt, false)}まで延長・LINE通知を送信`,
      });
      if (r.rewardIssued)
        toast({ kind: "success", title: "🎉 スタンプ20個達成：特典チケットを自動発行", desc: `${r.member.name}さんのLINEに特典発行を通知しました` });
    } else {
      toast({ kind: "success", title: `${bookingNo} を「${STATUS_LABEL[to]}」に変更`, desc: "会員のLINEに通知を送信しました" });
    }
  };
}

export function StatusActions({ id, bookingNo, status }: { id: string; bookingNo: string; status: BookingStatus }) {
  const change = useStatusChanger();
  const next = nextStatus(status);
  return (
    <div className="flex items-center justify-end gap-1.5">
      {next && status !== "cancelled" ? (
        <button
          onClick={() => change(id, bookingNo, next)}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-bold whitespace-nowrap transition",
            next === "completed" ? "bg-line text-white hover:bg-line-dark" : "bg-slate-900 text-white hover:bg-slate-700",
          )}
        >
          {NEXT_LABEL[status]}
          <ChevronRight className="size-3.5" />
        </button>
      ) : (
        <span className="w-[76px]" />
      )}
      <select
        aria-label="ステータスを直接変更"
        value={status}
        onChange={(e) => change(id, bookingNo, e.target.value as BookingStatus)}
        className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-xs text-slate-600 outline-none focus:border-line"
      >
        {(Object.keys(STATUS_LABEL) as BookingStatus[]).map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function StampMeter({ n }: { n: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-line" style={{ width: `${(n / STAMP_GOAL) * 100}%` }} />
      </div>
      <span className="tabular text-xs font-semibold text-slate-700">
        {n}
        <span className="font-normal text-slate-400">/{STAMP_GOAL}</span>
      </span>
    </div>
  );
}
