import type {
  AppState,
  AuditLog,
  Booking,
  BookingStatus,
  LineMessage,
  Member,
  Reward,
  Venue,
} from "./types";
import { addDays, addYears, isoAt, todayYmd, parseYmd, toMinutes, fromMinutes } from "./date";
import { messageFor } from "./messages";

export const STATE_VERSION = 3;
export const STAMP_GOAL = 20;
export const REWARD_TITLE = "ドリンク1杯 or 出店料500円引き 無料特典チケット";

export const VENUES: Venue[] = [
  {
    id: "v-komorebi",
    name: "こもれびマルシェ 代々木けやき並木",
    shortName: "こもれびマルシェ",
    kind: "market",
    area: "東京都渋谷区",
    address: "東京都渋谷区神南2丁目 けやき並木特設会場",
    description:
      "毎週土日開催の手しごと・ファーマーズマルシェ。ハンドメイド雑貨や焼き菓子、地元野菜の出店を募集しています。",
    openWeekdays: [0, 6],
    frames: [
      { id: "full", label: "終日出店", start: "10:00", end: "16:00", fee: 4500 },
      { id: "am", label: "午前出店", start: "10:00", end: "13:00", fee: 2800 },
      { id: "pm", label: "午後出店", start: "13:00", end: "16:00", fee: 2800 },
    ],
    capacity: 24,
    color: "#06C755",
  },
  {
    id: "v-minato",
    name: "みなとまち ナイトマルシェ",
    shortName: "ナイトマルシェ",
    kind: "market",
    area: "神奈川県横浜市",
    address: "神奈川県横浜市中区海岸通1丁目 象の鼻テラス前広場",
    description:
      "金・土の夜に開催する港のナイトマーケット。キッチンカー・ドリンク・雑貨の出店ブースを受付中。",
    openWeekdays: [5, 6],
    frames: [
      { id: "night", label: "ナイト枠", start: "17:00", end: "21:00", fee: 3800 },
      { id: "twilight", label: "トワイライト枠", start: "16:00", end: "19:00", fee: 2500 },
    ],
    capacity: 16,
    color: "#2F6FE4",
  },
  {
    id: "v-cafe",
    name: "喫茶 こもれび 吉祥寺本店",
    shortName: "喫茶こもれび",
    kind: "cafe",
    area: "東京都武蔵野市",
    address: "東京都武蔵野市吉祥寺本町2-14-7 1F",
    description: "自家焙煎珈琲と季節のタルトのお店。窓際のソファ席・テーブル席をご予約いただけます。",
    openWeekdays: [0, 1, 3, 4, 5, 6],
    open: "10:00",
    close: "18:00",
    menus: [
      { id: "seat", label: "お席のみ予約", minutes: 60, price: 0 },
      { id: "cake", label: "季節のタルトセット", minutes: 60, price: 1350 },
      { id: "afternoon", label: "アフタヌーンティー", minutes: 90, price: 3200 },
    ],
    capacity: 4,
    color: "#C2772D",
  },
  {
    id: "v-salon",
    name: "hair & spa SOIRÉE 表参道",
    shortName: "SOIRÉE 表参道",
    kind: "salon",
    area: "東京都港区",
    address: "東京都港区北青山3-9-12 アオヤマテラス3F",
    description: "完全予約制のプライベートサロン。カット・カラー・ヘッドスパを15分単位でご予約いただけます。",
    openWeekdays: [0, 1, 3, 4, 5, 6],
    open: "10:00",
    close: "19:00",
    menus: [
      { id: "cut", label: "カット", minutes: 60, price: 6600 },
      { id: "cutcolor", label: "カット＋カラー", minutes: 120, price: 13200 },
      { id: "spa", label: "ヘッドスパ 45分", minutes: 45, price: 5500 },
      { id: "treatment", label: "髪質改善トリートメント", minutes: 90, price: 9900 },
    ],
    capacity: 2,
    color: "#9B5DE5",
  },
];

