"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

/** qrcode ライブラリでモジュール行列を生成し、自前でSVG描画する */
export default function QrCode({ value, size = 168 }: { value: string; size?: number }) {
  const { n, path } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    const data = qr.modules.data;
    let d = "";
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (data[y * count + x]) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { n: count, path: d };
  }, [value]);
  const quiet = 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${n + quiet * 2} ${n + quiet * 2}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="会員証QRコード"
    >
      <rect x={-quiet} y={-quiet} width={n + quiet * 2} height={n + quiet * 2} fill="#fff" />
      <path d={path} fill="#111827" />
    </svg>
  );
}
