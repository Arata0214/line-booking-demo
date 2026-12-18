"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarCheck, Gift, Leaf, MessageCircle, XCircle } from "lucide-react";
import type { AppState, LineMessage, Member } from "@/lib/types";
import { formatJpDate, formatShortDate, formatTime, parseYmd, toYmd, WEEKDAYS, yen } from "@/lib/date";
import { markMessagesRead } from "@/lib/store";
import { bookingKindLabel } from "@/lib/messages";
import { EmptyState, StatusBadge, cn } from "@/components/ui";

export default function HistoryTab({ state, member }: { state: AppState; member: Member }) {
  const [view, setView] = useState<"talk" | "history">("talk");
  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-4 pt-3 pb-2 backdrop-blur">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button onClick={() => setView("talk")} className={cn("rounded-lg py-2 transition", view === "talk" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
            LINE通知
          </button>
          <button onClick={() => setView("history")} className={cn("rounded-lg py-2 transition", view === "history" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
            利用履歴
          </button>
        </div>
      </div>
      {view === "talk" ? <Talk state={state} member={member} /> : <UsageHistory state={state} member={member} />}
    </div>
  );
}

function Talk({ state, member }: { state: AppState; member: Member }) {
  const msgs = state.messages.filter((m) => m.memberId === member.id).slice(-40);
  const hasUnread = msgs.some((m) => m.at > member.lastReadAt);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = endRef.current?.closest("[data-scroll-root]");
    if (root) root.scrollTop = root.scrollHeight;
  }, [msgs.length]);
  useEffect(() => {
    if (hasUnread) {
      const t = setTimeout(() => markMessagesRead(member.id), 600);
      return () => clearTimeout(t);
    }
  }, [hasUnread, member.id]);

  const groups: { day: string; items: LineMessage[] }[] = [];
  for (const m of msgs) {
    const day = toYmd(new Date(m.at));
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(m);
    else groups.push({ day, items: [m] });
  }

  return (
    <div className="flex-1 bg-talk px-3 pt-3 pb-6">
      <p className="mx-auto mb-3 w-fit rounded-full bg-black/15 px-3 py-1 text-[10px] text-white">
        こもれびメンバーズ 公式アカウントからの通知（直近40件）
      </p>
      {msgs.length === 0 && (
        <div className="rounded-2xl bg-white/90">
          <EmptyState icon={<MessageCircle className="size-6" />} title="まだ通知はありません" />
        </div>
      )}
      {groups.map((g) => {
        const d = parseYmd(g.day);
        return (
          <div key={g.day} className="space-y-3">
            <p className="tabular mx-auto my-3 w-fit rounded-full bg-black/20 px-3 py-0.5 text-[10px] font-semibold text-white">
              {d.getMonth() + 1}/{d.getDate()}({WEEKDAYS[d.getDay()]})
            </p>
            {g.items.map((m) => (
              <Bubble key={m.id} m={m} unread={m.at > member.lastReadAt} />
            ))}
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}

const KIND_ACCENT: Record<LineMessage["kind"], string> = {
  received: "bg-amber-400",
  paid: "bg-sky-500",
  confirmed: "bg-line",
  completed: "bg-slate-500",
  reward: "bg-gradient-to-r from-amber-400 to-rose-400",
  reward_used: "bg-slate-400",
  stamp: "bg-line",
  cancelled: "bg-rose-400",
  info: "bg-slate-400",
};

function Bubble({ m, unread }: { m: LineMessage; unread: boolean }) {
  return (
    <div className="slide-up flex items-start gap-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-line text-white shadow-sm">
        <Leaf className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="mb-0.5 text-[10px] text-white/90">こもれびメンバーズ</p>
        <div className="flex items-end gap-1.5">
          <div className="w-[228px] overflow-hidden rounded-2xl rounded-tl-sm bg-white shadow-sm">
            <div className={cn("h-1", KIND_ACCENT[m.kind])} />
            <div className="px-3 py-2.5">
              <p className="text-[13px] font-bold leading-snug text-slate-900">{m.title}</p>
              <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-slate-600">{m.body}</p>
            </div>
          </div>
          <span className="tabular shrink-0 pb-0.5 text-[9px] leading-tight text-white/90">
            {unread && <span className="block font-bold text-yellow-200">NEW</span>}
            {formatTime(m.at)}
          </span>
        </div>
      </div>
    </div>
  );
}

function UsageHistory({ state, member }: { state: AppState; member: Member }) {
  const venueOf = (id: string) => state.venues.find((v) => v.id === id)!;
  type Item = { key: string; date: string; sortKey: string; node: React.ReactNode };
  const items: Item[] = [];
  state.bookings
    .filter((b) => b.memberId === member.id && (b.status === "completed" || b.status === "cancelled"))
    .forEach((b) => {
      const v = venueOf(b.venueId);
      items.push({
        key: b.id,
        date: b.date,
        sortKey: b.date + b.start,
        node: (
          <div className="flex items-start gap-3">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", b.status === "completed" ? "bg-line-soft text-line" : "bg-rose-50 text-rose-500")}>
              {b.status === "completed" ? <CalendarCheck className="size-4" /> : <XCircle className="size-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-slate-900">{v.shortName}</p>
                <StatusBadge status={b.status} />
              </div>
              <p className="tabular mt-0.5 text-[11px] text-slate-500">
                {formatShortDate(b.date)} {b.start}〜{b.end}・{bookingKindLabel(v)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {b.optionLabel}
                {b.fee > 0 && `・${yen(b.fee)}`}
                {b.status === "completed" && <span className="ml-1 font-semibold text-line">スタンプ+1</span>}
              </p>
            </div>
          </div>
        ),
      });
    });
  state.rewards
    .filter((r) => r.memberId === member.id && r.usedAt)
    .forEach((r) => {
      const d = toYmd(new Date(r.usedAt!));
      items.push({
        key: r.id,
        date: d,
        sortKey: d + formatTime(r.usedAt!),
        node: (
          <div className="flex items-start gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-500">
              <Gift className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">特典チケット利用</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{r.title}</p>
            </div>
          </div>
        ),
      });
    });
  items.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));

  return (
    <div className="px-4 pt-4 pb-6">
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        <Stat label="累計利用" value={`${member.totalVisits}回`} />
        <Stat label="入会日" value={formatJpDate(member.joinedAt, false).replace(/年/, "/").replace(/月/, "/").replace(/日/, "")} />
        <Stat label="特典利用" value={`${state.rewards.filter((r) => r.memberId === member.id && r.usedAt).length}回`} />
      </div>
      {items.length === 0 ? (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100">
          <EmptyState icon={<CalendarCheck className="size-6" />} title="利用履歴はまだありません" />
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl bg-white px-3 shadow-sm ring-1 ring-slate-100">
          {items.map((it) => (
            <li key={it.key} className="py-3">
              {it.node}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white px-2 py-2.5 shadow-sm ring-1 ring-slate-100">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="tabular mt-0.5 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}
