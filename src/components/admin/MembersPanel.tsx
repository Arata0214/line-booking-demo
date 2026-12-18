"use client";

import { useMemo, useState } from "react";
import { Download, Minus, Pencil, Plus, Smartphone, UserX } from "lucide-react";
import type { AppState, Member } from "@/lib/types";
import { addDays, addYears, diffDays, formatShortDate, todayYmd } from "@/lib/date";
import { HEALTH_LABEL, memberHealth, type MemberHealth } from "@/lib/member";
import { downloadCsv } from "@/lib/csv";
import { STAMP_GOAL } from "@/lib/seed";
import { updateMemberByAdmin } from "@/lib/store";
import { Button, EmptyState, HealthBadge, Modal, StatusBadge, cn, useToast } from "@/components/ui";
import { Card, Pager, SearchInput, Select, StampMeter } from "./shared";

const PER = 12;
type Sort = "expires" | "stamps" | "id" | "last";

export default function MembersPanel({ state, onOpenInApp }: { state: AppState; onOpenInApp: (id: string) => void }) {
  const toast = useToast();
  const today = todayYmd();
  const [q, setQ] = useState("");
  const [health, setHealth] = useState<MemberHealth | "all">("all");
  const [sort, setSort] = useState<Sort>("id");
  const [page, setPage] = useState(1);
  const [editId, setEditId] = useState<string | null>(null);

  const unusedMap = useMemo(() => {
    const m = new Map<string, number>();
    state.rewards.forEach((r) => {
      if (!r.usedAt) m.set(r.memberId, (m.get(r.memberId) ?? 0) + 1);
    });
    return m;
  }, [state.rewards]);

  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return state.members
      .filter((m) => health === "all" || memberHealth(m, today) === health)
      .filter((m) => !kw || [m.name, m.kana, m.memberNo, m.phone, m.email].some((s) => s.toLowerCase().includes(kw)))
      .sort((a, b) => {
        if (sort === "expires") return a.expiresAt < b.expiresAt ? -1 : 1;
        if (sort === "stamps") return b.stamps - a.stamps;
        if (sort === "last") return a.lastVisitAt < b.lastVisitAt ? 1 : -1;
        return a.id < b.id ? -1 : 1;
      });
  }, [state.members, q, health, sort, today]);
  const pageRows = rows.slice((page - 1) * PER, page * PER);
  const editing = state.members.find((m) => m.id === editId) ?? null;

  const exportCsv = () => {
    downloadCsv(
      `会員一覧_${today}.csv`,
      ["会員ID", "氏名", "フリガナ", "電話番号", "メールアドレス", "入会日", "最終利用日", "有効期限", "会員ステータス", "スタンプ数", "累計利用回数", "未使用特典数"],
      rows.map((m) => [
        m.memberNo,
        m.name,
        m.kana,
        m.phone,
        m.email,
        m.joinedAt,
        m.lastVisitAt,
        m.expiresAt,
        HEALTH_LABEL[memberHealth(m, today)],
        m.stamps,
        m.totalVisits,
        unusedMap.get(m.id) ?? 0,
      ]),
    );
    toast({ kind: "success", title: `会員一覧 ${rows.length}件をCSV出力しました`, desc: "UTF-8（BOM付き）・Excelでそのまま開けます" });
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
          placeholder="氏名・フリガナ・会員ID・電話・メールで検索"
        />
        <Select
          label="ステータス"
          value={health}
          onChange={(v) => {
            setHealth(v as MemberHealth | "all");
            setPage(1);
          }}
        >
          <option value="all">すべてのステータス</option>
          <option value="active">有効</option>
          <option value="warning">期限間近（30日以内）</option>
          <option value="expired">失効</option>
        </Select>
        <Select label="並び順" value={sort} onChange={(v) => setSort(v as Sort)}>
          <option value="id">会員ID順</option>
          <option value="expires">有効期限が近い順</option>
          <option value="last">最終利用日が新しい順</option>
          <option value="stamps">スタンプが多い順</option>
        </Select>
        <div className="ml-auto">
          <Button onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="size-4" />
            CSV出力（{rows.length}件）
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<UserX className="size-6" />} title="該当する会員が見つかりません" desc="検索条件を変更してください" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-500">
              <tr>
                <th className="px-5 py-2.5">会員</th>
                <th className="px-3 py-2.5">連絡先</th>
                <th className="px-3 py-2.5">ステータス</th>
                <th className="px-3 py-2.5">スタンプ</th>
                <th className="px-3 py-2.5">最終利用日</th>
                <th className="px-3 py-2.5">有効期限</th>
                <th className="px-3 py-2.5 text-center">未使用特典</th>
                <th className="px-5 py-2.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((m) => {
                const h = memberHealth(m, today);
                const left = diffDays(today, m.expiresAt);
                return (
                  <tr key={m.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <p className="text-[13px] font-semibold text-slate-900">{m.name}</p>
                      <p className="tabular font-mono text-[11px] text-slate-400">{m.memberNo}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      <p className="tabular">{m.phone}</p>
                      <p className="max-w-[180px] truncate">{m.email}</p>
                    </td>
                    <td className="px-3 py-3">
                      <HealthBadge health={h} />
                    </td>
                    <td className="px-3 py-3">
                      <StampMeter n={m.stamps} />
                    </td>
                    <td className="tabular px-3 py-3 text-[13px] text-slate-700">{formatShortDate(m.lastVisitAt)}</td>
                    <td className="tabular px-3 py-3">
                      <p className="text-[13px] text-slate-700">{m.expiresAt.replace(/-/g, "/")}</p>
                      <p className={cn("text-[11px]", h === "expired" ? "text-rose-600" : h === "warning" ? "text-amber-600" : "text-slate-400")}>
                        {left < 0 ? `${-left}日超過` : `あと${left}日`}
                      </p>
                    </td>
                    <td className="tabular px-3 py-3 text-center text-[13px] font-semibold text-slate-700">{unusedMap.get(m.id) ?? 0}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => onOpenInApp(m.id)} title="会員アプリでこの会員を表示">
                          <Smartphone className="size-3.5" />
                          アプリ表示
                        </Button>
                        <Button size="sm" onClick={() => setEditId(m.id)}>
                          <Pencil className="size-3.5" />
                          編集
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={rows.length} per={PER} onPage={setPage} />
      {editing && <EditMemberModal key={editing.id} state={state} member={editing} onClose={() => setEditId(null)} />}
    </Card>
  );
}

