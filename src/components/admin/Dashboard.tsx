"use client";

import { AlertTriangle, ArrowRight, CalendarRange, Gift, Users, Wallet, Workflow } from "lucide-react";
import type { AppState } from "@/lib/types";
import { diffDays, formatDateTime, formatShortDate, todayYmd, yen } from "@/lib/date";
import { memberHealth } from "@/lib/member";
import { Card, StatusActions } from "./shared";
import { EmptyState, StatusBadge, cn } from "@/components/ui";
import type { AdminPage } from "./AdminConsole";

export default function Dashboard({ state, go }: { state: AppState; go: (p: AdminPage) => void }) {
  const today = todayYmd();
  const month = today.slice(0, 7);
  const members = state.members;
  const healthCount = { active: 0, warning: 0, expired: 0 };
  members.forEach((m) => healthCount[memberHealth(m, today)]++);
  const monthBookings = state.bookings.filter((b) => b.date.startsWith(month) && b.status !== "cancelled");
  const waiting = state.bookings.filter((b) => b.status === "received");
  const waitingAmount = waiting.reduce((s, b) => s + b.fee, 0);
  const usedRewards = state.rewards.filter((r) => r.usedAt);
  const venueOf = (id: string) => state.venues.find((v) => v.id === id)!;
  const memberOf = (id: string) => state.members.find((m) => m.id === id)!;

  const todo = state.bookings
    .filter((b) => (b.status === "received" || b.status === "paid" || b.status === "confirmed") && b.date >= today)
    .sort((a, b) => (a.date + a.start > b.date + b.start ? 1 : -1))
    .slice(0, 7);
  const expiring = members
    .filter((m) => memberHealth(m, today) === "warning")
    .sort((a, b) => (a.expiresAt > b.expiresAt ? 1 : -1))
    .slice(0, 6);

  const kpis = [
    { label: "総会員数", value: `${members.length}`, unit: "名", sub: `有効 ${healthCount.active}・期限間近 ${healthCount.warning}・失効 ${healthCount.expired}`, icon: Users },
    { label: "今月の予約数", value: `${monthBookings.length}`, unit: "件", sub: `${Number(month.slice(5))}月の利用日ベース（キャンセル除く）`, icon: CalendarRange },
    { label: "入金待ち", value: `${waiting.length}`, unit: "件", sub: `未入金額 ${yen(waitingAmount)}`, icon: Wallet, alert: waiting.length > 0 },
    { label: "特典利用数", value: `${usedRewards.length}`, unit: "件", sub: `発行済み ${state.rewards.length}件・利用率 ${state.rewards.length ? Math.round((usedRewards.length / state.rewards.length) * 100) : 0}%`, icon: Gift },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-500">{k.label}</p>
                <span className={cn("grid size-8 place-items-center rounded-lg", k.alert ? "bg-amber-50 text-amber-600" : "bg-slate-50 text-slate-500")}>
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="tabular mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {k.value}
                <span className="ml-1 text-sm font-semibold text-slate-400">{k.unit}</span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-line/25 bg-line-soft/70 px-4 py-3 text-xs leading-relaxed text-emerald-900">
        <Workflow className="mt-0.5 size-4 shrink-0 text-line" />
        <p>
          <b>連動デモ：</b>予約を「利用完了」にすると、該当会員に<b>スタンプ+1</b>・<b>有効期限を最終利用日から1年延長</b>・
          <b>LINE通知を送信</b>し、すべて操作履歴に記録します。スタンプ20個到達時は特典チケットを自動発行します。
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <Card
          className="xl:col-span-3"
          title="対応待ちの予約・申込（直近）"
          action={
            <button onClick={() => go("bookings")} className="flex items-center gap-1 text-xs font-bold text-line hover:underline">
              すべて見る <ArrowRight className="size-3.5" />
            </button>
          }
        >
          {todo.length === 0 ? (
            <EmptyState icon={<CalendarRange className="size-6" />} title="対応待ちの申込はありません" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {todo.map((b) => {
                const v = venueOf(b.venueId);
                const m = memberOf(b.memberId);
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                    <div className="tabular w-20 shrink-0 text-xs">
                      <p className="font-bold text-slate-900">{formatShortDate(b.date)}</p>
                      <p className="text-slate-500">{b.start}〜</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {m.name}
                        <span className="ml-2 text-xs font-normal text-slate-500">{v.shortName}・{b.optionLabel}</span>
                      </p>
                      <p className="tabular font-mono text-[11px] text-slate-400">{b.bookingNo}</p>
                    </div>
                    <StatusBadge status={b.status} />
                    <StatusActions id={b.id} bookingNo={b.bookingNo} status={b.status} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-5 xl:col-span-2">
          <Card
            title={
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="size-4 text-amber-500" />
                有効期限が近い会員
              </span>
            }
            action={
              <button onClick={() => go("members")} className="flex items-center gap-1 text-xs font-bold text-line hover:underline">
                会員一覧 <ArrowRight className="size-3.5" />
              </button>
            }
          >
            {expiring.length === 0 ? (
              <EmptyState icon={<Users className="size-6" />} title="期限間近の会員はいません" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {expiring.map((m) => (
                  <li key={m.id} className="flex items-center justify-between px-5 py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.name}</p>
                      <p className="tabular font-mono text-[11px] text-slate-400">{m.memberNo}</p>
                    </div>
                    <span className="tabular rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200 ring-inset">
                      あと{diffDays(today, m.expiresAt)}日
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="最近の操作履歴"
            action={
              <button onClick={() => go("audit")} className="flex items-center gap-1 text-xs font-bold text-line hover:underline">
                監査ログ <ArrowRight className="size-3.5" />
              </button>
            }
          >
            <ul className="divide-y divide-slate-100">
              {state.audits.slice(0, 5).map((a) => (
                <li key={a.id} className="px-5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{a.action}</span>
                    <span className="tabular shrink-0 text-slate-400">{formatDateTime(a.at)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-slate-500">
                    {a.target}：<span className="text-slate-400">{a.before}</span> → <b className="text-slate-700">{a.after}</b>
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
