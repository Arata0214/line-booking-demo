import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LINE風 会員証・予約・スタンプ管理デモ｜LIFF & 運営管理コンソール",
  description:
    "LINEミニアプリ（LIFF）を想定した会員証・QRコード・スタンプカード・イベント出店／店舗予約と、運営者向け管理コンソール（予約ステータス管理・会員管理・監査ログ・CSV出力）を体験できる自主制作デモです。データはすべてブラウザ内に保存されるダミーデータです。",
  applicationName: "line-booking-demo",
};

export const viewport: Viewport = {
  themeColor: "#06C755",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
