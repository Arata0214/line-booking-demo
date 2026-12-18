"use client";

import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { AppState, MessageKind } from "@/lib/types";
import { formatDateTime } from "@/lib/date";
import { EmptyState, cn } from "@/components/ui";
import { Card, Pager, SearchInput, Select } from "./shared";

const PER = 15;
const KIND_LABEL: Record<MessageKind, [string, string]> = {
  received: ["申込受付", "bg-amber-50 text-amber-700"],
  paid: ["入金確認", "bg-sky-50 text-sky-700"],
  confirmed: ["予約確定", "bg-emerald-50 text-emerald-700"],
  completed: ["利用完了", "bg-slate-100 text-slate-600"],
  reward: ["特典発行", "bg-pink-50 text-pink-700"],
  reward_used: ["特典利用", "bg-slate-100 text-slate-600"],
  stamp: ["スタンプ", "bg-emerald-50 text-emerald-700"],
  cancelled: ["キャンセル", "bg-rose-50 text-rose-600"],
  info: ["お知らせ", "bg-slate-100 text-slate-600"],
};

export default function MessagesPanel({ state }: { state: AppState }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<MessageKind | "all">("all");
  const [page, setPage] = useState(1);
  const memberMap = useMemo(() => new Map(state.members.map((m) => [m.id, m])), [state.members]);
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return [...state.messages]
      .reverse()
      .filter((m) => kind === "all" || m.kind === kind)
      .filter((m) => !kw || [m.title, m.body, memberMap.get(m.memberId)?.name ?? ""].some((s) => s.toLowerCase().includes(kw)));
  }, [state.messages, q, kind, memberMap]);
  const pageRows = rows.slice((page - 1) * PER, page * PER);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-4">
        <SearchInput
          value={q}
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
          placeholder="会員名・件名・本文で検索"
        />
        <Select
          label="種別"
          value={kind}
          onChange={(v) => {
            setKind(v as MessageKind | "all");
            setPage(1);
          }}
        >
          <option value="all">すべての種別</option>
          {(Object.keys(KIND_LABEL) as MessageKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k][0]}
            </option>
          ))}
        </Select>
        <p className="text-[11px] text-slate-400">※ デモのため実際のLINE送信は行いません（Messaging API 連携想定）</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={<MessageCircle className="size-6" />} title="該当する通知はありません" />
      ) : (
        <ul className="divide-y divide-slate-100">
          {pageRows.map((m) => {
            const [label, cls] = KIND_LABEL[m.kind];
            return (
              <li key={m.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
                <span className="tabular w-32 shrink-0 text-xs text-slate-500">{formatDateTime(m.at)}</span>
                <span className={cn("w-20 shrink-0 rounded-md px-1.5 py-0.5 text-center text-[11px] font-semibold", cls)}>{label}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-slate-900">
                    {m.title}
                    <span className="ml-2 text-xs font-normal text-slate-500">→ {memberMap.get(m.memberId)?.name}</span>
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{m.body.replace(/\n/g, " ／ ")}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} total={rows.length} per={PER} onPage={setPage} />
    </Card>
  );
}
