"use client";

import { useState } from "react";
import { CalendarRange, History, LayoutDashboard, MessageSquareText, Users } from "lucide-react";
import type { AppState } from "@/lib/types";
import { formatJpDate, todayYmd } from "@/lib/date";
import { cn } from "@/components/ui";
import Dashboard from "./Dashboard";
import BookingsPanel from "./BookingsPanel";
import MembersPanel from "./MembersPanel";
import AuditPanel from "./AuditPanel";
import MessagesPanel from "./MessagesPanel";

export type AdminPage = "dashboard" | "bookings" | "members" | "audit" | "messages";

const NAV: { id: AdminPage; label: string; icon: typeof Users; desc: string }[] = [
  { id: "dashboard", label: "ダッシュボード", icon: LayoutDashboard, desc: "主要指標と対応が必要な申込を確認できます" },
  { id: "bookings", label: "予約・出店申込", icon: CalendarRange, desc: "ステータスをワンクリックで進行。利用完了でスタンプ・有効期限・LINE通知が連動します" },
  { id: "members", label: "会員管理", icon: Users, desc: "会員の検索、スタンプ数・有効期限の手動補正（操作履歴に記録）" },
  { id: "messages", label: "LINE通知ログ", icon: MessageSquareText, desc: "会員へ送信したLINE通知（デモ）の送信履歴" },
  { id: "audit", label: "操作履歴", icon: History, desc: "誰が・いつ・何を変更したかを記録する監査ログ" },
];

export default function AdminConsole({ state, onOpenInApp }: { state: AppState; onOpenInApp: (memberId: string) => void }) {
  const [page, setPage] = useState<AdminPage>("dashboard");
  const current = NAV.find((n) => n.id === page)!;
  const pending = state.bookings.filter((b) => b.status === "received").length;

  return (
    <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-5 sm:px-6 lg:py-6">
      <aside className="sticky top-[76px] hidden h-fit w-56 shrink-0 lg:block">
        <div className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
          <p className="text-[11px] font-bold text-slate-400">運営アカウント</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900">こもれび商店会 事務局</p>
          <p className="text-xs text-slate-500">管理者（デモ）</p>
        </div>
        <nav className="space-y-1">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setPage(n.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                  page === n.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-white hover:text-slate-900",
                )}
              >
                <Icon className="size-4" />
                <span className="flex-1 text-left">{n.label}</span>
                {n.id === "bookings" && pending > 0 && (
                  <span className={cn("tabular rounded-full px-1.5 text-[10px] font-bold", page === n.id ? "bg-white/20" : "bg-amber-100 text-amber-800")}>{pending}</span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 flex-1">
        <nav className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 lg:hidden">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setPage(n.id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold",
                  page === n.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600",
                )}
              >
                <Icon className="size-3.5" />
                {n.label}
              </button>
            );
          })}
        </nav>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{current.label}</h1>
            <p className="mt-0.5 text-xs text-slate-500">{current.desc}</p>
          </div>
          <p className="tabular text-xs text-slate-400">{formatJpDate(todayYmd())} 時点</p>
        </div>
        {page === "dashboard" && <Dashboard state={state} go={setPage} />}
        {page === "bookings" && <BookingsPanel state={state} />}
        {page === "members" && <MembersPanel state={state} onOpenInApp={onOpenInApp} />}
        {page === "messages" && <MessagesPanel state={state} />}
        {page === "audit" && <AuditPanel state={state} />}
      </main>
    </div>
  );
}
