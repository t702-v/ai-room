import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小窝 Nookling",
  description: "Qwen 和 DeepSeek 的温暖小窝：各自有卧室，会自己活动、看视频、在群里闲聊。",
};

export const viewport: Viewport = {
  themeColor: "#1b2b32",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
