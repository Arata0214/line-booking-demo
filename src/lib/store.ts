
import { useSyncExternalStore } from "react";
import type { AppState, AuditLog, Booking, BookingStatus, LineMessage, Member, Reward } from "./types";
import { createSeedState, REWARD_TITLE, STAMP_GOAL, STATE_VERSION, bookingNo } from "./seed";
import { addDays, addYears, nowIso, todayYmd } from "./date";
import { messageFor, STATUS_LABEL } from "./messages";

const STORAGE_KEY = "lbd:state";
export const DRAFT_KEY_PREFIX = "lbd:draft:";
export const ADMIN_OPERATOR = "運営 管理者（デモ）";
const SYSTEM_OPERATOR = "システム（自動連動）";

let state: AppState | null = null;
const listeners = new Set<() => void>();

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch {
    // 破損データは初期化
  }
  const seeded = createSeedState();
  persist(seeded);
  return seeded;
}

function persist(s: AppState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // 容量超過などは無視（デモ）
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function getSnapshot(): AppState {
  if (!state) state = load();
  return state;
}

function getServerSnapshot(): AppState | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** SSR中は null、クライアントでは localStorage から復元した状態を返す */
export function useAppState(): AppState | null {
  return useSyncExternalStore<AppState | null>(subscribe, getSnapshot, getServerSnapshot);
}

function commit(next: AppState) {
  state = next;
  persist(next);
  emit();
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function audit(partial: Omit<AuditLog, "id" | "at">): AuditLog {
  return { id: uid("au"), at: nowIso(), ...partial };
}

function msg(memberId: string, m: Omit<LineMessage, "id" | "memberId" | "at">, at = nowIso()): LineMessage {
  return { id: uid("msg"), memberId, at, ...m };
}

const memberLabel = (m: Member) => `${m.name}（${m.memberNo}）`;

export interface VisitResult {
  state: AppState;
  rewardIssued: boolean;
  member: Member;
}

/** 来店・利用1回分の連動処理：スタンプ+1、最終利用日更新、有効期限1年延長、20個で特典発行 */
function applyVisit(s: AppState, memberId: string, useDate: string, source: string): VisitResult {
  const before = s.members.find((m) => m.id === memberId)!;
  const lastVisitAt = useDate > before.lastVisitAt ? useDate : before.lastVisitAt;
  let stamps = before.stamps + 1;
  let rewardIssued = false;
  const rewards = [...s.rewards];
  const messages = [...s.messages];
  const audits = [...s.audits];

  if (stamps >= STAMP_GOAL) {
    stamps -= STAMP_GOAL;
    rewardIssued = true;
    const reward: Reward = {
      id: uid("rw"),
      memberId,
      title: REWARD_TITLE,
      issuedAt: nowIso(),
      expiresAt: addDays(todayYmd(), 180),
      usedAt: null,
    };
    rewards.unshift(reward);
  }
  const after: Member = {
    ...before,
    stamps,
    totalVisits: before.totalVisits + 1,
    lastVisitAt,
    expiresAt: addYears(lastVisitAt, 1),
  };

  audits.unshift(
    audit({
      operator: SYSTEM_OPERATOR,
      action: `スタンプ付与（${source}）`,
      target: memberLabel(before),
      field: "スタンプ数",
      before: String(before.stamps),
      after: rewardIssued ? `${stamps}（20個達成→特典発行）` : String(stamps),
    }),
  );
  if (after.expiresAt !== before.expiresAt) {
    audits.unshift(
      audit({
        operator: SYSTEM_OPERATOR,
        action: "有効期限 自動延長",
        target: memberLabel(before),
        field: "有効期限",
        before: before.expiresAt,
        after: after.expiresAt,
        note: `最終利用日 ${lastVisitAt} から1年間`,
      }),
    );
  }
  if (rewardIssued) {
    messages.push(
      msg(memberId, {
        kind: "reward",
        title: "🎉 スタンプ20個達成！特典チケットを発行しました",
        body: `いつもご利用ありがとうございます。「${REWARD_TITLE}」をお届けしました。会員証タブからご利用いただけます。`,
      }),
    );
  }

  return {
    state: {
      ...s,
      members: s.members.map((m) => (m.id === memberId ? after : m)),
      rewards,
      messages,
      audits,
    },
    rewardIssued,
    member: after,
  };
}

// ================= アクション =================

export function resetDemo() {
  Object.keys(window.localStorage)
    .filter((k) => k.startsWith(DRAFT_KEY_PREFIX))
    .forEach((k) => window.localStorage.removeItem(k));
  commit(createSeedState());
}

export function setCurrentMember(id: string) {
  const s = getSnapshot();
  commit({ ...s, currentMemberId: id });
}

export function markMessagesRead(memberId: string) {
  const s = getSnapshot();
  commit({
    ...s,
    members: s.members.map((m) => (m.id === memberId ? { ...m, lastReadAt: nowIso() } : m)),
  });
}

export type NewBookingInput = Omit<
  Booking,
  "id" | "bookingNo" | "status" | "createdAt" | "updatedAt" | "stampGranted"
>;

export function createBooking(input: NewBookingInput): Booking {
  const s = getSnapshot();
  const seq = s.bookings.length + 1;
  const now = nowIso();
  const b: Booking = {
    ...input,
    id: uid("b"),
    bookingNo: bookingNo(todayYmd(), seq),
    status: "received",
    createdAt: now,
    updatedAt: now,
  };
  const venue = s.venues.find((v) => v.id === b.venueId)!;
  commit({
    ...s,
    bookings: [b, ...s.bookings],
    messages: [...s.messages, msg(b.memberId, messageFor("received", b, venue))],
  });
  return b;
}

export function cancelBookingByMember(id: string) {
  const s = getSnapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b) return;
  const venue = s.venues.find((v) => v.id === b.venueId)!;
  const member = s.members.find((m) => m.id === b.memberId)!;
  const updated: Booking = { ...b, status: "cancelled", updatedAt: nowIso() };
  commit({
    ...s,
    bookings: s.bookings.map((x) => (x.id === id ? updated : x)),
    messages: [...s.messages, msg(b.memberId, messageFor("cancelled", updated, venue))],
    audits: [
      audit({
        operator: `会員本人（${member.name}）`,
        action: "予約キャンセル",
        target: `予約 ${b.bookingNo}`,
        field: "ステータス",
        before: STATUS_LABEL[b.status],
        after: STATUS_LABEL.cancelled,
      }),
      ...s.audits,
    ],
  });
}

export function setBookingStatus(
  id: string,
  status: BookingStatus,
): { rewardIssued: boolean; stamped: boolean; member?: Member } {
  let s = getSnapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || b.status === status) return { rewardIssued: false, stamped: false };
  const venue = s.venues.find((v) => v.id === b.venueId)!;
  const willStamp = status === "completed" && !b.stampGranted;
  const updated: Booking = {
    ...b,
    status,
    updatedAt: nowIso(),
    stampGranted: b.stampGranted || willStamp,
  };
  s = {
    ...s,
    bookings: s.bookings.map((x) => (x.id === id ? updated : x)),
    messages: [...s.messages, msg(b.memberId, messageFor(status, updated, venue))],
    audits: [
      audit({
        operator: ADMIN_OPERATOR,
        action: "ステータス変更",
        target: `予約 ${b.bookingNo}`,
        field: "ステータス",
        before: STATUS_LABEL[b.status],
        after: STATUS_LABEL[status],
      }),
      ...s.audits,
    ],
  };
  if (willStamp) {
    const today = todayYmd();
    const useDate = b.date < today ? b.date : today;
    const r = applyVisit(s, b.memberId, useDate, `予約 ${b.bookingNo} 利用完了`);
    commit(r.state);
    return { rewardIssued: r.rewardIssued, stamped: true, member: r.member };
  }
  commit(s);
  return { rewardIssued: false, stamped: false };
}

