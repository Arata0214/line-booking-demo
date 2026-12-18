"use client";

import { useState } from "react";
import { FlaskConical, LayoutDashboard, Leaf, RotateCcw, Smartphone } from "lucide-react";
import { resetDemo, setCurrentMember, useAppState } from "@/lib/store";
import { ConfirmDialog, ToastProvider, cn, useToast } from "./ui";
import MemberApp from "./member/MemberApp";
import AdminConsole from "./admin/AdminConsole";

type Mode = "member" | "admin";

export default function DemoApp() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}

function Shell() {
  const state = useAppState();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("member");
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-3 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-line text-white shadow-sm shadow-emerald-600/30 sm:size-9">
              <Leaf className="size-[18px]" strokeWidth={2.4} />
            </span>
            <div className="hidden min-w-0 md:block">
              <p className="truncate text-sm leading-tight font-bold text-slate-900">会員証・予約・スタンプ管理</p>
              <p className="truncate text-[11px] text-slate-500">LIFF & 運営管理コンソール デモ</p>
            </div>
          </div>

          <div className="mx-auto flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="表示モード">
            {(
              [
                { id: "member", label: "LINE会員アプリ", short: "会員アプリ", icon: Smartphone },
                { id: "admin", label: "運営者管理コンソール", short: "管理画面", icon: LayoutDashboard },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-4 sm:text-[13px]",
                    active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
                  )}
                >
                  <Icon className={cn("size-4", active && m.id === "member" && "text-line")} />
                  <span className="sm:hidden">{m.short}</span>
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="hidden items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-500 xl:flex"
              title="データはこのブラウザの localStorage にのみ保存されます。実在の人物・店舗とは関係ありません。"
            >
              <FlaskConical className="size-3.5" />
              デモ環境（ブラウザ内保存・ダミーデータ）
            </span>
            <span
              className="flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2 py-1 text-[10px] font-semibold text-slate-500 xl:hidden"
              title="デモ環境（ブラウザ内保存・ダミーデータ）"
            >
              <FlaskConical className="size-3" />
              DEMO
            </span>
            <button
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              title="デモデータ初期化"
            >
              <RotateCcw className="size-4" />
              <span className="hidden sm:inline">デモデータ初期化</span>
            </button>
          </div>
        </div>
      </header>

      {state === null ? (
        <LoadingSkeleton />
      ) : mode === "member" ? (
        <MemberApp key={state.seededAt} state={state} />
      ) : (
        <AdminConsole
          key={state.seededAt}
          state={state}
          onOpenInApp={(id) => {
            setCurrentMember(id);
            setMode("member");
            toast({ kind: "info", title: "会員アプリの表示会員を切り替えました" });
          }}
        />
      )}

      <ConfirmDialog
        open={confirmReset}
        title="デモデータを初期化しますか？"
        message={
          <>
            予約・会員・スタンプ・通知・操作履歴・フォームの下書きなど、このブラウザに保存されたすべての変更を破棄し、初期のダミーデータに戻します。
            <br />
            この操作は元に戻せません。
          </>
        }
        confirmLabel="初期化する"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemo();
          toast({ kind: "success", title: "デモデータを初期化しました" });
        }}
      />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl justify-center px-4 py-10" aria-busy="true" aria-label="読み込み中">
      <div className="h-[600px] w-full max-w-[390px] animate-pulse rounded-[44px] bg-slate-200/70" />
    </div>
  );
}
