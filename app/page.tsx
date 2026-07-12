"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Scenario = {
  label: string;
  description: string;
  wtp: number;
  price: number;
  variableCost: number;
  quantity: number;
  fixedCost: number;
  costReductionRate: number;
};

const scenarios: Scenario[] = [
  {
    label: "標準ケース",
    description: "価値と利益の基本形",
    wtp: 1200,
    price: 800,
    variableCost: 400,
    quantity: 10000,
    fixedCost: 2500000,
    costReductionRate: 20,
  },
  {
    label: "値下げ",
    description: "数量が増えても利益は？",
    wtp: 1200,
    price: 650,
    variableCost: 400,
    quantity: 14000,
    fixedCost: 2500000,
    costReductionRate: 20,
  },
  {
    label: "高付加価値",
    description: "厚利少売の設計",
    wtp: 2000,
    price: 1500,
    variableCost: 650,
    quantity: 5000,
    fixedCost: 3000000,
    costReductionRate: 15,
  },
];

const yen = new Intl.NumberFormat("ja-JP", {
  style: "currency",
  currency: "JPY",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });

function formatYen(value: number) {
  if (!Number.isFinite(value)) return "算出不可";
  return yen.format(Math.round(value));
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: "yen" | "count" | "percent";
  onChange: (value: number) => void;
}) {
  const displayed =
    suffix === "yen"
      ? formatYen(value)
      : suffix === "percent"
        ? `${value}%`
        : `${number.format(value)}個`;

  return (
    <label className="range-field">
      <span className="range-heading">
        <span>{label}</span>
        <output>{displayed}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="range-bounds" aria-hidden="true">
        <span>{suffix === "yen" ? formatYen(min) : number.format(min)}</span>
        <span>{suffix === "yen" ? formatYen(max) : number.format(max)}</span>
      </span>
    </label>
  );
}