const NAMES: [string, string][] = [
  ["佐藤 美咲", "サトウ ミサキ"],
  ["鈴木 健太", "スズキ ケンタ"],
  ["高橋 陽菜", "タカハシ ヒナ"],
  ["田中 大輔", "タナカ ダイスケ"],
  ["伊藤 さくら", "イトウ サクラ"],
  ["渡辺 翔太", "ワタナベ ショウタ"],
  ["山本 優子", "ヤマモト ユウコ"],
  ["中村 蓮", "ナカムラ レン"],
  ["小林 真由", "コバヤシ マユ"],
  ["加藤 拓海", "カトウ タクミ"],
  ["吉田 結衣", "ヨシダ ユイ"],
  ["山田 悠真", "ヤマダ ユウマ"],
  ["佐々木 彩", "ササキ アヤ"],
  ["山口 隼人", "ヤマグチ ハヤト"],
  ["松本 千尋", "マツモト チヒロ"],
  ["井上 和也", "イノウエ カズヤ"],
  ["木村 菜々子", "キムラ ナナコ"],
  ["林 慎也", "ハヤシ シンヤ"],
  ["斎藤 芽依", "サイトウ メイ"],
  ["清水 亮介", "シミズ リョウスケ"],
  ["山崎 杏奈", "ヤマザキ アンナ"],
  ["森 康平", "モリ コウヘイ"],
  ["池田 栞", "イケダ シオリ"],
  ["橋本 直樹", "ハシモト ナオキ"],
  ["阿部 遥", "アベ ハルカ"],
  ["石川 智也", "イシカワ トモヤ"],
  ["前田 紗希", "マエダ サキ"],
  ["藤田 圭吾", "フジタ ケイゴ"],
  ["小川 みのり", "オガワ ミノリ"],
  ["岡田 修平", "オカダ シュウヘイ"],
  ["後藤 葵", "ゴトウ アオイ"],
  ["長谷川 純", "ハセガワ ジュン"],
  ["村上 莉子", "ムラカミ リコ"],
  ["近藤 誠", "コンドウ マコト"],
  ["石井 花音", "イシイ カノン"],
  ["坂本 大和", "サカモト ヤマト"],
  ["遠藤 美穂", "エンドウ ミホ"],
  ["青木 海斗", "アオキ カイト"],
];

const SHOPS = [
  ["手織り工房 つむぎ", "ハンドメイド雑貨"],
  ["焼き菓子 ことり舎", "焼き菓子・パン"],
  ["あおぞら農園", "野菜・果物"],
  ["珈琲 ひだまり", "ドリンク"],
  ["革小物 nuno", "ハンドメイド雑貨"],
  ["キッチンカー ポルコ", "フード"],
  ["花屋 いろは", "花・植物"],
  ["陶器 うつわ月", "器・陶芸"],
  ["古本 よみびと", "古本・古道具"],
  ["スパイスカレー 灯", "フード"],
];

/** 決定的な疑似乱数（シード固定） */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function bookingNo(date: string, seq: number): string {
  return `R${date.replace(/-/g, "").slice(2)}-${String(seq).padStart(3, "0")}`;
}

/** 日付から逆算した、その日付時点で開催中の日（会場の開催曜日）を探す */
function nearestOpenDay(venue: Venue, ymd: string, dir: 1 | -1): string {
  let d = ymd;
  for (let i = 0; i < 8; i++) {
    if (venue.openWeekdays.includes(parseYmd(d).getDay())) return d;
    d = addDays(d, dir);
  }
  return ymd;
}

const STATUS_ORDER: BookingStatus[] = ["received", "paid", "confirmed", "completed"];

