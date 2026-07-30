"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Quote = {
  symbol: string;
  name: string;
  market: string;
  style: string;
  value: number;
  change: number;
  changePct: number;
  previousClose: number;
  color: string;
  history: number[];
};

type Range = "1D" | "5D" | "1M" | "YTD";
type Mode = "beginner" | "advanced";

const ranges: Record<Range, number> = { "1D": 2, "5D": 6, "1M": 22, YTD: 252 };

const fallbackQuotes: Quote[] = [
  ["^IXIC", "纳斯达克综合指数", "美国 · 科技成长", "成长", 17642, 0.72, "#62e6bd"],
  ["^NDX", "纳斯达克 100", "美国 · 大盘科技", "成长", 19220, 0.94, "#8cdfef"],
  ["^GSPC", "标普 500", "美国 · 大盘核心", "大盘", 5313, 0.47, "#75a7ff"],
  ["^DJI", "道琼斯工业指数", "美国 · 蓝筹价值", "价值", 38900, -0.11, "#f5a273"],
  ["000300.SS", "沪深 300", "中国 · 核心资产", "大盘", 3530, -0.47, "#f5a273"],
  ["000905.SS", "中证 500", "中国 · 中盘成长", "中小盘", 5238, 0.26, "#f5c46f"],
  ["000922.SS", "中证红利低波动", "中国 · 红利低波", "红利低波", 10429, 0.3, "#be91ff"],
  ["^HSI", "恒生指数", "香港 · 核心市场", "大盘", 18110, 0.52, "#ff9baf"],
  ["000001.SS", "上证综指", "中国 · 全市场", "大盘", 3015, 0.18, "#9fd176"],
].map(([symbol, name, market, style, value, changePct, color]) => {
  const base = Number(value);
  const pct = Number(changePct);
  const history = Array.from(
    { length: 252 },
    (_, index) => base * (0.94 + (index / 252) * 0.07 + Math.sin(index * 1.9) * 0.012),
  );
  const previousClose = base / (1 + pct / 100);
  return {
    symbol: String(symbol),
    name: String(name),
    market: String(market),
    style: String(style),
    value: base,
    changePct: pct,
    previousClose,
    change: base - previousClose,
    color: String(color),
    history,
  };
});

const indexGuides: Record<string, { what: string; watch: string; risk: string }> = {
  "^IXIC": { what: "覆盖纳斯达克市场的大量股票，科技与成长公司占比较高。", watch: "适合观察美国科技和成长风格的整体情绪。", risk: "科技权重较高，利率变化时波动可能放大。" },
  "^NDX": { what: "由纳斯达克市场中规模最大的 100 家非金融公司组成。", watch: "适合观察美国大型科技龙头的表现。", risk: "行业集中度高，不等于整个美国市场。" },
  "^GSPC": { what: "由美国约 500 家大型上市公司组成，是常用的美国大盘代表。", watch: "适合观察美国核心资产的长期表现。", risk: "仍会随经济周期下跌，短期并不稳定。" },
  "^DJI": { what: "由 30 家美国大型蓝筹公司组成，历史悠久。", watch: "适合观察传统行业和价值型龙头。", risk: "成分数量少，不能完整代表美国市场。" },
  "000300.SS": { what: "由沪深市场规模和流动性较好的 300 只股票组成。", watch: "适合观察中国 A 股大盘核心资产。", risk: "金融、消费等大行业的权重会影响指数表现。" },
  "000905.SS": { what: "由沪深 300 之外较有代表性的 500 家中型公司组成。", watch: "适合观察中国中盘企业和更活跃的成长方向。", risk: "中盘公司通常比大盘公司波动更明显。" },
  "000922.SS": { what: "偏向股息较高、价格波动较低的公司。", watch: "适合观察红利与防御风格是否占优。", risk: "高股息不代表股价不会下跌，行业可能较集中。" },
  "^HSI": { what: "由香港市场规模较大的公司组成，覆盖金融、互联网等行业。", watch: "适合观察香港核心资产和离岸中国资产。", risk: "同时受到中国经济、全球资金和汇率影响。" },
  "000001.SS": { what: "反映上海证券交易所全部上市股票的整体表现。", watch: "适合快速了解上海市场的大方向。", risk: "指数结构与个人持仓可能差异较大。" },
};

