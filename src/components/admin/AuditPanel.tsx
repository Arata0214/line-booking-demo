"use client";

import { useMemo, useState } from "react";
import { Bot, Download, FileSearch, ShieldCheck, User, UserCog } from "lucide-react";
import type { AppState } from "@/lib/types";
import { formatDateTime, todayYmd } from "@/lib/date";
import { downloadCsv } from "@/lib/csv";
import { Button, EmptyState, cn, useToast } from "@/components/ui";
import { Card, Pager, SearchInput, Select } from "./shared";

const PER = 15;
type Op = "all" | "admin" | "system" | "member";

const opType = (op: string): Exclude<Op, "all"> => (op.startsWith("システム") ? "system" : op.startsWith("会員") ? "member" : "admin");

export default function AuditPanel({ state }: { state: AppState }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [op, setOp] = useState<Op>("all");
  const [page, setPage] = useState(1);
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return state.audits.filter(
      (a) =>
        (op === "all" || opType(a.operator) === op) &&
        (!kw || [a.action, a.target, a.field, a.before, a.after, a.note ?? "", a.operator].some((s) => s.toLowerCase().includes(kw))),
    );
  }, [state.audits, q, op]);
  const pageRows = rows.slice((page - 1) * PER, page * PER);

  const exportCsv = () => {
    downloadCsv(
      `操作履歴_${todayYmd()}.csv`,
      ["日時", "操作者", "操作内容", "対象", "項目", "変更前", "変更後", "備考"],
      rows.map((a) => [formatDateTime(a.at), a.operator, a.action, a.target, a.field, a.before, a.after, a.note ?? ""]),
    );
    toast({ kind: "success", title: `操作履歴 ${rows.length}件をCSV出力しました` });
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-4">
        <SearchInput
          value={q}
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
          placeholder="操作内容・対象・値で検索"
        />
        <Select
          label="操作者"
          value={op}
          onChange={(v) => {
            setOp(v as Op);
            setPage(1);
          }}
        >
          <option value="all">すべての操作者</option>
          <option value="admin">運営スタッフ</option>
          <option value="system">システム（自動連動）</option>
          <option value="member">会員本人</option>
        </Select>
        <p className="hidden items-center gap-1 text-[11px] text-slate-400 md:flex">
          <ShieldCheck className="size-3.5" />
          監査ログは編集・削除できません
        </p>
        <div className="ml-auto">
          <Button onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="size-4" />
            CSV出力
          </Button>
        </div>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={<FileSearch className="size-6" />} title="該当する操作履歴はありません" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-500">
              <tr>
                <th className="px-5 py-2.5">日時</th>
                <th className="px-3 py-2.5">操作者</th>
                <th className="px-3 py-2.5">操作内容</th>
                <th className="px-3 py-2.5">対象</th>
                <th className="px-3 py-2.5">変更前 → 変更後</th>
                <th className="px-5 py-2.5">備考</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((a) => {
                const t = opType(a.operator);
                const Icon = t === "system" ? Bot : t === "member" ? User : UserCog;
                return (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="tabular px-5 py-3 text-xs whitespace-nowrap text-slate-500">{formatDateTime(a.at)}</td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
                          t === "system" ? "bg-violet-50 text-violet-700" : t === "member" ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-700",
                        )}
                      >
                        <Icon className="size-3" />
                        {a.operator}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[13px] font-semibold text-slate-900">{a.action}</td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600">{a.target}</td>
                    <td className="tabular px-3 py-3 text-xs">
                      <span className="text-slate-400">{a.field}：</span>
                      <span className="rounded bg-rose-50 px-1 text-rose-700 line-through decoration-rose-300">{a.before}</span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="rounded bg-emerald-50 px-1 font-semibold text-emerald-800">{a.after}</span>
                    </td>
                    <td className="max-w-[220px] px-5 py-3 text-xs text-slate-500">{a.note ?? "—"}</td>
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