export function createSeedState(): AppState {
  const today = todayYmd();
  const r = rng(20260601);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];

  // ---- 会員 ----
  const members: Member[] = NAMES.map(([name, kana], i) => {
    let lastAgo = Math.floor(r() * 400);
    if (i === 0) lastAgo = 12;
    if (i === 1) lastAgo = 345; // 期限間近
    if (i === 2) lastAgo = 390; // 失効
    if (i === 3) lastAgo = 352;
    const lastVisitAt = addDays(today, -lastAgo);
    const joinedAt = addDays(lastVisitAt, -Math.floor(60 + r() * 700));
    const stamps = i === 0 ? 17 : Math.floor(r() * 20);
    const visits = stamps + Math.floor(r() * 3) * 20 + 1;
    const user = kana.split(" ")[1].toLowerCase();
    return {
      id: `m${String(i + 1).padStart(3, "0")}`,
      memberNo: `KM-${String(10284100 + i * 37 + Math.floor(r() * 30))}`,
      name,
      kana,
      phone: `0${pick(["80", "90", "70"])}-${String(1000 + Math.floor(r() * 8999))}-${String(
        1000 + Math.floor(r() * 8999),
      )}`,
      email: `${romanize(kana)}${i + 3}@example.jp`.replace(/\s/g, "") || `${user}@example.jp`,
      joinedAt,
      lastVisitAt,
      expiresAt: addYears(lastVisitAt, 1),
      stamps,
      totalVisits: visits,
      lastReadAt: isoAt(addDays(today, -3), "12:00"),
    };
  });

  // ---- 予約 ----
  const bookings: Booking[] = [];
  let seq = 1;
  const push = (
    member: Member,
    venue: Venue,
    date: string,
    status: BookingStatus,
    optIndex?: number,
    startOverride?: string,
  ) => {
    let start: string, end: string, optionId: string, optionLabel: string, fee: number;
    let shopName: string | undefined;
    let category: string | undefined;
    let needPower: boolean | undefined;
    if (venue.frames) {
      const f = venue.frames[optIndex ?? Math.floor(r() * venue.frames.length)];
      start = f.start;
      end = f.end;
      optionId = f.id;
      optionLabel = f.label;
      fee = f.fee;
      const shop = pick(SHOPS);
      shopName = shop[0];
      category = shop[1];
      needPower = r() > 0.6;
    } else {
      const menus = venue.menus!;
      const m = menus[optIndex ?? Math.floor(r() * menus.length)];
      const open = toMinutes(venue.open!);
      const close = toMinutes(venue.close!);
      const slots = (close - open - m.minutes) / 15;
      const s = startOverride
        ? toMinutes(startOverride)
        : open + Math.floor(r() * (slots + 1)) * 15;
      start = fromMinutes(s);
      end = fromMinutes(s + m.minutes);
      optionId = m.id;
      optionLabel = m.label;
      fee = m.price;
    }
    const createdDaysBefore = 3 + Math.floor(r() * 20);
    const createdAt = isoAt(
      addDays(date, -createdDaysBefore) > today ? today : addDays(date, -createdDaysBefore),
      fromMinutes(9 * 60 + Math.floor(r() * 48) * 15),
    );
    const b: Booking = {
      id: `b${String(seq).padStart(4, "0")}`,
      bookingNo: bookingNo(createdAt.slice(0, 10), seq),
      memberId: member.id,
      venueId: venue.id,
      date,
      start,
      end,
      optionId,
      optionLabel,
      people: venue.kind === "market" ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3),
      shopName,
      category,
      needPower,
      note: r() > 0.75 ? pick(["テント持参します", "車での搬入予定です", "窓際の席希望", "子連れです", "アレルギー（ナッツ）あり"]) : "",
      fee,
      status,
      createdAt,
      updatedAt: createdAt,
      contactName: member.name,
      contactPhone: member.phone,
      stampGranted: status === "completed",
    };
    seq++;
    bookings.push(b);
    return b;
  };

  const me = members[0];
  // ログイン会員の履歴
  push(me, VENUES[2], nearestOpenDay(VENUES[2], addDays(today, -96), -1), "completed", 1, "14:00");
  push(me, VENUES[0], nearestOpenDay(VENUES[0], addDays(today, -61), -1), "completed", 0);
  push(me, VENUES[3], nearestOpenDay(VENUES[3], addDays(today, -33), -1), "completed", 2, "11:30");
  push(me, VENUES[2], nearestOpenDay(VENUES[2], addDays(today, -12), -1), "completed", 0, "15:00");
  push(me, VENUES[3], nearestOpenDay(VENUES[3], addDays(today, 6), 1), "paid", 0, "13:15");
  push(me, VENUES[0], nearestOpenDay(VENUES[0], addDays(today, 9), 1), "received", 0);

  // その他会員
  for (let i = 0; i < 74; i++) {
    const m = members[1 + Math.floor(r() * (members.length - 1))];
    const v = VENUES[Math.floor(r() * VENUES.length)];
    const offset = Math.floor(r() * 75) - 45;
    const date = nearestOpenDay(v, addDays(today, offset), 1);
    let status: BookingStatus;
    if (date < today) status = r() > 0.1 ? "completed" : "cancelled";
    else if (date === today) status = r() > 0.5 ? "confirmed" : "paid";
    else {
      const x = r();
      status = x < 0.38 ? "received" : x < 0.62 ? "paid" : x < 0.95 ? "confirmed" : "cancelled";
    }
    push(m, v, date, status);
  }
  bookings.sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1));

  // ---- 特典 ----
  const rewards: Reward[] = [
    {
      id: "rw-001",
      memberId: me.id,
      title: REWARD_TITLE,
      issuedAt: isoAt(addDays(today, -61), "16:05"),
      expiresAt: addDays(addDays(today, -61), 180),
      usedAt: isoAt(addDays(today, -33), "11:40"),
    },
    {
      id: "rw-002",
      memberId: me.id,
      title: REWARD_TITLE,
      issuedAt: isoAt(addDays(today, -12), "15:52"),
      expiresAt: addDays(addDays(today, -12), 180),
      usedAt: null,
    },
  ];
  members.slice(1).forEach((m, i) => {
    if (m.totalVisits >= 20 && i % 2 === 0) {
      const issued = addDays(m.lastVisitAt, -Math.floor(r() * 90));
      rewards.push({
        id: `rw-${String(100 + i)}`,
        memberId: m.id,
        title: REWARD_TITLE,
        issuedAt: isoAt(issued, "15:00"),
        expiresAt: addDays(issued, 180),
        usedAt: r() > 0.4 ? isoAt(addDays(issued, Math.floor(r() * 30)), "13:20") : null,
      });
    }
  });

  // ---- LINE通知ログ ----
  const venueById = Object.fromEntries(VENUES.map((v) => [v.id, v]));
  const messages: LineMessage[] = [];
  let mid = 1;
  for (const b of bookings) {
    const v = venueById[b.venueId];
    const stages: BookingStatus[] =
      b.status === "cancelled"
        ? ["received", "cancelled"]
        : STATUS_ORDER.slice(0, STATUS_ORDER.indexOf(b.status) + 1);
    stages.forEach((st, idx) => {
      let at = b.createdAt;
      if (idx > 0) {
        const t = new Date(b.createdAt);
        t.setHours(t.getHours() + idx * 26 + 3);
        at = t.toISOString();
        if (st === "completed") at = isoAt(b.date, b.end);
        if (st === "confirmed" && at > isoAt(b.date, b.start)) at = isoAt(addDays(b.date, -1), "18:00");
      }
      if (at > new Date().toISOString()) return;
      const msg = messageFor(st, b, v);
      messages.push({ id: `msg${mid++}`, memberId: b.memberId, at, ...msg });
    });
  }
  for (const rw of rewards) {
    messages.push({
      id: `msg${mid++}`,
      memberId: rw.memberId,
      at: rw.issuedAt,
      kind: "reward",
      title: "🎉 スタンプ20個達成！特典チケットを発行しました",
      body: `いつもご利用ありがとうございます。「${rw.title}」をお届けしました。会員証タブからご利用いただけます。`,
    });
    if (rw.usedAt) {
      messages.push({
        id: `msg${mid++}`,
        memberId: rw.memberId,
        at: rw.usedAt,
        kind: "reward_used",
        title: "特典チケットをご利用いただきました",
        body: "またのご来店をお待ちしております。",
      });
    }
  }
  messages.sort((a, b) => (a.at < b.at ? -1 : 1));

  // ---- 監査ログ（初期サンプル） ----
  const audits: AuditLog[] = [
    {
      id: "au-003",
      at: isoAt(addDays(today, -2), "10:14"),
      operator: "運営 高木",
      action: "スタンプ数補正",
      target: `${members[5].name}（${members[5].memberNo}）`,
      field: "スタンプ数",
      before: String(Math.max(0, members[5].stamps - 1)),
      after: String(members[5].stamps),
      note: "店頭での押印漏れのため手動付与",
    },
    {
      id: "au-002",
      at: isoAt(addDays(today, -5), "17:42"),
      operator: "運営 高木",
      action: "有効期限補正",
      target: `${members[8].name}（${members[8].memberNo}）`,
      field: "有効期限",
      before: addDays(members[8].expiresAt, -30),
      after: members[8].expiresAt,
      note: "システム障害期間分の延長対応",
    },
    {
      id: "au-001",
      at: isoAt(addDays(today, -9), "09:05"),
      operator: "運営 小野",
      action: "ステータス変更",
      target: `予約 ${bookings[bookings.length - 1].bookingNo}`,
      field: "ステータス",
      before: "受付中",
      after: "入金確認済",
    },
  ];

  return {
    version: STATE_VERSION,
    seededAt: new Date().toISOString(),
    members,
    venues: VENUES,
    bookings,
    rewards,
    messages,
    audits,
    currentMemberId: me.id,
  };
}

