import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "宽基雷达｜实时指数看板",
  description: "实时追踪纳指、标普 500、沪深 300 与红利低波等核心宽基指数。",
  openGraph: { title: "宽基雷达", description: "全球宽基，实时脉搏", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
