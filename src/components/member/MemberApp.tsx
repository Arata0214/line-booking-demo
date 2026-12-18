"use client";

import { useEffect, useRef, useState } from "react";
import {
  BatteryFull,
  CalendarPlus,
  ChevronDown,
  CreditCard,
  Lightbulb,
  MessageCircle,
  MoreHorizontal,
  Signal,
  UserRound,
  Wifi,
  X,
} from "lucide-react";
import type { AppState } from "@/lib/types";
import { epochMs, formatTime } from "@/lib/date";
import { setCurrentMember } from "@/lib/store";
import { memberHealth, HEALTH_LABEL } from "@/lib/member";
import { todayYmd } from "@/lib/date";
import { cn } from "@/components/ui";
import CardTab from "./CardTab";
import BookingTab from "./BookingTab";
import HistoryTab from "./HistoryTab";

type Tab = "card" | "booking" | "history";

export default function MemberApp({ state }: { state: AppState }) {
  const [tab, setTab] = useState<Tab>("card");
  const member = state.members.find((m) => m.id === state.currentMemberId) ?? state.members[0];
  const unread = state.messages.filter((m) => m.memberId === member.id && m.at > member.lastReadAt).length;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 通知タブは最新メッセージ位置へ子コンポーネント側でスクロールする
    if (tab !== "history") scrollRef.current?.scrollTo({ top: 0 });
  }, [tab, member.id]);

  const tabs: { id: Tab; label: string; icon: typeof CreditCard; badge?: number }[] = [
    { id: "card", label: "会員証", icon: CreditCard },
    { id: "booking", label: "予約・申込", icon: CalendarPlus },
    { id: "history", label: "履歴・通知", icon: MessageCircle, badge: unread },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center lg:px-6 lg:py-8">
      <SidePanel state={state} />

      {/* スマホフレーム（sm以上）／モバイルは全幅 */}
      <div className="w-full sm:w-auto sm:py-6 lg:py-0">
        <div className="relative mx-auto sm:w-[390px] sm:rounded-[52px] sm:bg-slate-900 sm:p-[11px] sm:shadow-2xl sm:shadow-slate-900/30 sm:ring-1 sm:ring-slate-700">
          <div className="relative flex h-[calc(100dvh-56px)] flex-col overflow-hidden bg-slate-50 sm:h-[790px] sm:rounded-[42px]">
            {/* ステータスバー */}
            <div className="relative hidden h-11 shrink-0 items-center justify-between bg-white px-7 text-[13px] font-semibold text-slate-900 sm:flex">
              <Clock />
              <span className="absolute top-2 left-1/2 h-[26px] w-[104px] -translate-x-1/2 rounded-full bg-slate-900" />
              <span className="flex items-center gap-1">
                <Signal className="size-3.5" />
                <Wifi className="size-3.5" />
                <BatteryFull className="size-4" />
              </span>
            </div>
            {/* LIFFヘッダー */}
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-slate-100 bg-white px-3">
              <X className="size-5 text-slate-700" />
              <div className="min-w-0 flex-1 text-center">
                <p className="truncate text-[13px] font-bold text-slate-900">こもれびメンバーズ</p>
                <p className="text-[10px] leading-none text-slate-400">liff.line.me</p>
              </div>
              <MoreHorizontal className="size-5 text-slate-700" />
            </header>

            <div ref={scrollRef} data-scroll-root className="no-scrollbar relative flex-1 overflow-y-auto">
              {tab === "card" && <CardTab state={state} member={member} />}
              {tab === "booking" && <BookingTab key={member.id} state={state} member={member} />}
              {tab === "history" && <HistoryTab key={member.id} state={state} member={member} />}
            </div>

            {/* タブバー */}
            <nav className="grid shrink-0 grid-cols-3 border-t border-slate-200 bg-white pb-[max(env(safe-area-inset-bottom),6px)] sm:pb-4">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={cn("relative flex flex-col items-center gap-0.5 pt-2 pb-1 text-[10px] font-bold transition", active ? "text-line" : "text-slate-400")}
                  >
                    <span className="relative">
                      <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
                      {!!t.badge && (
                        <span className="tabular absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[9px] leading-4 text-white">
                          {t.badge > 99 ? "99+" : t.badge}
                        </span>
                      )}
                    </span>
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}

function Clock() {
  const [t, setT] = useState(() => formatTime(new Date(epochMs()).toISOString()));
  useEffect(() => {
    const id = setInterval(() => setT(formatTime(new Date(epochMs()).toISOString())), 15000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular">{t}</span>;
}

function SidePanel({ state }: { state: AppState }) {
  const today = todayYmd();
  const current = state.members.find((m) => m.id === state.currentMemberId);
  return (
    <aside className="order-last w-full max-w-md shrink-0 space-y-4 px-4 pb-10 lg:order-first lg:max-w-sm lg:px-0 lg:pb-0">
      <div className="hidden lg:block">
        <p className="text-xs font-bold tracking-wider text-line">LINE MINI APP / LIFF PREVIEW</p>
        <h1 className="mt-1 text-2xl leading-snug font-bold text-slate-900">
          LINEから開く
          <br />
          会員証・予約アプリ
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          LINEのトーク画面から起動するミニアプリを想定した画面です。会員登録・アプリDL不要で、会員証提示から予約・出店申込までLINE内で完結します。
        </p>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <UserRound className="size-4" />
          表示中の会員（デモ用切替）
        </label>
        <div className="relative mt-2">
          <select
            value={state.currentMemberId}
            onChange={(e) => setCurrentMember(e.target.value)}
            className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-3 text-sm font-semibold text-slate-800 outline-none focus:border-line focus:ring-2 focus:ring-line/20"
          >
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}（{HEALTH_LABEL[memberHealth(m, today)]}・スタンプ{m.stamps}）
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400" />
        </div>
        {current && (
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            「期限間近」「失効」の会員に切り替えると、会員証の警告表示を確認できます。
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Lightbulb className="size-4 text-amber-500" />
          おすすめの操作
        </p>
        <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-slate-600">
          {[
            "「店頭QRでチェックイン」でスタンプ押印アニメーションを確認（あと数個で特典発行）",
            "「予約・申込」で入力 → タブを切り替えて戻ると、下書きが自動で呼び出されます",
            "上部の切替から管理コンソールへ。予約を「利用完了」にすると、ここにスタンプとLINE通知が届きます",
          ].map((s, i) => (
            <li key={i} className="flex gap-2">
              <span className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-line-soft text-[11px] font-bold text-emerald-700">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
