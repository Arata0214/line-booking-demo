export type BookingStatus =
  | "received"
  | "paid"
  | "confirmed"
  | "completed"
  | "cancelled";

export type VenueKind = "market" | "cafe" | "salon";

export interface SlotFrame {
  id: string;
  label: string;
  start: string; // HH:mm
  end: string; // HH:mm
  fee: number;
}

export interface MenuItem {
  id: string;
  label: string;
  minutes: number;
  price: number;
}

export interface Venue {
  id: string;
  name: string;
  shortName: string;
  kind: VenueKind;
  area: string;
  address: string;
  description: string;
  /** 0=日 ... 6=土 */
  openWeekdays: number[];
  /** 枠選択方式（マルシェ出店） */
  frames?: SlotFrame[];
  /** 15分刻み方式（店舗予約） */
  open?: string;
  close?: string;
  menus?: MenuItem[];
  /** 同時受付可能数（出店ブース数／席・スタッフ数） */
  capacity: number;
  color: string;
}

export interface Member {
  id: string;
  memberNo: string;
  name: string;
  kana: string;
  phone: string;
  email: string;
  joinedAt: string; // YYYY-MM-DD
  lastVisitAt: string; // YYYY-MM-DD
  expiresAt: string; // YYYY-MM-DD
  stamps: number;
  totalVisits: number;
  lastReadAt: string; // ISO
}

export interface Booking {
  id: string;
  bookingNo: string;
  memberId: string;
  venueId: string;
  date: string; // YYYY-MM-DD
  start: string;
  end: string;
  /** 枠ID or メニューID */
  optionId: string;
  optionLabel: string;
  people: number;
  shopName?: string;
  category?: string;
  needPower?: boolean;
  note: string;
  fee: number;
  status: BookingStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  contactName: string;
  contactPhone: string;
  /** 利用完了によるスタンプ付与済みか（二重付与防止） */
  stampGranted?: boolean;
}

export interface Reward {
  id: string;
  memberId: string;
  title: string;
  issuedAt: string; // ISO
  expiresAt: string; // YYYY-MM-DD
  usedAt: string | null;
}

export type MessageKind =
  | "received"
  | "paid"
  | "confirmed"
  | "completed"
  | "reward"
  | "reward_used"
  | "stamp"
  | "cancelled"
  | "info";

export interface LineMessage {
  id: string;
  memberId: string;
  at: string; // ISO
  kind: MessageKind;
  title: string;
  body: string;
}

export interface AuditLog {
  id: string;
  at: string; // ISO
  operator: string;
  action: string;
  target: string;
  field: string;
  before: string;
  after: string;
  note?: string;
}

export interface AppState {
  version: number;
  seededAt: string;
  members: Member[];
  venues: Venue[];
  bookings: Booking[];
  rewards: Reward[];
  messages: LineMessage[];
  audits: AuditLog[];
  /** 会員アプリでログイン中として表示する会員 */
  currentMemberId: string;
}