function BreakEvenChart({
  price,
  variableCost,
  fixedCost,
  quantity,
  breakEven,
}: {
  price: number;
  variableCost: number;
  fixedCost: number;
  quantity: number;
  breakEven: number;
}) {
  const width = 760;
  const height = 280;
  const margin = { top: 18, right: 20, bottom: 44, left: 66 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const finiteBreakEven = Number.isFinite(breakEven) ? breakEven : 0;
  const xMax = Math.max(quantity * 1.35, finiteBreakEven * 1.25, 1000);
  const yMax =
    Math.max(price * xMax, fixedCost + variableCost * xMax, fixedCost, 1) * 1.08;
  const x = (value: number) => margin.left + (value / xMax) * plotWidth;
  const y = (value: number) => margin.top + plotHeight - (value / yMax) * plotHeight;
  const currentRevenue = price * quantity;
  const currentCost = fixedCost + variableCost * quantity;
  const showBreakEven = Number.isFinite(breakEven) && breakEven >= 0 && breakEven <= xMax;

  return (
    <svg
      className="break-even-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby="be-title be-desc"
    >
      <title id="be-title">売上高と総費用の損益分岐点グラフ</title>
      <desc id="be-desc">
        現在の販売数量は{number.format(quantity)}個、損益分岐点は
        {Number.isFinite(breakEven) ? number.format(Math.ceil(breakEven)) : "算出不可"}個です。
      </desc>
      {[0, 0.5, 1].map((ratio) => (
        <g key={ratio}>
          <line
            className="chart-grid"
            x1={margin.left}
            x2={width - margin.right}
            y1={y(yMax * ratio)}
            y2={y(yMax * ratio)}
          />
          <text className="chart-axis-label" x={margin.left - 10} y={y(yMax * ratio) + 4} textAnchor="end">
            {ratio === 0 ? "¥0" : `¥${number.format((yMax * ratio) / 10000)}万`}
          </text>
        </g>
      ))}
      <line className="chart-axis" x1={margin.left} x2={width - margin.right} y1={y(0)} y2={y(0)} />
      <line className="chart-axis" x1={margin.left} x2={margin.left} y1={margin.top} y2={y(0)} />
      <line className="revenue-line" x1={x(0)} y1={y(0)} x2={x(xMax)} y2={y(price * xMax)} />
      <line
        className="cost-line"
        x1={x(0)}
        y1={y(fixedCost)}
        x2={x(xMax)}
        y2={y(fixedCost + variableCost * xMax)}
      />
      <line className="current-line" x1={x(quantity)} x2={x(quantity)} y1={margin.top} y2={y(0)} />
      <circle className="current-revenue-dot" cx={x(quantity)} cy={y(currentRevenue)} r="5" />
      <circle className="current-cost-dot" cx={x(quantity)} cy={y(currentCost)} r="5" />
      {showBreakEven && (
        <>
          <circle className="break-even-dot" cx={x(breakEven)} cy={y(price * breakEven)} r="6" />
          <text className="chart-note" x={x(breakEven)} y={y(price * breakEven) - 12} textAnchor="middle">
            損益分岐点
          </text>
        </>
      )}
      <text className="chart-axis-label" x={x(quantity)} y={height - 13} textAnchor="middle">
        現在 {number.format(quantity)}個
      </text>
      <g className="chart-legend" transform={`translate(${margin.left + 8}, ${margin.top + 8})`}>
        <line className="revenue-line" x1="0" x2="28" y1="0" y2="0" />
        <text x="36" y="4">売上高</text>
        <line className="cost-line" x1="104" x2="132" y1="0" y2="0" />
        <text x="140" y="4">総費用</text>
      </g>
    </svg>
  );
}

function ExperienceChart({ initialCost, costReductionRate }: { initialCost: number; costReductionRate: number }) {
  const multipliers = [1, 2, 4, 8, 16];
  const costRetentionRate = 1 - costReductionRate / 100;
  const costs = multipliers.map((_, index) => initialCost * Math.pow(costRetentionRate, index));
  const width = 560;
  const height = 210;
  const margin = { top: 18, right: 20, bottom: 38, left: 60 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const x = (index: number) => margin.left + (index / (multipliers.length - 1)) * plotWidth;
  const maxCost = Math.max(initialCost, 1) * 1.08;
  const y = (value: number) => margin.top + plotHeight - (value / maxCost) * plotHeight;
  const points = costs.map((cost, index) => `${x(index)},${y(cost)}`).join(" ");

  return (
    <svg className="experience-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby="ec-title ec-desc">
      <title id="ec-title">累積生産量と単位コストの経験曲線</title>
      <desc id="ec-desc">
        2倍ごとのコスト低下率が{costReductionRate}%のとき、累積生産量が16倍になると、単位コストは{formatYen(initialCost)}から
        {formatYen(costs.at(-1) ?? 0)}になります。
      </desc>
      {[0, 0.5, 1].map((ratio) => (
        <g key={ratio}>
          <line className="chart-grid" x1={margin.left} x2={width - margin.right} y1={y(maxCost * ratio)} y2={y(maxCost * ratio)} />
          <text className="chart-axis-label" x={margin.left - 9} y={y(maxCost * ratio) + 4} textAnchor="end">
            {formatYen(maxCost * ratio)}
          </text>
        </g>
      ))}
      <polyline className="experience-line" points={points} />
      {costs.map((cost, index) => (
        <g key={multipliers[index]}>
          <circle className="experience-dot" cx={x(index)} cy={y(cost)} r="5" />
          <text className="chart-value" x={x(index)} y={y(cost) - 11} textAnchor="middle">
            {formatYen(cost)}
          </text>
          <text className="chart-axis-label" x={x(index)} y={height - 12} textAnchor="middle">
            {multipliers[index]}倍
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Home() {
  const [wtp, setWtp] = useState(1200);
  const [price, setPrice] = useState(800);
  const [variableCost, setVariableCost] = useState(400);
  const [quantity, setQuantity] = useState(10000);
  const [fixedCost, setFixedCost] = useState(2500000);
  const [costReductionRate, setCostReductionRate] = useState(20);
  const [activeScenario, setActiveScenario] = useState("標準ケース");
  const [copyState, setCopyState] = useState("結果をコピー");

  const metrics = useMemo(() => {
    const contribution = price - variableCost;
    const revenue = price * quantity;
    const operatingProfit = contribution * quantity - fixedCost;
    const breakEven = contribution > 0 ? fixedCost / contribution : Number.POSITIVE_INFINITY;
    const profitMargin = revenue > 0 ? operatingProfit / revenue : 0;
    const createdValue = wtp - variableCost;
    const customerSurplus = wtp - price;
    return { contribution, revenue, operatingProfit, breakEven, profitMargin, createdValue, customerSurplus };
  }, [wtp, price, variableCost, quantity, fixedCost]);

  const scaleMax = Math.max(wtp, price, variableCost, 1);
  const costWidth = (Math.min(variableCost, scaleMax) / scaleMax) * 100;
  const firmWidth = (Math.max(0, Math.min(price, scaleMax) - variableCost) / scaleMax) * 100;
  const customerWidth = (Math.max(0, Math.min(wtp, scaleMax) - price) / scaleMax) * 100;
  const isProfitable = metrics.operatingProfit >= 0;

  const insight = (() => {
    if (wtp < variableCost) return "WTPが単位変動費を下回り、取引前から価値創造が成立していません。";
    if (price > wtp) return "価格がWTPを上回っています。数量が維持される前提を疑う必要があります。";
    if (metrics.contribution <= 0) return "1個売るたびに損失が増えるため、販売量を増やしても固定費を回収できません。";
    if (metrics.breakEven === 0) return "固定費が0のため、最初の1個から利益に寄与します。";
    if (!isProfitable) {
      return `あと${number.format(Math.max(0, Math.ceil(metrics.breakEven - quantity)))}個で損益分岐点に到達します。`;
    }
    const cushion = ((quantity - metrics.breakEven) / metrics.breakEven) * 100;
    return `現在の販売量は損益分岐点を${number.format(Math.max(0, cushion))}%上回っています。`;
  })();

  const applyScenario = (scenario: Scenario) => {
    setActiveScenario(scenario.label);
    setWtp(scenario.wtp);
    setPrice(scenario.price);
    setVariableCost(scenario.variableCost);
    setQuantity(scenario.quantity);
    setFixedCost(scenario.fixedCost);
    setCostReductionRate(scenario.costReductionRate);
  };

  const copyResults = async () => {
    const text = [
      "収益構造シミュレーター結果",
      `WTP ${formatYen(wtp)} / 価格 ${formatYen(price)} / 単位変動費 ${formatYen(variableCost)}`,
      `販売数量 ${number.format(quantity)}個 / 固定費 ${formatYen(fixedCost)}`,
      `営業利益 ${formatYen(metrics.operatingProfit)}`,
      `損益分岐点 ${Number.isFinite(metrics.breakEven) ? `${number.format(Math.ceil(metrics.breakEven))}個` : "算出不可"}`,
      `売上高営業利益率 ${(metrics.profitMargin * 100).toFixed(1)}%`,
      `2倍ごとのコスト低下率 ${costReductionRate}%（習熟率・コスト残存率 ${100 - costReductionRate}%）`,
      `読み取り: ${insight}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopyState("コピーしました");
      window.setTimeout(() => setCopyState("結果をコピー"), 1800);
    } catch {
      setCopyState("コピーできませんでした");
      window.setTimeout(() => setCopyState("結果をコピー"), 1800);
    }
  };

  return (
    <main>
      <header className="hero">
        <div>
          <p className="eyebrow">経営戦略論・第13回</p>
          <h1>収益構造シミュレーター</h1>
          <p className="lead">WTP・価格・コスト・数量を動かして、価値が利益に変わる条件を確かめる。</p>
        </div>
        <div className="hero-actions">
          <Link className="canvas-link" href="/strategy-analysis-canvas">戦略分析キャンバス →</Link>
          <button className="copy-button" type="button" onClick={copyResults} aria-live="polite">
            {copyState}
          </button>
        </div>
      </header>

      <section className="scenario-strip" aria-labelledby="scenario-title">
        <div className="section-intro compact-intro">
          <p className="step-label">STEP 1</p>
          <h2 id="scenario-title">ケースを選ぶ</h2>
        </div>
        <div className="scenario-buttons">
          {scenarios.map((scenario) => (
            <button
              key={scenario.label}
              type="button"
              className="scenario-button"
              aria-pressed={activeScenario === scenario.label}
              onClick={() => applyScenario(scenario)}
            >
              <span>{scenario.label}</span>
              <small>{scenario.description}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="simulator-grid" aria-labelledby="inputs-title">
        <div className="controls-panel">
          <div className="section-intro">
            <p className="step-label">STEP 2</p>
            <h2 id="inputs-title">前提を動かす</h2>
          </div>
          <div className="control-group">
            <h3>価値と価格</h3>
            <RangeField label="WTP（支払意思額）" value={wtp} min={500} max={2500} step={50} suffix="yen" onChange={(value) => { setWtp(value); setActiveScenario(""); }} />
            <RangeField label="価格" value={price} min={100} max={2000} step={50} suffix="yen" onChange={(value) => { setPrice(value); setActiveScenario(""); }} />
            <RangeField label="単位変動費" value={variableCost} min={50} max={1500} step={50} suffix="yen" onChange={(value) => { setVariableCost(value); setActiveScenario(""); }} />
          </div>
          <div className="control-group">
            <h3>量と固定費</h3>
            <RangeField label="販売数量" value={quantity} min={500} max={30000} step={500} suffix="count" onChange={(value) => { setQuantity(value); setActiveScenario(""); }} />
            <RangeField label="固定費" value={fixedCost} min={0} max={10000000} step={250000} suffix="yen" onChange={(value) => { setFixedCost(value); setActiveScenario(""); }} />
          </div>
        </div>

        <div className="results-panel">
          <div className="section-intro result-heading">
            <div>
              <p className="step-label">STEP 3</p>
              <h2>結果を読む</h2>
            </div>
            <p className={`profit-status ${isProfitable ? "positive" : "negative"}`}>
              {isProfitable ? "黒字" : "赤字"}
            </p>
          </div>

          <div className="metric-grid">
            <article className="metric-card">
              <p>営業利益</p>
              <strong className={isProfitable ? "positive-text" : "negative-text"}>{formatYen(metrics.operatingProfit)}</strong>
              <small>（価格−単位変動費）×数量−固定費</small>
            </article>
            <article className="metric-card">
              <p>損益分岐点</p>
              <strong>{Number.isFinite(metrics.breakEven) ? `${number.format(Math.ceil(metrics.breakEven))}個` : "算出不可"}</strong>
              <small>固定費÷単位当たり限界利益</small>
            </article>
            <article className="metric-card">
              <p>売上高営業利益率</p>
              <strong>{(metrics.profitMargin * 100).toFixed(1)}%</strong>
              <small>営業利益÷売上高</small>
            </article>
          </div>

          <div className="value-section">
            <div className="visual-heading">
              <h3>1個あたりの価値は、誰のものになるか</h3>
              <p>創出価値 {formatYen(metrics.createdValue)}</p>
            </div>
            <div className="value-bar" aria-label={`単位変動費${formatYen(variableCost)}、企業の取り分${formatYen(metrics.contribution)}、顧客の取り分${formatYen(metrics.customerSurplus)}`}>
              <span className="cost-segment" style={{ width: `${costWidth}%` }} />
              <span className="firm-segment" style={{ width: `${firmWidth}%` }} />
              <span className="customer-segment" style={{ width: `${customerWidth}%` }} />
            </div>
            <div className="value-legend">
              <span><i className="cost-swatch" />コスト {formatYen(variableCost)}</span>
              <span><i className="firm-swatch" />企業の取り分 {formatYen(metrics.contribution)}</span>
              <span><i className="customer-swatch" />顧客の取り分 {formatYen(metrics.customerSurplus)}</span>
            </div>
          </div>

          <div className="chart-section">
            <div className="visual-heading">
              <h3>売上高と総費用</h3>
              <p>{insight}</p>
            </div>
            <BreakEvenChart price={price} variableCost={variableCost} fixedCost={fixedCost} quantity={quantity} breakEven={metrics.breakEven} />
          </div>
        </div>
      </section>

      <section className="experience-section" aria-labelledby="experience-title">
        <div className="experience-copy">
          <p className="step-label">発展</p>
          <h2 id="experience-title">経験曲線で、将来のコストを見る</h2>
          <p>累積生産量が2倍になるたび、単位コストが指定した割合だけ低下すると仮定する。</p>
          <RangeField label="2倍ごとのコスト低下率" value={costReductionRate} min={0} max={35} step={1} suffix="percent" onChange={(value) => { setCostReductionRate(value); setActiveScenario(""); }} />
          <p className="retention-note">対応する習熟率（コスト残存率）：{100 - costReductionRate}%</p>
          <p className="experience-insight">
            累積生産量が16倍になると、単位コストは{formatYen(variableCost)}から
            <strong>{formatYen(variableCost * Math.pow(1 - costReductionRate / 100, 4))}</strong>へ。
          </p>
        </div>
        <ExperienceChart initialCost={variableCost} costReductionRate={costReductionRate} />
      </section>

      <details className="assumptions">
        <summary>このシミュレーターの前提と限界</summary>
        <ul>
          <li>価格を変えても販売数量は自動では変化しない。需要への影響は利用者が数量に反映する。</li>
          <li>WTP・価格・単位変動費は、すべて同じ製品・期間・顧客を対象にしていると仮定する。</li>
          <li>経験曲線は将来を保証しない。市場変化、技術転換、競合の学習は別途検討する。</li>
        </ul>
      </details>
    </main>
  );
}