function EditMemberModal({ state, member, onClose }: { state: AppState; member: Member; onClose: () => void }) {
  const toast = useToast();
  const [stamps, setStamps] = useState(member.stamps);
  const [expiresAt, setExpiresAt] = useState(member.expiresAt);
  const [note, setNote] = useState("");
  const changes: [string, string, string][] = [];
  if (stamps !== member.stamps) changes.push(["スタンプ数", String(member.stamps), String(stamps)]);
  if (expiresAt !== member.expiresAt) changes.push(["有効期限", member.expiresAt, expiresAt]);
  const recent = state.bookings.filter((b) => b.memberId === member.id).slice(0, 4);
  const venueOf = (id: string) => state.venues.find((v) => v.id === id)!;

  const save = () => {
    const n = updateMemberByAdmin(member.id, { stamps, expiresAt }, note.trim());
    toast({ kind: "success", title: `${member.name}さんの会員情報を更新しました`, desc: `${n}件の変更を操作履歴に記録しました` });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`会員情報の補正：${member.name}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            キャンセル
          </Button>
          <Button variant="primary" disabled={changes.length === 0 || !expiresAt} onClick={save}>
            保存して履歴に記録
          </Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-600">スタンプ数（0〜{STAMP_GOAL - 1}）</p>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setStamps((s) => Math.max(0, s - 1))} aria-label="減らす">
                <Minus className="size-4" />
              </Button>
              <input
                type="number"
                min={0}
                max={STAMP_GOAL - 1}
                value={stamps}
                onChange={(e) => setStamps(Math.min(STAMP_GOAL - 1, Math.max(0, Number(e.target.value) || 0)))}
                className="tabular h-8 w-16 rounded-lg border border-slate-200 text-center text-sm font-bold outline-none focus:border-line"
              />
              <Button size="sm" onClick={() => setStamps((s) => Math.min(STAMP_GOAL - 1, s + 1))} aria-label="増やす">
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-600">有効期限</p>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="tabular h-9 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-line"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              <QuickBtn onClick={() => setExpiresAt(addYears(member.lastVisitAt, 1))}>最終利用日+1年に再計算</QuickBtn>
              <QuickBtn onClick={() => setExpiresAt(addDays(expiresAt || member.expiresAt, 30))}>+30日</QuickBtn>
              <QuickBtn onClick={() => setExpiresAt(member.expiresAt)}>元に戻す</QuickBtn>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">最終利用日：{member.lastVisitAt.replace(/-/g, "/")}</p>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-600">補正理由（監査ログに記録）</p>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例：店頭での押印漏れのため"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-line"
            />
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">変更内容プレビュー</p>
            {changes.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">まだ変更はありません</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {changes.map(([f, b, a]) => (
                  <li key={f} className="tabular text-xs">
                    <span className="text-slate-500">{f}：</span>
                    <span className="text-slate-400 line-through">{b}</span>
                    <span className="mx-1 text-slate-400">→</span>
                    <b className="text-slate-900">{a}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600">最近の予約</p>
            <ul className="mt-2 space-y-1.5">
              {recent.length === 0 && <li className="text-xs text-slate-400">予約はありません</li>}
              {recent.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="tabular truncate text-slate-600">
                    {formatShortDate(b.date)} {venueOf(b.venueId).shortName}
                  </span>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function QuickBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">
      {children}
    </button>
  );
}
