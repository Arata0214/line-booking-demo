"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  FileClock,
  History,
  MapPin,
  Store,
  Trash2,
  UtensilsCrossed,
  Scissors,
  Tent,
  ClipboardList,
  Zap,
} from "lucide-react";
import type { AppState, Booking, Member, Venue } from "@/lib/types";
import { epochMs, formatDateTime, formatJpDate, formatShortDate, parseYmd, todayYmd, WEEKDAYS, yen } from "@/lib/date";
import { openDates, overlapCount, quarterSlots } from "@/lib/availability";
import { bookingKindLabel, STATUS_FLOW, STATUS_LABEL } from "@/lib/messages";
import { cancelBookingByMember, createBooking, DRAFT_KEY_PREFIX } from "@/lib/store";
import { Button, ConfirmDialog, EmptyState, StatusBadge, cn, useToast } from "@/components/ui";

interface FormState {
  venueId: string;
  date: string;
  optionId: string;
  start: string;
  name: string;
  phone: string;
  email: string;
  people: number;
  shopName: string;
  category: string;
  needPower: boolean;
  note: string;
}

interface Draft extends FormState {
  savedAt: string;
}

const CATEGORIES = ["ハンドメイド雑貨", "焼き菓子・パン", "フード", "ドリンク", "野菜・果物", "花・植物", "器・陶芸", "古本・古道具", "その他"];

function defaults(member: Member): FormState {
  return {
    venueId: "",
    date: "",
    optionId: "",
    start: "",
    name: member.name,
    phone: member.phone,
    email: member.email,
    people: 1,
    shopName: "",
    category: "",
    needPower: false,
    note: "",
  };
}

function loadDraft(member: Member): { form: FormState; restoredAt: string | null } {
  const base = defaults(member);
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY_PREFIX + member.id);
    if (!raw) return { form: base, restoredAt: null };
    const d = JSON.parse(raw) as Draft;
    const { savedAt, ...rest } = d;
    const form = { ...base, ...rest };
    // 過去日付になった下書きは日時のみリセット
    if (form.date && form.date < todayYmd()) {
      form.date = "";
      form.start = "";
    }
    return { form, restoredAt: savedAt };
  } catch {
    return { form: base, restoredAt: null };
  }
}

const VENUE_ICON = { market: Tent, cafe: UtensilsCrossed, salon: Scissors } as const;