const glossary: Record<string, string> = {
  宽基: "覆盖多个行业、较多公司的指数，用来观察一片市场，而不是押注单家公司。",
  成长: "更看重未来增长，常见于科技等行业；上涨空间和短期波动通常都更大。",
  价值: "更偏向估值相对较低、经营较成熟的公司。",
  红利: "更偏向持续分红、股息率较高的公司，但高股息不等于没有风险。",
  低波: "选择历史价格波动相对较小的公司，目标是让走势更平稳一些。",
};

const comparePresets = [
  { label: "大盘 vs 成长", left: "^GSPC", right: "^NDX", note: "观察美国整体大盘与大型科技成长的风格差异。" },
  { label: "红利 vs 中盘", left: "000922.SS", right: "000905.SS", note: "观察防御型红利与活跃中盘之间的轮动。" },
  { label: "中国 vs 美国", left: "000300.SS", right: "^GSPC", note: "观察两个核心市场在相同时间里的相对表现。" },
];

const lessons = [
  { title: "指数和指数基金有什么区别？", time: "2 分钟", body: "指数是一套选股和计算规则，本身不能直接购买；指数基金是尽量跟踪这套规则表现的基金。看指数是在看市场尺子，买基金才是投资行为。" },
  { title: "涨跌幅应该看一天还是一年？", time: "2 分钟", body: "一天反映短期情绪，五天和一月能看到阶段趋势，更长时间才更适合观察风格。不要只用单日涨幅判断一个指数长期好坏。" },
  { title: "收益、波动、回撤是什么？", time: "2 分钟", body: "收益表示一段时间涨跌多少；波动表示走势颠簸程度；回撤表示从阶段高点最多跌了多少。三者要一起看。" },
  { title: "宽基为什么比个股更分散？", time: "2 分钟", body: "宽基通常包含很多公司，单家公司出问题对整体影响较小。但它仍会受到市场、经济和行业结构影响，并不代表不会亏损。" },
  { title: "如何建立自己的观察清单？", time: "2 分钟", body: "先关注一个本地大盘、一个海外大盘和一个感兴趣的风格指数。连续观察一段时间，先理解差异，再考虑是否需要更多。" },
];

const formatValue = (value: number) =>
  new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value);

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const points = useMemo(() => {
    const safe = values.length > 1 ? values : [0, 0];
    const min = Math.min(...safe);
    const max = Math.max(...safe);
    const span = max - min || 1;
    return safe.map((value, index) => `${(index / (safe.length - 1)) * 100},${92 - ((value - min) / span) * 82}`).join(" ");
  }, [values]);
  return <svg aria-hidden="true" className="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={points} fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>;
}

function normalize(values: number[]) {
  const base = values[0] || 1;
  return values.map((value) => (value / base) * 100);
}

function maxDrawdown(values: number[]) {
  let peak = values[0] || 1;
  let worst = 0;
  values.forEach((value) => {
    peak = Math.max(peak, value);
    worst = Math.min(worst, ((value - peak) / peak) * 100);
  });
  return worst;
}

function volatility(values: number[]) {
  if (values.length < 3) return 0;
  const returns = values.slice(1).map((value, index) => value / values[index] - 1);
  const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
  const variance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance) * Math.sqrt(252) * 100;
}

