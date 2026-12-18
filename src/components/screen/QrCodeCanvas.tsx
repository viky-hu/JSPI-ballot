"use client";

import { useEffect, useRef } from "react";
import { PALETTE } from "@/config/site";
import qrcode from "@/lib/vendor/qrcode-generator.cjs";

interface QrCodeCanvasProps {
  value: string;
  className?: string;
}

export function QrCodeCanvas({ value, className }: QrCodeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) return;

    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();

    const count = qr.getModuleCount();
    const quietZone = 4;
    const totalModules = count + quietZone * 2;
    const target = 960;
    const cell = Math.max(1, Math.floor(target / totalModules));
    const size = cell * totalModules;

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = PALETTE.ink;

    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (!qr.isDark(row, col)) continue;
        ctx.fillRect(
          (col + quietZone) * cell,
          (row + quietZone) * cell,
          cell,
          cell,
        );
      }
    }
  }, [value]);

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={960}
      aria-label="代表扫码投票二维码"
      className={className}
    />
  );
}