export default function BookingTab({ state, member }: { state: AppState; member: Member }) {
  const mine = state.bookings.filter((b) => b.memberId === member.id);
  const active = mine.filter((b) => b.status === "received" || b.status === "paid" || b.status === "confirmed");
  const [view, setView] = useState<"form" | "status">("form");
  const [highlight, setHighlight] = useState<string | null>(null);

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-4 pt-3 pb-2 backdrop-blur">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            onClick={() => setView("form")}
            className={cn("rounded-lg py-2 transition", view === "form" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            予約・出店申込
          </button>
          <button
            onClick={() => setView("status")}
            className={cn("rounded-lg py-2 transition", view === "status" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            申込状況{active.length > 0 && <span className="ml-1 rounded-full bg-line px-1.5 text-[10px] text-white">{active.length}</span>}
          </button>
        </div>
      </div>
      {view === "form" ? (
        <BookingForm
          key={member.id}
          state={state}
          member={member}
          onDone={(b) => {
            setHighlight(b.id);
            setView("status");
          }}
        />
      ) : (
        <StatusList state={state} bookings={mine} highlight={highlight} onNew={() => setView("form")} />
      )}
    </div>
  );
}

function BookingForm({ state, member, onDone }: { state: AppState; member: Member; onDone: (b: Booking) => void }) {
  const toast = useToast();
  const today = todayYmd();
  const [{ form: initialForm, restoredAt: initialRestored }] = useState(() => loadDraft(member));
  const [form, setForm] = useState<FormState>(initialForm);
  const [restoredAt, setRestoredAt] = useState<string | null>(initialRestored);
  const [dirty, setDirty] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [nowMin] = useState(() => {
    const d = new Date(epochMs());
    return d.getHours() * 60 + d.getMinutes();
  });

  // 入力内容を自動保存
  useEffect(() => {
    if (!dirty) return;
    const draft: Draft = { ...form, savedAt: new Date().toISOString() };
    window.localStorage.setItem(DRAFT_KEY_PREFIX + member.id, JSON.stringify(draft));
  }, [form, dirty, member.id]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setDirty(true);
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === "venueId") {
        next.date = "";
        next.optionId = "";
        next.start = "";
      }
      if (k === "date" || k === "optionId") next.start = "";
      return next;
    });
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const venueOf = (id: string) => state.venues.find((v) => v.id === id);
  const venue = venueOf(form.venueId);
  const dates = useMemo(() => (venue ? openDates(venue, today) : []), [venue, today]);
  const menu = venue?.menus?.find((m) => m.id === form.optionId);
  const frame = venue?.frames?.find((f) => f.id === form.optionId);
  const slots = useMemo(
    () => (venue && menu && form.date ? quarterSlots(venue, state.bookings, form.date, menu.minutes, today, nowMin) : []),
    [venue, menu, form.date, state.bookings, today, nowMin],
  );

  const clearDraft = () => {
    window.localStorage.removeItem(DRAFT_KEY_PREFIX + member.id);
    setForm(defaults(member));
    setRestoredAt(null);
    setDirty(false);
    setAgree(false);
    setErrors({});
    toast({ kind: "info", title: "下書きをクリアしました" });
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (!venue) e.venueId = "会場・店舗を選択してください";
    if (!form.date) e.date = "日付を選択してください";
    if (!form.optionId) e.optionId = venue?.kind === "market" ? "出店枠を選択してください" : "メニューを選択してください";
    if (venue?.menus && !form.start) e.start = "開始時刻を選択してください";
    if (!form.name.trim()) e.name = "お名前を入力してください";
    if (!/^0\d{1,4}-?\d{1,4}-?\d{3,4}$/.test(form.phone.trim())) e.phone = "電話番号の形式が正しくありません";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "メールアドレスの形式が正しくありません";
    if (venue?.kind === "market" && !form.shopName.trim()) e.shopName = "屋号・ショップ名を入力してください";
    if (venue?.kind === "market" && !form.category) e.category = "出店カテゴリを選択してください";
    if (!agree) e.agree = "利用規約・キャンセルポリシーへの同意が必要です";
    if (venue && form.date && (frame || (menu && form.start))) {
      const start = frame ? frame.start : form.start;
      const end = frame ? frame.end : slots.find((s) => s.start === form.start)?.end ?? form.start;
      if (overlapCount(state.bookings, venue.id, form.date, start, end) >= venue.capacity) e.start = "選択した枠は満席になりました。別の枠をお選びください";
    }
    setErrors(e);
    if (Object.values(e).some(Boolean)) {
      toast({ kind: "warning", title: "入力内容をご確認ください", desc: Object.values(e).filter(Boolean)[0] });
      return;
    }
    const start = frame ? frame.start : form.start;
    const end = frame ? frame.end : slots.find((s) => s.start === form.start)!.end;
    const b = createBooking({
      memberId: member.id,
      venueId: venue!.id,
      date: form.date,
      start,
      end,
      optionId: form.optionId,
      optionLabel: frame?.label ?? menu!.label,
      people: form.people,
      shopName: venue!.kind === "market" ? form.shopName.trim() : undefined,
      category: venue!.kind === "market" ? form.category : undefined,
      needPower: venue!.kind === "market" ? form.needPower : undefined,
      note: form.note.trim(),
      fee: frame ? frame.fee + (form.needPower ? 500 : 0) : menu!.price,
      contactName: form.name.trim(),
      contactPhone: form.phone.trim(),
    });
    // 連絡先などは次回のために下書きとして残し、日時のみリセット
    const keep: Draft = { ...form, date: "", start: "", savedAt: new Date().toISOString() };
    window.localStorage.setItem(DRAFT_KEY_PREFIX + member.id, JSON.stringify(keep));
    setForm(keep);
    setAgree(false);
    toast({ kind: "success", title: `${bookingKindLabel(venue!)}を受け付けました`, desc: `受付番号 ${b.bookingNo}／LINEに受付通知を送信しました` });
    onDone(b);
  };

  const fee = frame ? frame.fee + (form.needPower ? 500 : 0) : menu?.price ?? 0;

  return (
    <div className="space-y-4 px-4 pt-4">
      {restoredAt && (
        <div className="slide-up flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5">
          <FileClock className="mt-0.5 size-4 shrink-0 text-sky-600" />
          <div className="min-w-0 flex-1 text-xs leading-relaxed">
            <p className="font-bold text-sky-900">前回の入力内容を呼び出しました</p>
            <p className="text-sky-700/80">{formatDateTime(restoredAt)} に自動保存された下書き</p>
          </div>
          <button onClick={clearDraft} className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100">
            <Trash2 className="size-3.5" />
            下書きをクリア
          </button>
        </div>
      )}

      <Step n={1} title="会場・店舗を選ぶ" error={errors.venueId}>
        <div className="space-y-2">
          {state.venues.map((v) => {
            const Icon = VENUE_ICON[v.kind];
            const sel = form.venueId === v.id;
            return (
              <button
                key={v.id}
                onClick={() => update("venueId", v.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left transition",
                  sel ? "border-line ring-2 ring-line/20" : "border-slate-200 hover:border-slate-300",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg text-white" style={{ background: v.color }}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-slate-900">{v.name}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <span className={cn("rounded px-1 py-px text-[10px] font-bold", v.kind === "market" ? "bg-amber-100 text-amber-800" : "bg-indigo-50 text-indigo-700")}>
                      {bookingKindLabel(v)}
                    </span>
                    <MapPin className="size-3" />
                    {v.area}
                  </span>
                </span>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", sel ? "border-line bg-line text-white" : "border-slate-300")}>
                  {sel && <Check className="size-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
        {venue && <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{venue.description}</p>}
      </Step>

      {venue && (
        <Step n={2} title="日付を選ぶ" error={errors.date} sub={`開催日：${venue.openWeekdays.map((d) => WEEKDAYS[d]).join("・")}`}>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {dates.map((d) => {
              const dt = parseYmd(d);
              const sel = form.date === d;
              const wd = dt.getDay();
              return (
                <button
                  key={d}
                  onClick={() => update("date", d)}
                  className={cn(
                    "flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 transition",
                    sel ? "border-line bg-line text-white" : "border-slate-200 bg-white hover:border-slate-300",
                  )}
                >
                  <span className={cn("text-[10px] font-semibold", !sel && (wd === 0 ? "text-rose-500" : wd === 6 ? "text-sky-600" : "text-slate-400"))}>
                    {dt.getMonth() + 1}月
                  </span>
                  <span className="tabular text-lg leading-tight font-bold">{dt.getDate()}</span>
                  <span className={cn("text-[10px] font-semibold", !sel && (wd === 0 ? "text-rose-500" : wd === 6 ? "text-sky-600" : "text-slate-500"))}>
                    {d === today ? "今日" : WEEKDAYS[wd]}
                  </span>
                </button>
              );
            })}
          </div>
        </Step>
      )}

      {venue && form.date && venue.frames && (
        <Step n={3} title="出店枠を選ぶ" error={errors.optionId || errors.start} sub={`各枠 ${venue.capacity}ブース`}>
          <div className="space-y-2">
            {venue.frames.map((f) => {
              const remain = venue.capacity - overlapCount(state.bookings, venue.id, form.date, f.start, f.end);
              const full = remain <= 0;
              const sel = form.optionId === f.id;
              return (
                <button
                  key={f.id}
                  disabled={full}
                  onClick={() => update("optionId", f.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border bg-white px-3 py-2.5 text-left transition disabled:bg-slate-50 disabled:opacity-60",
                    sel ? "border-line ring-2 ring-line/20" : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{f.label}</span>
                    <span className="tabular flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="size-3" />
                      {f.start}〜{f.end}・出店料 {yen(f.fee)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "tabular rounded-full px-2 py-0.5 text-[11px] font-bold",
                      full ? "bg-slate-200 text-slate-500" : remain <= 3 ? "bg-amber-100 text-amber-800" : "bg-line-soft text-emerald-700",
                    )}
                  >
                    {full ? "満枠" : remain <= 3 ? `残り${remain}` : `空き${remain}`}
                  </span>
                </button>
              );
            })}
          </div>
        </Step>
      )}

      {venue && form.date && venue.menus && (
        <Step n={3} title="メニューと時間を選ぶ" error={errors.optionId || errors.start} sub="15分刻みで選択できます">
          <div className="flex flex-wrap gap-1.5">
            {venue.menus.map((m) => (
              <button
                key={m.id}
                onClick={() => update("optionId", m.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  form.optionId === m.id ? "border-line bg-line text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
                )}
              >
                {m.label}
                <span className={cn("ml-1 font-normal", form.optionId === m.id ? "text-white/85" : "text-slate-400")}>
                  {m.minutes}分{m.price > 0 && `・${yen(m.price)}`}
                </span>
              </button>
            ))}
          </div>
          {menu && (
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {slots.map((s) => (
                <button
                  key={s.start}
                  disabled={!s.available}
                  onClick={() => update("start", s.start)}
                  className={cn(
                    "tabular relative rounded-lg border py-2 text-xs font-bold transition disabled:border-transparent disabled:bg-slate-100 disabled:text-slate-300 disabled:line-through",
                    form.start === s.start ? "border-line bg-line text-white" : "border-slate-200 bg-white text-slate-700 hover:border-line/60",
                  )}
                >
                  {s.start}
                  {s.available && s.remain === 1 && form.start !== s.start && (
                    <span className="absolute -top-1 -right-1 size-2 rounded-full bg-amber-400" title="残り1枠" />
                  )}
                </button>
              ))}
              {slots.length === 0 && <p className="col-span-4 text-xs text-slate-500">選択できる時間がありません</p>}
            </div>
          )}
          {menu && form.start && (
            <p className="tabular mt-2 text-xs font-semibold text-emerald-700">
              {form.start}〜{slots.find((s) => s.start === form.start)?.end}（{menu.minutes}分）
            </p>
          )}
        </Step>
      )}

      <Step n={venue ? 4 : 2} title="お客様情報">
        <div className="space-y-3">
          <Field label="お名前" required error={errors.name}>
            <input className={inputCls(errors.name)} value={form.name} onChange={(e) => update("name", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="電話番号" required error={errors.phone}>
              <input inputMode="tel" className={inputCls(errors.phone)} value={form.phone} onChange={(e) => update("phone", e.target.value)} />
            </Field>
            <Field label={venue?.kind === "market" ? "出店人数" : "人数"}>
              <select className={inputCls()} value={form.people} onChange={(e) => update("people", Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}名
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="メールアドレス" error={errors.email}>
            <input inputMode="email" className={inputCls(errors.email)} value={form.email} onChange={(e) => update("email", e.target.value)} />
          </Field>
          {venue?.kind === "market" && (
            <>
              <Field label="屋号・ショップ名" required error={errors.shopName}>
                <input className={inputCls(errors.shopName)} placeholder="例：焼き菓子 ことり舎" value={form.shopName} onChange={(e) => update("shopName", e.target.value)} />
              </Field>
              <Field label="出店カテゴリ" required error={errors.category}>
                <select className={inputCls(errors.category)} value={form.category} onChange={(e) => update("category", e.target.value)}>
                  <option value="">選択してください</option>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
                <input type="checkbox" className="size-4 accent-[#06C755]" checked={form.needPower} onChange={(e) => update("needPower", e.target.checked)} />
                <Zap className="size-3.5 text-amber-500" />
                電源を利用する（+{yen(500)}）
              </label>
            </>
          )}
          <Field label="備考・ご要望">
            <textarea rows={2} className={inputCls()} placeholder="例：車での搬入予定です" value={form.note} onChange={(e) => update("note", e.target.value)} />
          </Field>
          <p className="flex items-center gap-1 text-[10px] text-slate-400">
            <History className="size-3" />
            入力内容はこの端末に自動保存され、次回フォームを開いたときに自動入力されます。
          </p>
        </div>
      </Step>

      {venue && (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <h3 className="text-xs font-bold text-slate-500">申込内容の確認</h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            <Row k="種別" v={bookingKindLabel(venue)} />
            <Row k="会場" v={venue.name} />
            <Row k="日時" v={form.date ? `${formatJpDate(form.date)} ${frame ? `${frame.start}〜${frame.end}` : form.start || "未選択"}` : "未選択"} />
            <Row k="内容" v={frame?.label ?? menu?.label ?? "未選択"} />
            <Row k="お支払い" v={fee > 0 ? `${yen(fee)}（銀行振込・事前決済）` : "店頭にて"} strong />
          </dl>
          <label className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-600">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-[#06C755]"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                setErrors((x) => ({ ...x, agree: "" }));
              }}
            />
            <span>
              利用規約・キャンセルポリシー（前日18時以降のキャンセルは出店料の50%）に同意します
              {errors.agree && <span className="block font-semibold text-rose-600">{errors.agree}</span>}
            </span>
          </label>
          <Button variant="line" size="lg" className="mt-3 w-full" onClick={submit}>
            {bookingKindLabel(venue)}を送信する
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function StatusList({ state, bookings, highlight, onNew }: { state: AppState; bookings: Booking[]; highlight: string | null; onNew: () => void }) {
  const toast = useToast();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const list = bookings
    .filter((b) => b.status !== "completed" && (b.status !== "cancelled" || b.date >= todayYmd()))
    .sort((a, b) => (a.date + a.start > b.date + b.start ? 1 : -1));
  const venueOf = (id: string) => state.venues.find((v) => v.id === id)!;
  return (
    <div className="space-y-3 px-4 pt-4">
      {list.length === 0 ? (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100">
          <EmptyState icon={<ClipboardList className="size-6" />} title="進行中の申込はありません" desc="「予約・出店申込」から新しく申し込めます" />
          <div className="px-4 pb-5">
            <Button variant="line" className="w-full" onClick={onNew}>
              申し込む
            </Button>
          </div>
        </div>
      ) : (
        list.map((b) => <StatusCard key={b.id} b={b} venue={venueOf(b.venueId)} highlight={b.id === highlight} onCancel={() => setCancelId(b.id)} />)
      )}
      <ConfirmDialog
        open={!!cancelId}
        title="この申込をキャンセルしますか？"
        message="キャンセルすると枠が解放され、元に戻せません。LINEにキャンセル通知が届きます。"
        confirmLabel="キャンセルする"
        danger
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) cancelBookingByMember(cancelId);
          toast({ kind: "info", title: "申込をキャンセルしました" });
        }}
      />
    </div>
  );
}

function StatusCard({ b, venue, highlight, onCancel }: { b: Booking; venue: Venue; highlight: boolean; onCancel: () => void }) {
  const steps = STATUS_FLOW.slice(0, 3);
  const idx = STATUS_FLOW.indexOf(b.status);
  const Icon = venue.kind === "market" ? Store : CalendarDays;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const root = el?.closest("[data-scroll-root]");
    if (highlight && el && root) root.scrollTop = Math.max(0, el.offsetTop - 64);
  }, [highlight]);
  return (
    <article ref={ref} className={cn("slide-up rounded-2xl bg-white p-4 shadow-sm ring-1", highlight ? "ring-2 ring-line" : "ring-slate-100")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Icon className="size-3.5" />
            {bookingKindLabel(venue)}・<span className="tabular font-mono">{b.bookingNo}</span>
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-slate-900">{venue.name}</p>
          <p className="tabular mt-0.5 text-xs text-slate-600">
            {formatShortDate(b.date)} {b.start}〜{b.end}・{b.optionLabel}
          </p>
        </div>
        <StatusBadge status={b.status} />
      </div>
      {b.status === "cancelled" ? (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">この申込はキャンセルされました</p>
      ) : (
        <ol className="mt-4 flex items-start">
          {steps.map((s, i) => {
            const done = idx >= i;
            const current = idx === i;
            return (
              <li key={s} className="relative flex flex-1 flex-col items-center">
                {i > 0 && <span className={cn("absolute top-3 right-1/2 h-0.5 w-full", idx >= i ? "bg-line" : "bg-slate-200")} />}
                <span
                  className={cn(
                    "relative z-[1] grid size-6 place-items-center rounded-full text-[11px] font-bold",
                    done ? "bg-line text-white" : "bg-slate-200 text-slate-500",
                    current && "ring-4 ring-line/20",
                  )}
                >
                  {done && !current ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("mt-1.5 text-[11px] font-semibold", done ? "text-slate-900" : "text-slate-400")}>{STATUS_LABEL[s]}</span>
              </li>
            );
          })}
        </ol>
      )}
      {b.status === "received" && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
          {b.fee > 0 ? `${yen(b.fee)}のお振込みをお願いします。入金確認後、LINEでお知らせします。` : "店舗で内容を確認中です。確定後LINEでお知らせします。"}
        </p>
      )}
      {b.status === "confirmed" && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-800">予約が確定しました。当日は会員証QRを受付でご提示ください。</p>
      )}
      {(b.status === "received" || b.status === "paid") && (
        <div className="mt-3 flex justify-end">
          <button onClick={onCancel} className="text-[11px] font-semibold text-slate-400 underline-offset-2 hover:text-rose-600 hover:underline">
            申込をキャンセル
          </button>
        </div>
      )}
    </article>
  );
}

function Step({ n, title, sub, error, children }: { n: number; title: string; sub?: string; error?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline gap-2">
        <span className="tabular grid size-5 place-items-center rounded-full bg-slate-900 text-[10px] font-bold text-white">{n}</span>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
      </div>
      {children}
      {error && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{error}</p>}
    </section>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
        {label}
        {required && <span className="rounded bg-rose-50 px-1 text-[9px] text-rose-600">必須</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-[11px] font-semibold text-rose-600">{error}</span>}
    </label>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex gap-3">
      <dt className="w-16 shrink-0 text-slate-400">{k}</dt>
      <dd className={cn("min-w-0 flex-1", strong ? "font-bold text-slate-900" : "text-slate-700")}>{v}</dd>
    </div>
  );
}

const inputCls = (err?: string) =>
  cn(
    "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-line focus:ring-2 focus:ring-line/20",
    err ? "border-rose-300" : "border-slate-200",
  );
