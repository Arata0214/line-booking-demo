"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Gift, Info, Leaf, QrCode as QrIcon, RefreshCw, ScanLine, ShieldAlert, Ticket } from "lucide-react";
import type { AppState, Member } from "@/lib/types";
import { diffDays, epochMs, formatDateTime, formatJpDate, todayYmd } from "@/lib/date";
import { memberHealth } from "@/lib/member";
import { STAMP_GOAL } from "@/lib/seed";
import { redeemReward, selfCheckIn } from "@/lib/store";
import { Button, HealthBadge, Modal, cn, useToast } from "@/components/ui";
import QrCode from "./QrCode";

const TOKEN_SEC = 30;

export default function CardTab({ state, member }: { state: AppState; member: Member }) {
  const toast = useToast();
  const today = todayYmd();
  const health = memberHealth(member, today);
  const left = diffDays(today, member.expiresAt);
  const [now, setNow] = useState(() => epochMs());
  const [celebrate, setCelebrate] = useState(false);
  const [useTarget, setUseTarget] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(epochMs()), 1000);
    return () => clearInterval(t);
  }, []);
  const token = Math.floor(now / 1000 / TOKEN_SEC);
  const remainSec = TOKEN_SEC - (Math.floor(now / 1000) % TOKEN_SEC);
  const qrValue = `https://liff.line.me/demo-komorebi/member?id=${member.memberNo}&t=${token.toString(36)}`;

  const rewards = state.rewards.filter((r) => r.memberId === member.id);
  const unused = rewards.filter((r) => !r.usedAt);
  const used = rewards.filter((r) => r.usedAt).slice(0, 3);
  const target = rewards.find((r) => r.id === useTarget);

  const onCheckIn = () => {
    const r = selfCheckIn(member.id);
    if (r.rewardIssued) setCelebrate(true);
    else
      toast({
        kind: "success",
        title: "スタンプを押印しました",
        desc: `${r.member.stamps}/${STAMP_GOAL}個・有効期限を ${formatJpDate(r.member.expiresAt, false)} まで延長`,
      });
  };

  return (
    <div className="space-y-4 px-4 pt-4 pb-6">
      {/* 会員証 */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06C755] via-[#05b34c] to-[#03894a] p-4 text-white shadow-lg shadow-emerald-900/20">
        <div className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 -left-8 size-44 rounded-full bg-white/5" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-white/80">
              <Leaf className="size-3.5" /> KOMOREBI MEMBERS
            </p>
            <p className="mt-1 text-lg font-bold">{member.name} 様</p>
            <p className="tabular font-mono text-xs text-white/85">会員ID {member.memberNo}</p>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold",
              health === "active" && "bg-white text-emerald-700",
              health === "warning" && "bg-amber-300 text-amber-950",
              health === "expired" && "bg-rose-500 text-white",
            )}
          >
            {health === "active" ? "有効" : health === "warning" ? "期限間近" : "失効"}
          </span>
        </div>
        <div className="relative mt-4 flex items-center gap-4 rounded-xl bg-white p-3 text-slate-800">
          <div className="shrink-0">
            <QrCode value={qrValue} size={116} />
          </div>
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="flex items-center gap-1 font-bold text-slate-900">
              <QrIcon className="size-3.5 text-line" />
              受付でご提示ください
            </p>
            <p className="mt-1 text-slate-500">不正利用防止のため、QRコードは{TOKEN_SEC}秒ごとに自動更新されます。</p>
            <p className="tabular mt-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              <RefreshCw className="size-3" />
              あと {remainSec} 秒で更新
            </p>
          </div>
        </div>
      </section>

      {/* ステータス */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">会員ステータス</h3>
          <HealthBadge health={health} />
        </div>
        {health !== "active" && (
          <div
            className={cn(
              "mt-3 flex gap-2 rounded-xl px-3 py-2.5 text-xs leading-relaxed",
              health === "warning" ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-700",
            )}
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {health === "warning" ? (
              <p>
                有効期限まで<b className="tabular">あと{left}日</b>
                です。期限までにご利用いただくと、自動で1年間延長されます。
              </p>
            ) : (
              <p>
                会員資格が<b>失効</b>
                しています（{Math.abs(left)}日経過）。次回ご利用時に再開・延長されます。
              </p>
            )}
          </div>
        )}
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <dt className="text-[11px] text-slate-500">最終利用日</dt>
            <dd className="tabular mt-0.5 text-sm font-bold text-slate-900">{formatJpDate(member.lastVisitAt, false)}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <dt className="text-[11px] text-slate-500">有効期限</dt>
            <dd className="tabular mt-0.5 text-sm font-bold text-slate-900">{formatJpDate(member.expiresAt, false)}</dd>
          </div>
        </dl>
        <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="mt-px size-3.5 shrink-0 text-line" />
          <span>
            有効期限は<b className="text-slate-700">「最終利用日から1年間」</b>
            。ご利用（来店・出店完了）のたびに自動で延長されます。
          </span>
        </p>
      </section>

      {/* スタンプカード */}
      <StampCard stamps={member.stamps} onCheckIn={onCheckIn} />

      {/* 特典 */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Ticket className="size-4 text-line" /> 特典チケット
          {unused.length > 0 && (
            <span className="rounded-full bg-line px-1.5 text-[10px] font-bold text-white">{unused.length}</span>
          )}
        </h3>
        {rewards.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 px-3 py-6 text-center text-xs text-slate-500">
            スタンプを{STAMP_GOAL}個集めると、ここに特典チケットが届きます。
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {unused.map((r) => (
              <li key={r.id} className="slide-up relative flex overflow-hidden rounded-xl border border-line/30 bg-line-soft">
                <div className="grid w-14 shrink-0 place-items-center bg-line text-white">
                  <Gift className="size-6" />
                </div>
                <div className="min-w-0 flex-1 px-3 py-2.5">
                  <p className="text-xs font-bold leading-snug text-slate-900">{r.title}</p>
                  <p className="tabular mt-1 text-[11px] text-slate-500">有効期限 {formatJpDate(r.expiresAt, false)}</p>
                </div>
                <div className="flex items-center pr-3">
                  <Button variant="line" size="sm" onClick={() => setUseTarget(r.id)}>
                    使う
                  </Button>
                </div>
              </li>
            ))}
            {used.map((r) => (
              <li key={r.id} className="relative flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 opacity-80">
                <div className="grid w-14 shrink-0 place-items-center bg-slate-300 text-white">
                  <Gift className="size-6" />
                </div>
                <div className="min-w-0 flex-1 px-3 py-2.5">
                  <p className="text-xs font-semibold leading-snug text-slate-500 line-through decoration-slate-300">{r.title}</p>
                  <p className="tabular mt-1 text-[11px] text-slate-400">利用日時 {formatDateTime(r.usedAt!)}</p>
                </div>
                <span className="absolute top-1/2 right-3 -translate-y-1/2 -rotate-12 rounded border-2 border-rose-400 px-1.5 text-[11px] font-black tracking-widest text-rose-400">
                  USED
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={!!target}
        onClose={() => setUseTarget(null)}
        title="特典チケットを使う"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUseTarget(null)}>
              あとで
            </Button>
            <Button
              variant="line"
              onClick={() => {
                if (target) redeemReward(target.id);
                setUseTarget(null);
                toast({ kind: "success", title: "特典チケットを利用しました", desc: "LINEトークに利用完了の通知が届きました" });
              }}
            >
              スタッフ確認済み・使用する
            </Button>
          </>
        }
      >
        <div className="rounded-xl border-2 border-dashed border-line/50 bg-line-soft p-4 text-center">
          <Gift className="mx-auto size-8 text-line" />
          <p className="mt-2 text-sm font-bold text-slate-900">{target?.title}</p>
          <p className="mt-1 text-xs text-slate-500">会員ID {member.memberNo}</p>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          この画面をスタッフにご提示ください。「使用する」を押すとチケットは利用済みになり、元に戻せません。
        </p>
      </Modal>

      <Modal open={celebrate} onClose={() => setCelebrate(false)} title="スタンプ20個達成！" size="sm">
        <div className="relative overflow-hidden py-4 text-center">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="confetti absolute top-0 size-2 rounded-sm"
              style={{
                left: `${(i * 37) % 100}%`,
                background: ["#06C755", "#FFB020", "#2F6FE4", "#F25F5C"][i % 4],
                animationDelay: `${(i % 6) * 0.08}s`,
              }}
            />
          ))}
          <div className="pop-in mx-auto grid size-20 place-items-center rounded-full bg-line text-white shadow-lg shadow-emerald-500/30">
            <Gift className="size-10" />
          </div>
          <p className="mt-4 text-base font-bold text-slate-900">無料特典チケットを発行しました</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            スタンプカードは新しいカードに切り替わりました。
            <br />
            特典チケットは下の「特典チケット」からご利用いただけます。
          </p>
          <Button variant="line" className="mt-5 w-full" onClick={() => setCelebrate(false)}>
            チケットを確認する
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function StampCard({ stamps, onCheckIn }: { stamps: number; onCheckIn: () => void }) {
  const [prev, setPrev] = useState(stamps);
  const [animIdx, setAnimIdx] = useState<number | null>(null);
  const [animKey, setAnimKey] = useState(0);
  // props変化に応じた描画中の状態調整（React推奨パターン）
  if (stamps !== prev) {
    setPrev(stamps);
    setAnimIdx(stamps > prev ? stamps - 1 : null);
    setAnimKey((k) => k + 1);
  }
  const rest = STAMP_GOAL - stamps;
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-end justify-between">
        <h3 className="text-sm font-bold text-slate-900">スタンプカード</h3>
        <p className="tabular text-xs text-slate-500">
          <b className="text-lg text-line">{stamps}</b> / {STAMP_GOAL}
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-line transition-all duration-700" style={{ width: `${(stamps / STAMP_GOAL) * 100}%` }} />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        あと<b className="tabular text-slate-800">{rest}個</b>で無料特典チケットを発行
      </p>
      <ol className="mt-3 grid grid-cols-5 gap-2">
        {Array.from({ length: STAMP_GOAL }).map((_, i) => {
          const filled = i < stamps;
          const isGoal = i === STAMP_GOAL - 1;
          const animate = filled && i === animIdx;
          return (
            <li
              key={i}
              className={cn(
                "relative grid aspect-square place-items-center rounded-full border-2 border-dashed text-[10px] font-bold",
                filled ? "border-transparent" : isGoal ? "border-amber-300 bg-amber-50 text-amber-500" : "border-slate-200 text-slate-300",
              )}
            >
              {filled ? (
                <span key={animate ? animKey : undefined} className="relative grid size-full place-items-center">
                  {animate && <span className="ripple absolute inset-0 rounded-full bg-line" />}
                  <span
                    className={cn(
                      "grid size-full place-items-center rounded-full border-2 border-line bg-line-soft text-line",
                      animate ? "stamp-press" : "-rotate-12",
                    )}
                  >
                    <Leaf className="size-1/2" strokeWidth={2.5} />
                  </span>
                </span>
              ) : isGoal ? (
                <Gift className="size-4" />
              ) : (
                <span className="tabular">{i + 1}</span>
              )}
            </li>
          );
        })}
      </ol>
      <Button variant="line" className="mt-4 w-full" onClick={onCheckIn}>
        <ScanLine className="size-4" />
        店頭QRを読み取ってチェックイン（デモ）
      </Button>
      <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-slate-400">
        <CalendarClock className="size-3" />
        管理コンソールで予約を「利用完了」にしても自動で押印されます
      </p>
    </section>
  );
}
