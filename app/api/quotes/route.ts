import { NextResponse } from "next/server";

type Source = { symbol: string; name: string; market: string; style: string; color: string };
const sources: Source[] = [
  { symbol: "^IXIC", name: "纳斯达克综合指数", market: "美国 · 科技成长", style: "成长", color: "#62e6bd" }, { symbol: "^NDX", name: "纳斯达克 100", market: "美国 · 大盘科技", style: "成长", color: "#8cdfef" }, { symbol: "^GSPC", name: "标普 500", market: "美国 · 大盘核心", style: "大盘", color: "#75a7ff" }, { symbol: "^DJI", name: "道琼斯工业指数", market: "美国 · 蓝筹价值", style: "价值", color: "#f5a273" }, { symbol: "000300.SS", name: "沪深 300", market: "中国 · 核心资产", style: "大盘", color: "#f5a273" }, { symbol: "000905.SS", name: "中证 500", market: "中国 · 中盘成长", style: "中小盘", color: "#f5c46f" }, { symbol: "000922.SS", name: "中证红利低波动", market: "中国 · 红利低波", style: "红利低波", color: "#be91ff" }, { symbol: "^HSI", name: "恒生指数", market: "香港 · 核心市场", style: "大盘", color: "#ff9baf" }, { symbol: "000001.SS", name: "上证综指", market: "中国 · 全市场", style: "大盘", color: "#9fd176" },
];
export const revalidate = 0;
export async function GET() {
  const results = await Promise.allSettled(sources.map(async (source) => {
    const response = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(source.symbol)}?range=1y&interval=1d`, { next: { revalidate: 0 }, headers: { "User-Agent": "Mozilla/5.0" } });
    if (!response.ok) throw new Error(`Quote request failed: ${source.symbol}`);
    const result = (await response.json()).chart.result?.[0]; const closes = result?.indicators?.quote?.[0]?.close?.filter((value: number | null): value is number => Number.isFinite(value)) ?? [];
    const value = Number(result?.meta?.regularMarketPrice ?? closes.at(-1)); const previousClose = Number(result?.meta?.previousClose ?? closes.at(-2));
    if (!Number.isFinite(value) || !Number.isFinite(previousClose) || previousClose === 0 || closes.length < 2) throw new Error(`Incomplete quote data: ${source.symbol}`);
    const change = value - previousClose; return { ...source, value, previousClose, change, changePct: (change / previousClose) * 100, history: closes };
  }));
  const quotes = results.filter((result): result is PromiseFulfilledResult<unknown> => result.status === "fulfilled").map((result) => result.value);
  return NextResponse.json({ quotes, updatedAt: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