function CompareChart({ first, second }: { first: Quote; second: Quote }) {
  const firstValues = normalize(first.history.slice(-252));
  const secondValues = normalize(second.history.slice(-252));
  const all = [...firstValues, ...secondValues];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const points = (values: number[]) => values.map((value, index) => `${(index / (values.length - 1)) * 100},${92 - ((value - min) / span) * 82}`).join(" ");
  return <svg className="compare-chart" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label={`${first.name}与${second.name}归一化走势比较`}><polyline points={points(firstValues)} fill="none" stroke={first.color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" /><polyline points={points(secondValues)} fill="none" stroke={second.color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function Home() {
  const [quotes, setQuotes] = useState<Quote[]>(fallbackQuotes);
  const [active, setActive] = useState("^IXIC");
  const [range, setRange] = useState<Range>("1M");
  const [style, setStyle] = useState("全部");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [mode, setMode] = useState<Mode>("beginner");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [goal, setGoal] = useState("看懂市场");
  const [activeTerm, setActiveTerm] = useState("宽基");
  const [compareLeft, setCompareLeft] = useState("^GSPC");
  const [compareRight, setCompareRight] = useState("^NDX");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/quotes", { cache: "no-store" });
      if (!response.ok) throw new Error("Quote service unavailable");
      const payload = await response.json();
      if (payload.quotes?.length) {
        const incoming = new Map(payload.quotes.map((quote: Quote) => [quote.symbol, quote]));
        setQuotes(fallbackQuotes.map((fallback) => incoming.get(fallback.symbol) ?? fallback));
      }
    } finally {
      setLastUpdated(new Date());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const preferenceTimer = window.setTimeout(() => {
      const storedFavorites = window.localStorage.getItem("broad-index-favorites");
      const storedMode = window.localStorage.getItem("broad-index-mode") as Mode | null;
      if (storedFavorites) setFavorites(JSON.parse(storedFavorites));
      if (storedMode) setMode(storedMode);
      if (!window.localStorage.getItem("broad-index-onboarding-seen")) setShowOnboarding(true);
    }, 0);
    refresh();
    const refreshTimer = window.setInterval(refresh, 30000);
    return () => {
      window.clearTimeout(preferenceTimer);
      window.clearInterval(refreshTimer);
    };
  }, [refresh]);

  const setViewMode = (next: Mode) => {
    setMode(next);
    window.localStorage.setItem("broad-index-mode", next);
  };

  const toggleFavorite = (symbol: string) => {
    setFavorites((current) => {
      const next = current.includes(symbol) ? current.filter((item) => item !== symbol) : [...current, symbol];
      window.localStorage.setItem("broad-index-favorites", JSON.stringify(next));
      return next;
    });
  };

  const finishOnboarding = () => {
    if (!favorites.includes("000300.SS")) toggleFavorite("000300.SS");
    window.localStorage.setItem("broad-index-onboarding-seen", "true");
    setShowOnboarding(false);
    setOnboardingStep(0);
  };

  const visibleQuotes = useMemo(
    () => quotes.filter((quote) => style === "全部" || quote.style === style).sort((a, b) => Number(favorites.includes(b.symbol)) - Number(favorites.includes(a.symbol))),
    [quotes, style, favorites],
  );
  const selected = quotes.find((quote) => quote.symbol === active) ?? quotes[0];
  const history = selected.history.slice(-ranges[range]);
  const start = history[0] ?? selected.previousClose;
  const rangePct = ((selected.value - start) / start) * 100;
  const positives = quotes.filter((quote) => quote.changePct >= 0).length;
  const leader = [...quotes].sort((a, b) => b.changePct - a.changePct)[0];
  const laggard = [...quotes].sort((a, b) => a.changePct - b.changePct)[0];
  const spread = leader.changePct - laggard.changePct;
  const marketSummary = positives >= 6
    ? `今天跟踪的市场多数上涨，${leader.name}相对领先。`
    : positives <= 3
      ? `今天跟踪的市场多数回落，${laggard.name}波动更明显。`
      : `今天市场涨跌互现，不同地区和风格出现分化。`;
  const first = quotes.find((quote) => quote.symbol === compareLeft) ?? quotes[0];
  const second = quotes.find((quote) => quote.symbol === compareRight) ?? quotes[1];
  const compareStats = [first, second].map((quote) => {
    const values = quote.history.slice(-252);
    return { quote, returnPct: ((values.at(-1)! - values[0]) / values[0]) * 100, vol: volatility(values), drawdown: maxDrawdown(values) };
  });

  return <main>
    <section className="hero">
      <nav className="nav">
        <a className="brand" href="#top"><span className="brand-mark">↗</span>宽基雷达</a>
        <div className="nav-actions">
          <button className="guide-link" onClick={() => setShowOnboarding(true)}>新手引导</button>
          <span className="nav-status"><i /> {loading ? "连接行情中" : "行情每 30 秒刷新"}</span>
        </div>
      </nav>
      <div className="hero-copy" id="top">
        <p className="eyebrow">MARKET PULSE · LIVE</p>
        <h1>看见大盘的<br /><em>每一次呼吸。</em></h1>
        <p className="intro">不懂术语也没关系。从认识一个指数开始，慢慢看懂市场。</p>
        <button className="hero-cta" onClick={() => setShowOnboarding(true)}>我是新手，从这里开始 →</button>
      </div>
      <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
      <div className="ticker"><span>NASDAQ</span><b>·</b><span>S&amp;P 500</span><b>·</b><span>CSI 300</span><b>·</b><span>DIVIDEND LOW VOL</span><b>·</b><span>HANG SENG</span></div>
    </section>

    <section className="content">
      <section className="today-card">
        <div><p className="eyebrow dark">TODAY IN ONE MINUTE</p><h2>今天发生了什么？</h2><p>{marketSummary}</p></div>
        <div className="today-facts"><span><b>{positives}</b> / {quotes.length}<small>指数上涨</small></span><span><b>{spread.toFixed(2)}%</b><small>强弱差距</small></span><span><b>{leader.name}</b><small>今日相对领先</small></span></div>
        <p className="plain-note">这是对当前数据的客观描述，不是买入或卖出建议。</p>
      </section>

      <div className="section-heading market-heading">
        <div><p className="eyebrow dark">核心宽基</p><h2>市场全景</h2></div>
        <div className="view-switch" aria-label="显示模式">
          <button className={mode === "beginner" ? "active-view" : ""} onClick={() => setViewMode("beginner")}>新手模式</button>
          <button className={mode === "advanced" ? "active-view" : ""} onClick={() => setViewMode("advanced")}>进阶模式</button>
          <button onClick={refresh}>{loading ? "连接中…" : "↻ 刷新"}</button>
        </div>
      </div>

      <div className="glossary">
        <div className="term-list">{Object.keys(glossary).map((term) => <button key={term} onClick={() => setActiveTerm(term)} className={activeTerm === term ? "term active-term" : "term"}>{term} ?</button>)}</div>
        <p><b>{activeTerm}</b>：{glossary[activeTerm]}</p>
      </div>

      {mode === "advanced" && <div className="summary-grid"><article className="summary-card"><span>跟踪指数</span><strong>{quotes.length}</strong><small>中国 · 美国 · 香港</small></article><article className="summary-card"><span>上涨家数</span><strong>{positives}<b> / {quotes.length}</b></strong><small>按当前涨跌幅统计</small></article><article className="summary-card time-card"><span>最后更新</span><strong>{lastUpdated ? lastUpdated.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "正在连接"}</strong><small>公开行情可能存在延迟</small></article></div>}

      <div className="tools">
        <div className="filter-row">{["全部", "成长", "价值", "红利低波", "大盘", "中小盘"].map((item) => <button key={item} className={style === item ? "chip selected" : "chip"} onClick={() => setStyle(item)}>{item}</button>)}</div>
        <p>★ 关注列表保存在此设备</p>
      </div>

      <div className="market-grid">
        <div className="index-list">{visibleQuotes.map((quote) => {
          const up = quote.changePct >= 0;
          return <article className={`index-card ${active === quote.symbol ? "active" : ""}`} key={quote.symbol}>
            <button className="index-main" onClick={() => setActive(quote.symbol)}>
              <div className="index-copy"><span className="market-label">{quote.market}</span><h3>{quote.name}</h3><strong>{formatValue(quote.value)}</strong><span className="style-label">{quote.style}</span>{mode === "beginner" && <p className="index-one-line">{indexGuides[quote.symbol]?.what}</p>}</div>
              <div className="index-side"><span className={up ? "up" : "down"}>{up ? "+" : ""}{quote.changePct.toFixed(2)}%</span>{mode === "advanced" && <Sparkline values={quote.history.slice(-ranges[range])} color={quote.color} />}</div>
            </button>
            <button className={favorites.includes(quote.symbol) ? "follow marked" : "follow"} onClick={() => toggleFavorite(quote.symbol)}>{favorites.includes(quote.symbol) ? "★ 已关注" : "☆ 关注"}</button>
          </article>;
        })}</div>

        <aside className="focus-card">
          <div className="focus-header"><div><p className="eyebrow">INDEX GUIDE</p><h2>{selected.name}</h2><span>{selected.market} · {selected.style}</span></div><span className={selected.changePct >= 0 ? "pill up" : "pill down"}>{selected.changePct >= 0 ? "↑" : "↓"} {Math.abs(selected.changePct).toFixed(2)}%</span></div>
          {mode === "advanced" && <><div className="range-tabs">{(Object.keys(ranges) as Range[]).map((item) => <button key={item} onClick={() => setRange(item)} className={range === item ? "range active-range" : "range"}>{item}</button>)}</div><div className="focus-value">{formatValue(selected.value)}</div><div className="focus-change"><span className={rangePct >= 0 ? "up" : "down"}>{rangePct >= 0 ? "+" : ""}{rangePct.toFixed(2)}%</span><span>{range} 区间表现</span></div><div className="chart-wrap"><Sparkline values={history} color={selected.color} /></div></>}
          <div className="index-guide"><div><span>它是什么</span><p>{indexGuides[selected.symbol]?.what}</p></div><div><span>适合观察</span><p>{indexGuides[selected.symbol]?.watch}</p></div><div className="risk-box"><span>主要风险</span><p>{indexGuides[selected.symbol]?.risk}</p></div></div>
          <p className="disclaimer">行情信息仅供学习与观察，不构成投资建议。</p>
        </aside>
      </div>

      <section className="compare-section" id="compare">
        <div className="section-heading"><div><p className="eyebrow dark">COMPARE & LEARN</p><h2>把两个指数放在一起看</h2><p className="section-intro">所有走势从 100 点开始，比较的是相对变化，不是指数点位高低。</p></div></div>
        <div className="preset-row">{comparePresets.map((preset) => <button key={preset.label} onClick={() => { setCompareLeft(preset.left); setCompareRight(preset.right); }}><b>{preset.label}</b><span>{preset.note}</span></button>)}</div>
        <div className="compare-panel">
          <div className="compare-controls"><label>指数 A<select value={compareLeft} onChange={(event) => setCompareLeft(event.target.value)}>{quotes.map((quote) => <option key={quote.symbol} value={quote.symbol}>{quote.name}</option>)}</select></label><span>对比</span><label>指数 B<select value={compareRight} onChange={(event) => setCompareRight(event.target.value)}>{quotes.map((quote) => <option key={quote.symbol} value={quote.symbol}>{quote.name}</option>)}</select></label></div>
          <div className="compare-legend"><span style={{ color: first.color }}>● {first.name}</span><span style={{ color: second.color }}>● {second.name}</span></div>
          <CompareChart first={first} second={second} />
          <div className="metric-grid">{compareStats.map(({ quote, returnPct, vol, drawdown }) => <article key={quote.symbol}><h3>{quote.name}</h3><dl><div><dt>近一年收益 <button title="从区间起点到终点的涨跌幅">?</button></dt><dd className={returnPct >= 0 ? "up" : "down"}>{returnPct >= 0 ? "+" : ""}{returnPct.toFixed(2)}%</dd></div><div><dt>年化波动 <button title="走势颠簸程度，数字越高通常波动越大">?</button></dt><dd>{vol.toFixed(2)}%</dd></div><div><dt>最大回撤 <button title="从阶段高点到之后低点的最大跌幅">?</button></dt><dd className="down">{drawdown.toFixed(2)}%</dd></div></dl></article>)}</div>
          <div className="metric-explain"><p><b>收益</b>：这段时间最终涨跌多少。</p><p><b>波动</b>：过程有多颠簸。</p><p><b>回撤</b>：期间从高点最多跌了多少。</p></div>
        </div>
      </section>

      <section className="learn-section"><div className="section-heading"><div><p className="eyebrow dark">2-MINUTE LESSONS</p><h2>每天弄懂一个概念</h2></div></div><div className="lesson-grid">{lessons.map((lesson, index) => <details key={lesson.title}><summary><span>0{index + 1}</span><div><h3>{lesson.title}</h3><small>{lesson.time}</small></div><b>＋</b></summary><p>{lesson.body}</p></details>)}</div><div className="observation-task"><span>本周观察任务</span><h3>连续 5 天观察沪深 300</h3><p>每天只记录涨跌方向和一句市场感受。第五天再回头看：你的第一印象和五天后的判断一样吗？</p><button onClick={() => { setActive("000300.SS"); if (!favorites.includes("000300.SS")) toggleFavorite("000300.SS"); window.scrollTo({ top: 900, behavior: "smooth" }); }}>关注沪深 300 并开始 →</button></div></section>
    </section>

    <footer><span>宽基雷达</span><span>先理解，再行动 · 2026</span></footer>

    {showOnboarding && <div className="onboarding-backdrop" role="presentation"><section className="onboarding" role="dialog" aria-modal="true" aria-label="新手引导">
      <button className="close-guide" onClick={() => { window.localStorage.setItem("broad-index-onboarding-seen", "true"); setShowOnboarding(false); }}>×</button>
      <div className="step-dots">{[0, 1, 2].map((step) => <i key={step} className={onboardingStep >= step ? "done" : ""} />)}</div>
      {onboardingStep === 0 && <div className="step-content"><span className="step-number">01 / 03</span><h2>你想先解决什么？</h2><p>没有标准答案，我们会用你的目标安排第一条观察路径。</p><div className="goal-grid">{["看懂市场", "认识宽基", "比较指数", "建立关注"].map((item) => <button key={item} className={goal === item ? "chosen" : ""} onClick={() => setGoal(item)}>{item}</button>)}</div><button className="next-step" onClick={() => setOnboardingStep(1)}>继续：认识宽基 →</button></div>}
      {onboardingStep === 1 && <div className="step-content"><span className="step-number">02 / 03</span><h2>宽基是一篮子公司</h2><p>它不是一只股票，而是一套覆盖很多公司的市场规则。单家公司表现不好，对整体影响通常更有限。</p><div className="basket-demo"><span>科技</span><span>金融</span><span>消费</span><span>工业</span><b>＝ 一个市场切面</b></div><button className="next-step" onClick={() => setOnboardingStep(2)}>继续：建立第一个关注 →</button></div>}
      {onboardingStep === 2 && <div className="step-content"><span className="step-number">03 / 03</span><h2>从一个熟悉的市场开始</h2><p>我们建议先关注沪深 300，观察中国大盘核心资产。之后你可以随时取消或增加其他指数。</p><div className="starter-index"><span>中国 · 大盘核心</span><h3>沪深 300</h3><p>适合建立第一条市场观察基准</p></div><button className="next-step" onClick={finishOnboarding}>完成引导并关注沪深 300</button></div>}
      <small className="guide-foot">你的选择只保存在当前设备 · 当前目标：{goal}</small>
    </section></div>}
  </main>;
}
