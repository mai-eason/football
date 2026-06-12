import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "World Cup 2026 AI Prediction Dashboard",
  description: "2026 世界杯 AI 数据预测大盘原型"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className="dark">
      <body>{children}</body>
    </html>
  );
}