const KANA_MAP: Record<string, string> = {
  ア: "a", イ: "i", ウ: "u", エ: "e", オ: "o", カ: "ka", キ: "ki", ク: "ku", ケ: "ke", コ: "ko",
  サ: "sa", シ: "shi", ス: "su", セ: "se", ソ: "so", タ: "ta", チ: "chi", ツ: "tsu", テ: "te", ト: "to",
  ナ: "na", ニ: "ni", ヌ: "nu", ネ: "ne", ノ: "no", ハ: "ha", ヒ: "hi", フ: "fu", ヘ: "he", ホ: "ho",
  マ: "ma", ミ: "mi", ム: "mu", メ: "me", モ: "mo", ヤ: "ya", ユ: "yu", ヨ: "yo",
  ラ: "ra", リ: "ri", ル: "ru", レ: "re", ロ: "ro", ワ: "wa", ン: "n",
  ガ: "ga", ギ: "gi", グ: "gu", ゲ: "ge", ゴ: "go", ザ: "za", ジ: "ji", ズ: "zu", ゼ: "ze", ゾ: "zo",
  ダ: "da", デ: "de", ド: "do", バ: "ba", ビ: "bi", ブ: "bu", ベ: "be", ボ: "bo",
  パ: "pa", ピ: "pi", プ: "pu", ペ: "pe", ポ: "po",
};

function romanize(kana: string): string {
  const given = kana.split(" ")[1] ?? kana;
  let out = "";
  for (let i = 0; i < given.length; i++) {
    const c = given[i];
    const next = given[i + 1];
    if (c === "ッ" && next) {
      out += (KANA_MAP[next] ?? "")[0] ?? "";
      continue;
    }
    if ((next === "ャ" || next === "ュ" || next === "ョ") && KANA_MAP[c]) {
      const base = KANA_MAP[c];
      const y = next === "ャ" ? "a" : next === "ュ" ? "u" : "o";
      out += base.endsWith("hi") || base.endsWith("ji") || base.endsWith("chi")
        ? base.slice(0, -1) + y
        : base.slice(0, -1) + "y" + y;
      i++;
      continue;
    }
    if (c === "ウ" && /o$/.test(out)) continue; // ユウコ → yuko
    out += KANA_MAP[c] ?? "";
  }
  return out;
}