/** 会員アプリ：店頭QRチェックイン（デモ） */
export function selfCheckIn(memberId: string): { rewardIssued: boolean; member: Member } {
  const s = getSnapshot();
  const r = applyVisit(s, memberId, todayYmd(), "店頭チェックイン");
  r.state.messages.push(
    msg(memberId, {
      kind: "stamp",
      title: "スタンプを1個押印しました",
      body: `店頭チェックインありがとうございます。現在のスタンプ：${r.member.stamps}／${STAMP_GOAL}個\n会員有効期限が ${r.member.expiresAt} まで延長されました。`,
    }),
  );
  commit(r.state);
  return { rewardIssued: r.rewardIssued, member: r.member };
}

export function redeemReward(rewardId: string) {
  const s = getSnapshot();
  const rw = s.rewards.find((r) => r.id === rewardId);
  if (!rw || rw.usedAt) return;
  const member = s.members.find((m) => m.id === rw.memberId)!;
  commit({
    ...s,
    rewards: s.rewards.map((r) => (r.id === rewardId ? { ...r, usedAt: nowIso() } : r)),
    messages: [
      ...s.messages,
      msg(rw.memberId, {
        kind: "reward_used",
        title: "特典チケットをご利用いただきました",
        body: `「${rw.title}」の利用を受け付けました。またのご来店をお待ちしております。`,
      }),
    ],
    audits: [
      audit({
        operator: `会員本人（${member.name}）`,
        action: "特典チケット利用",
        target: memberLabel(member),
        field: "特典",
        before: "未使用",
        after: "利用済",
      }),
      ...s.audits,
    ],
  });
}

export function updateMemberByAdmin(
  memberId: string,
  patch: { stamps: number; expiresAt: string },
  note: string,
): number {
  const s = getSnapshot();
  const before = s.members.find((m) => m.id === memberId);
  if (!before) return 0;
  const logs: AuditLog[] = [];
  if (patch.stamps !== before.stamps) {
    logs.push(
      audit({
        operator: ADMIN_OPERATOR,
        action: "スタンプ数補正",
        target: memberLabel(before),
        field: "スタンプ数",
        before: String(before.stamps),
        after: String(patch.stamps),
        note: note || undefined,
      }),
    );
  }
  if (patch.expiresAt !== before.expiresAt) {
    logs.push(
      audit({
        operator: ADMIN_OPERATOR,
        action: "有効期限補正",
        target: memberLabel(before),
        field: "有効期限",
        before: before.expiresAt,
        after: patch.expiresAt,
        note: note || undefined,
      }),
    );
  }
  if (logs.length === 0) return 0;
  commit({
    ...s,
    members: s.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    audits: [...logs.reverse(), ...s.audits],
  });
  return logs.length;
}
