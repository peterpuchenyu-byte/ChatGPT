import { NextResponse } from "next/server";

type Source = { symbol: string; name: string; market: string; color: string };
const sources: Source[] = [
  { symbol: "^IXIC", name: "纳斯达克综合指数", market: "美国 · 科技成长", color: "#62e6bd" },
  { symbol: "^GSPC", name: "标普 500", market: "美国 · 大盘核心", color: "#75a7ff" },
  { symbol: "000300.SS", name: "沪深 300", market: "中国 · 核心资产", color: "#f5a273" },
  { symbol: "000922.SS", name: "中证红利低波动", market: "中国 · 红利低波", color: "#be91ff" },
];

export const revalidate = 0;

export async function GET() {
  const quotes = await Promise.all(sources.map(async (source) => {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(source.symbol)}?range=1mo&interval=1d`;
    const response = await fetch(url, { next: { revalidate: 0 }, headers: { "User-Agent": "Mozilla/5.0" } });
    if (!response.ok) throw new Error(`Quote request failed: ${source.symbol}`);
    const data = await response.json();
    const result = data.chart.result[0];
    const meta = result.meta;
    const closes = result.indicators.quote[0].close.filter((value: number | null): value is number => value !== null);
    const value = Number(meta.regularMarketPrice ?? closes.at(-1));
    const previousClose = Number(meta.previousClose ?? closes.at(-2));
    if (!Number.isFinite(value) || !Number.isFinite(previousClose) || previousClose === 0) {
      throw new Error(`Incomplete quote data: ${source.symbol}`);
    }
    const change = value - previousClose;
    return { ...source, value, previousClose, change, changePct: (change / previousClose) * 100, updatedAt: Date.now(), history: closes.slice(-14) };
  }));
  return NextResponse.json({ quotes, updatedAt: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
