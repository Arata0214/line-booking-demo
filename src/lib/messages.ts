import type { Booking, BookingStatus, MessageKind, Venue } from "./types";
import { formatShortDate, yen } from "./date";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  received: "受付中",
  paid: "入金確認済",
  confirmed: "確定",
  completed: "利用完了",
  cancelled: "キャンセル",
};

export const STATUS_FLOW: BookingStatus[] = ["received", "paid", "confirmed", "completed"];

export function nextStatus(s: BookingStatus): BookingStatus | null {
  const i = STATUS_FLOW.indexOf(s);
  if (i < 0 || i >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[i + 1];
}

export function bookingKindLabel(v: Venue): string {
  return v.kind === "market" ? "出店申込" : "来店予約";
}

export function messageFor(
  status: BookingStatus,
  b: Booking,
  v: Venue,
): { kind: MessageKind; title: string; body: string } {
  const when = `${formatShortDate(b.date)} ${b.start}〜${b.end}`;
  const what = `${v.shortName}／${b.optionLabel}`;
  switch (status) {
    case "received":
      return {
        kind: "received",
        title: `${bookingKindLabel(v)}を受け付けました`,
        body: `受付番号：${b.bookingNo}\n${what}\n${when}\n${
          b.fee > 0 ? `お支払い金額：${yen(b.fee)}\n入金確認後に予約が確定します。` : "店舗確認後に予約が確定します。"
        }`,
      };
    case "paid":
      return {
        kind: "paid",
        title: "ご入金を確認しました",
        body: `受付番号：${b.bookingNo}\n${b.fee > 0 ? `${yen(b.fee)}のご入金を確認しました。` : "事前確認が完了しました。"}\n運営にて最終確認のうえ確定のご連絡をいたします。`,
      };
    case "confirmed":
      return {
        kind: "confirmed",
        title: "✅ ご予約が確定しました",
        body: `${what}\n${when}\n当日は会員証のQRコードを受付でご提示ください。`,
      };
    case "completed":
      return {
        kind: "completed",
        title: "ご利用ありがとうございました",
        body: `${what}のご利用を確認しました。\nスタンプを1個押印し、会員有効期限を1年間延長しました。`,
      };
    case "cancelled":
      return {
        kind: "cancelled",
        title: "予約をキャンセルしました",
        body: `受付番号：${b.bookingNo}\n${what}\n${when}`,
      };
  }
}
