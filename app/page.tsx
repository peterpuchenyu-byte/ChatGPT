"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Quote = {
  symbol: string;
  name: string;
  market: string;
  value: number;
  change: number;
  changePct: number;
  previousClose: number;
  updatedAt: number;
  color: string;
  history: number[];
};

const fallbackQuotes: Quote[] = [
  { symbol: "^IXIC", name: "纳斯达克综合指数", market: "美国 · 科技成长", value: 17642.15, change: 126.43, changePct: 0.72, previousClose: 17515.72, updatedAt: Date.now(), color: "#62e6bd", history: [16720, 16780, 16640, 16850, 17010, 16910, 17120, 17060, 17280, 17190, 17420, 17330, 17515, 17642] },
  { symbol: "^GSPC", name: "标普 500", market: "美国 · 大盘核心", value: 5312.66, change: 24.81, changePct: 0.47, previousClose: 5287.85, updatedAt: Date.now(), color: "#75a7ff", history: [5102, 5138, 5120, 5164, 5182, 5171, 5210, 5194, 5235, 5254, 5230, 5277, 5288, 5313] },
  { symbol: "000300.SS", name: "沪深 300", market: "中国 · 核心资产", value: 3530.09, change: -16.72, changePct: -0.47, previousClose: 3546.81, updatedAt: Date.now(), color: "#f5a273", history: [3650, 3632, 3664, 3610, 3590, 3606, 3574, 3560, 3595, 3578, 3552, 3561, 3547, 3530] },
  { symbol: "000922.SS", name: "中证红利低波动", market: "中国 · 红利低波", value: 10428.56, change: 31.14, changePct: 0.30, previousClose: 10397.42, updatedAt: Date.now(), color: "#be91ff", history: [10112, 10095, 10134, 10088, 10168, 10210, 10195, 10275, 10262, 10314, 10300, 10374, 10397, 10429] },
];

function formatValue(value: number) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value);
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const points = useMemo(() => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    return values.map((value, index) => `${(index / (values.length - 1)) * 100},${92 - ((value - min) / range) * 82}`).join(" ");
  }, [values]);
  return <svg aria-hidden="true" className="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={points} fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function Home() {
  const [quotes, setQuotes] = useState<Quote[]>(fallbackQuotes);
  const [active, setActive] = useState("^IXIC");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/quotes", { cache: "no-store" });
      if (!response.ok) throw new Error("Quote service unavailable");
      const payload = await response.json();
      if (payload.quotes?.length) setQuotes(payload.quotes);
      setLastUpdated(new Date());
    } catch {
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const selected = quotes.find((quote) => quote.symbol === active) ?? quotes[0];
  const positives = quotes.filter((quote) => quote.changePct >= 0).length;

  return (
    <main>
      <section className="hero">
        <nav className="nav"><a className="brand" href="#top"><span className="brand-mark">↗</span>宽基雷达</a><span className="nav-status"><i /> 行情每 30 秒刷新</span></nav>
        <div className="hero-copy" id="top"><p className="eyebrow">MARKET PULSE · LIVE</p><h1>看见大盘的<br /><em>每一次呼吸。</em></h1><p className="intro">追踪中国与全球核心宽基，用清晰的信号过滤噪音。</p></div>
        <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
        <div className="ticker"><span>NASDAQ</span><b>·</b><span>S&amp;P 500</span><b>·</b><span>CSI 300</span><b>·</b><span>DIVIDEND LOW VOL</span><b>·</b><span>HANG SENG</span></div>
      </section>

      <section className="content">
        <div className="section-heading"><div><p className="eyebrow dark">核心宽基</p><h2>市场全景</h2></div><button onClick={refresh} className="refresh" aria-label="刷新行情">{loading ? "正在连接…" : "↻ 刷新行情"}</button></div>
        <div className="summary-grid"><article className="summary-card"><span>跟踪指数</span><strong>{quotes.length}</strong><small>中国 · 美国核心市场</small></article><article className="summary-card"><span>上涨家数</span><strong>{positives}<b> / {quotes.length}</b></strong><small>按当前涨跌幅统计</small></article><article className="summary-card time-card"><span>最后更新</span><strong>{lastUpdated.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</strong><small>数据延迟因市场而异</small></article></div>
        <div className="market-grid">
          <div className="index-list">{quotes.map((quote) => { const up = quote.changePct >= 0; return <button className={`index-card ${active === quote.symbol ? "active" : ""}`} onClick={() => setActive(quote.symbol)} key={quote.symbol}><div><span className="market-label">{quote.market}</span><h3>{quote.name}</h3><strong>{formatValue(quote.value)}</strong></div><div className="index-side"><span className={up ? "up" : "down"}>{up ? "+" : ""}{quote.changePct.toFixed(2)}%</span><Sparkline values={quote.history} color={quote.color} /></div></button>; })}</div>
          {selected && <aside className="focus-card"><div className="focus-header"><div><p className="eyebrow">FOCUS INDEX</p><h2>{selected.name}</h2><span>{selected.market}</span></div><span className={selected.changePct >= 0 ? "pill up" : "pill down"}>{selected.changePct >= 0 ? "↑" : "↓"} {Math.abs(selected.changePct).toFixed(2)}%</span></div><div className="focus-value">{formatValue(selected.value)}</div><div className="focus-change"><span className={selected.changePct >= 0 ? "up" : "down"}>{selected.changePct >= 0 ? "+" : ""}{formatValue(selected.change)}</span><span>较昨收 {formatValue(selected.previousClose)}</span></div><div className="chart-wrap"><div className="chart-labels"><span>近期走势</span><span>实时</span></div><Sparkline values={selected.history} color={selected.color} /></div><p className="disclaimer">行情信息仅供参考，不构成投资建议。</p></aside>}
        </div>
      </section>
      <footer><span>宽基雷达</span><span>覆盖你的核心配置 · {lastUpdated.getFullYear()}</span></footer>
    </main>
  );
}
