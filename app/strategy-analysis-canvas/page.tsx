"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type ForceLevel = "未評価" | "弱い" | "中程度" | "強い";
type VrioValue = "未評価" | "はい" | "いいえ";
type EvidenceArea = "分析対象" | "外部・競争" | "経営資源" | "収益構造";

type ForceKey = "entry" | "suppliers" | "buyers" | "substitutes" | "rivalry";
type PestKey = "political" | "economic" | "social" | "technological";
type VrioKey = "valuable" | "rare" | "imitable" | "organized";

type Evidence = {
  id: string;
  area: EvidenceArea;
  sourceType: string;
  title: string;
  url: string;
  year: string;
  note: string;
};

type CanvasData = {
  caseName: string;
  analysisUnit: "事業" | "企業" | "産業";
  purpose: string;
  physicalDomain: string;
  functionalDomain: string;
  competitors: string;
  competitorBasis: string;
  pest: Record<PestKey, string>;
  forces: Record<ForceKey, { level: ForceLevel; note: string }>;
  positioning: string;
  resourceName: string;
  resourceEvidence: string;
  vrio: Record<VrioKey, VrioValue>;
  payer: string;
  chargeTarget: string;
  paymentTiming: string;
  repeatPattern: string;
  profitHypothesis: string;
  evidence: Evidence[];
};

const STORAGE_KEY = "strategy-analysis-canvas-v1";

const steps = [
  { label: "分析対象", short: "01" },
  { label: "外部・競争", short: "02" },
  { label: "経営資源", short: "03" },
  { label: "収益構造", short: "04" },
  { label: "根拠資料", short: "05" },
  { label: "統合", short: "06" },
];

const forceDefinitions: Array<{ key: ForceKey; label: string; prompt: string }> = [
  { key: "entry", label: "新規参入の脅威", prompt: "参入に必要な資本、規模、制度、ブランドは何か" },
  { key: "suppliers", label: "売り手の交渉力", prompt: "重要な投入物を誰が握り、切替は難しいか" },
  { key: "buyers", label: "買い手の交渉力", prompt: "顧客は集中しているか、価格に敏感か" },
  { key: "substitutes", label: "代替品の脅威", prompt: "同じ顧客機能を別の方法で満たす選択肢は何か" },
  { key: "rivalry", label: "既存企業間の競争", prompt: "成長率、固定費、差別化、撤退障壁はどうか" },
];

const pestDefinitions: Array<{ key: PestKey; label: string; prompt: string }> = [
  { key: "political", label: "P｜政治・制度", prompt: "規制、政策、標準、税制の変化" },
  { key: "economic", label: "E｜経済", prompt: "景気、金利、為替、所得、原材料価格" },
  { key: "social", label: "S｜社会", prompt: "人口、生活様式、価値観、顧客行動" },
  { key: "technological", label: "T｜技術", prompt: "代替技術、普及速度、知財、インフラ" },
];

const vrioDefinitions: Array<{ key: VrioKey; label: string; question: string }> = [
  { key: "valuable", label: "V｜価値", question: "機会の活用または脅威の抑制に役立つか" },
  { key: "rare", label: "R｜希少性", question: "現在の競合が広く保有していないか" },
  { key: "imitable", label: "I｜模倣困難性", question: "経路依存性・因果曖昧性・社会的複雑性があるか" },
  { key: "organized", label: "O｜組織", question: "価値を引き出す制度・活動・意思決定があるか" },
];

const emptyEvidence = (): Evidence => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  area: "分析対象",
  sourceType: "有価証券報告書",
  title: "",
  url: "",
  year: "",
  note: "",
});

const initialData: CanvasData = {
  caseName: "",
  analysisUnit: "事業",
  purpose: "",
  physicalDomain: "",
  functionalDomain: "",
  competitors: "",
  competitorBasis: "",
  pest: { political: "", economic: "", social: "", technological: "" },
  forces: {
    entry: { level: "未評価", note: "" },
    suppliers: { level: "未評価", note: "" },
    buyers: { level: "未評価", note: "" },
    substitutes: { level: "未評価", note: "" },
    rivalry: { level: "未評価", note: "" },
  },
  positioning: "",
  resourceName: "",
  resourceEvidence: "",
  vrio: { valuable: "未評価", rare: "未評価", imitable: "未評価", organized: "未評価" },
  payer: "",
  chargeTarget: "",
  paymentTiming: "",
  repeatPattern: "",
  profitHypothesis: "",
  evidence: [emptyEvidence()],
};

function classifyVrio(vrio: CanvasData["vrio"]) {
  if (Object.values(vrio).includes("未評価")) return "判定保留";
  if (vrio.valuable === "いいえ") return "競争劣位の可能性";
  if (vrio.rare === "いいえ") return "競争均衡";
  if (vrio.imitable === "いいえ") return "一時的競争優位の候補";
  if (vrio.organized === "いいえ") return "未活用の競争優位";
  return "持続的競争優位の候補";
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
  multiline?: boolean;
}) {
  return (
    <label className="canvas-field">
      <span>{label}</span>
      {multiline ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={3} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export default function StrategyAnalysisCanvas() {
  const [activeStep, setActiveStep] = useState(0);
  const [data, setData] = useState<CanvasData>(initialData);
  const [ready, setReady] = useState(false);
  const [copyLabel, setCopyLabel] = useState("分析結果をコピー");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CanvasData>;
        // Reading a device-local draft is the one intentional client hydration update.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData({
          ...initialData,
          ...parsed,
          pest: { ...initialData.pest, ...parsed.pest },
          forces: { ...initialData.forces, ...parsed.forces },
          vrio: { ...initialData.vrio, ...parsed.vrio },
          evidence: parsed.evidence?.length ? parsed.evidence : initialData.evidence,
        });
      }
    } catch {
      // A malformed local draft should not block a fresh canvas.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, ready]);

  const progress = useMemo(() => {
    const evaluatedForces = forceDefinitions.filter(({ key }) => data.forces[key].level !== "未評価").length;
    const completedVrio = Object.values(data.vrio).filter((value) => value !== "未評価").length;
    const completeEvidence = data.evidence.filter((item) => item.title && item.url && item.note).length;
    const checks = [
      data.caseName,
      data.purpose,
      data.functionalDomain,
      data.competitors,
      data.competitorBasis,
      Object.values(data.pest).some(Boolean),
      evaluatedForces >= 3,
      data.positioning,
      data.resourceName,
      data.resourceEvidence,
      completedVrio === 4,
      data.payer,
      data.chargeTarget,
      data.paymentTiming,
      data.profitHypothesis,
      completeEvidence > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [data]);

  const issues = useMemo(() => {
    const next: string[] = [];
    if (!data.caseName) next.push("分析する企業・事業を一つに固定する");
    if (!data.purpose) next.push("分析目的を一文で置く");
    if (!data.functionalDomain) next.push("顧客機能でドメインを定義する");
    if (data.competitors && !data.competitorBasis) next.push("競争相手を選んだ根拠を示す");
    if (data.analysisUnit === "企業" && forceDefinitions.some(({ key }) => data.forces[key].level !== "未評価")) {
      next.push("ファイブフォースでは企業全体ではなく、対象事業が属する産業を主語にする");
    }
    forceDefinitions.forEach(({ key, label }) => {
      if (data.forces[key].level !== "未評価" && !data.forces[key].note) next.push(`${label}の判定根拠を記す`);
    });
    if (data.resourceName && Object.values(data.vrio).includes("未評価")) next.push("VRIOの未評価項目を確認する");
    if (data.profitHypothesis && (!data.payer || !data.chargeTarget)) next.push("利益仮説を、誰が何に支払うかへ分解する");
    if (!data.evidence.some((item) => item.title && item.url && item.note)) next.push("主張・出所・URLがそろった根拠資料を1件以上登録する");
    return next;
  }, [data]);

  const vrioResult = classifyVrio(data.vrio);
  const strongForces = forceDefinitions.filter(({ key }) => data.forces[key].level === "強い").map(({ label }) => label);
  const evidenceCount = (area: EvidenceArea) => data.evidence.filter((item) => item.area === area && item.title && item.url).length;

  const setField = <K extends keyof CanvasData>(key: K, value: CanvasData[K]) => {
    setData((current) => ({ ...current, [key]: value }));
  };

  const updateForce = (key: ForceKey, patch: Partial<CanvasData["forces"][ForceKey]>) => {
    setData((current) => ({
      ...current,
      forces: { ...current.forces, [key]: { ...current.forces[key], ...patch } },
    }));
  };

  const updateEvidence = (id: string, patch: Partial<Evidence>) => {
    setData((current) => ({
      ...current,
      evidence: current.evidence.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const copySummary = async () => {
    const forceLines = forceDefinitions.map(({ key, label }) => `- ${label}: ${data.forces[key].level}｜${data.forces[key].note || "根拠未入力"}`);
    const evidenceLines = data.evidence
      .filter((item) => item.title || item.url || item.note)
      .map((item) => `- [${item.area}] ${item.title || "資料名未入力"} (${item.year || "年不明"}) ${item.url}\n  - ${item.note || "対応する主張未入力"}`);
    const text = [
      `# 戦略分析キャンバス｜${data.caseName || "対象未設定"}`,
      `- 分析単位: ${data.analysisUnit}`,
      `- 分析目的: ${data.purpose || "未入力"}`,
      `- 物理的ドメイン: ${data.physicalDomain || "未入力"}`,
      `- 機能的ドメイン: ${data.functionalDomain || "未入力"}`,
      `- 競争相手: ${data.competitors || "未入力"}`,
      "",
      "## 外部・競争",
      ...forceLines,
      `- 競争上の位置づけ: ${data.positioning || "未入力"}`,
      "",
      "## 経営資源",
      `- 資源・能力: ${data.resourceName || "未入力"}`,
      `- VRIO判定: ${vrioResult}`,
      `- 根拠: ${data.resourceEvidence || "未入力"}`,
      "",
      "## 収益構造",
      `- 誰が支払うか: ${data.payer || "未入力"}`,
      `- 何に支払うか: ${data.chargeTarget || "未入力"}`,
      `- いつ支払うか: ${data.paymentTiming || "未入力"}`,
      `- 利益仮説: ${data.profitHypothesis || "未入力"}`,
      "",
      "## 根拠資料",
      ...(evidenceLines.length ? evidenceLines : ["- 未登録"]),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel("コピーしました");
    } catch {
      setCopyLabel("コピーできませんでした");
    }
    window.setTimeout(() => setCopyLabel("分析結果をコピー"), 1800);
  };

  const renderStep = () => {
    if (activeStep === 0) {
      return (
        <section className="canvas-workspace" aria-labelledby="target-heading">
          <div className="workspace-heading">
            <p>第4回｜分析対象の設計</p>
            <h2 id="target-heading">分析の主語と境界を固定する</h2>
            <span>何を、何のために、誰と比べるのかを先に決める。</span>
          </div>
          <div className="canvas-form-grid">
            <Field label="企業・事業名" value={data.caseName} onChange={(value) => setField("caseName", value)} placeholder="例：〇〇社の国内△△事業" />
            <label className="canvas-field">
              <span>分析単位</span>
              <select value={data.analysisUnit} onChange={(event) => setField("analysisUnit", event.target.value as CanvasData["analysisUnit"])}>
                <option>事業</option><option>企業</option><option>産業</option>
              </select>
              <small>全社の数字で個別事業を説明しない</small>
            </label>
            <div className="wide-field"><Field label="分析目的" value={data.purpose} onChange={(value) => setField("purpose", value)} placeholder="例：この事業の利益率が競合より高い理由を説明する" multiline /></div>
            <Field label="物理的ドメイン" value={data.physicalDomain} onChange={(value) => setField("physicalDomain", value)} placeholder="製品・技術で言うと何屋か" />
            <Field label="機能的ドメイン" value={data.functionalDomain} onChange={(value) => setField("functionalDomain", value)} placeholder="顧客が片づけたい用事で言うと何屋か" />
            <Field label="主な競争相手" value={data.competitors} onChange={(value) => setField("competitors", value)} placeholder="同一製品・代替品・予算競争から検討" />
            <Field label="競争相手と判断した根拠" value={data.competitorBasis} onChange={(value) => setField("competitorBasis", value)} placeholder="顧客用途、価格帯、企業開示など" multiline />
          </div>
        </section>
      );
    }

    if (activeStep === 1) {
      return (
        <section className="canvas-workspace" aria-labelledby="external-heading">
          <div className="workspace-heading">
            <p>第5〜8回｜外部要因の分析</p>
            <h2 id="external-heading">変化と競争圧力を分けて読む</h2>
            <span>点数化せず、方向・強さ・根拠を言葉で残す。</span>
          </div>
          <h3 className="subsection-title">PEST：重要な変化</h3>
          <div className="pest-grid">
            {pestDefinitions.map(({ key, label, prompt }) => (
              <Field key={key} label={label} value={data.pest[key]} onChange={(value) => setData((current) => ({ ...current, pest: { ...current.pest, [key]: value } }))} placeholder={prompt} multiline />
            ))}
          </div>
          <h3 className="subsection-title">ファイブフォース：産業の平均的な利益ポテンシャル</h3>
          <div className="force-list">
            {forceDefinitions.map(({ key, label, prompt }) => (
              <article className="force-row" key={key}>
                <div>
                  <label className="canvas-field compact-field">
                    <span>{label}</span>
                    <select value={data.forces[key].level} onChange={(event) => updateForce(key, { level: event.target.value as ForceLevel })}>
                      <option>未評価</option><option>弱い</option><option>中程度</option><option>強い</option>
                    </select>
                  </label>
                </div>
                <Field label="判断の根拠" value={data.forces[key].note} onChange={(value) => updateForce(key, { note: value })} placeholder={prompt} multiline />
              </article>
            ))}
          </div>
          <Field label="競争上の位置づけ" value={data.positioning} onChange={(value) => setField("positioning", value)} placeholder="同じ産業内で、誰に・どの価値を・どんな活動で提供しているか" multiline />
        </section>
      );
    }

    if (activeStep === 2) {
      return (
        <section className="canvas-workspace" aria-labelledby="resource-heading">
          <div className="workspace-heading">
            <p>第12回｜経営資源の分析</p>
            <h2 id="resource-heading">強みを名詞で終わらせず、VRIOで診断する</h2>
            <span>資源があることと、競争優位として機能することを分ける。</span>
          </div>
          <div className="canvas-form-grid">
            <Field label="分析する資源・能力" value={data.resourceName} onChange={(value) => setField("resourceName", value)} placeholder="例：販売データを商品開発へ戻す組織能力" />
            <Field label="その存在を示す事実" value={data.resourceEvidence} onChange={(value) => setField("resourceEvidence", value)} placeholder="活動、投資、制度、蓄積期間を具体的に" multiline />
          </div>
          <div className="vrio-grid">
            {vrioDefinitions.map(({ key, label, question }) => (
              <label className="vrio-item" key={key}>
                <span>{label}</span>
                <small>{question}</small>
                <select value={data.vrio[key]} onChange={(event) => setData((current) => ({ ...current, vrio: { ...current.vrio, [key]: event.target.value as VrioValue } }))}>
                  <option>未評価</option><option>はい</option><option>いいえ</option>
                </select>
              </label>
            ))}
          </div>
          <div className="vrio-result">
            <span>現在の診断</span>
            <strong>{vrioResult}</strong>
            <p>診断は結論ではない。各判定を一次資料と競合比較で再検証する。</p>
          </div>
        </section>
      );
    }

    if (activeStep === 3) {
      return (
        <section className="canvas-workspace" aria-labelledby="revenue-heading">
          <div className="workspace-heading">
            <p>第13回｜収益構造の分析</p>
            <h2 id="revenue-heading">価値を、支払いと利益へ橋渡しする</h2>
            <span>売上規模だけでなく、誰が・何に・いつ・何回支払うかを見る。</span>
          </div>
          <div className="canvas-form-grid">
            <Field label="誰が支払うか" value={data.payer} onChange={(value) => setField("payer", value)} placeholder="利用者、広告主、取引事業者など" />
            <Field label="何に対して支払うか" value={data.chargeTarget} onChange={(value) => setField("chargeTarget", value)} placeholder="本体、利用権、消耗品、成果、知財など" />
            <Field label="いつ支払うか" value={data.paymentTiming} onChange={(value) => setField("paymentTiming", value)} placeholder="購入時、月額、従量、成功時など" />
            <Field label="何回・どれだけ続くか" value={data.repeatPattern} onChange={(value) => setField("repeatPattern", value)} placeholder="単発、継続、更新、クロスセルなど" />
            <div className="wide-field"><Field label="利益が生まれる仕組みの仮説" value={data.profitHypothesis} onChange={(value) => setField("profitHypothesis", value)} placeholder="外部環境・競争上の位置・経営資源が、WTP・価格・コスト・数量のどこへ効くか" multiline /></div>
          </div>
          <Link className="simulator-callout" href="/" target="_blank" rel="noreferrer">
            <span>数値で検証する</span>
            <strong>収益構造シミュレーターを開く →</strong>
          </Link>
        </section>
      );
    }

    if (activeStep === 4) {
      return (
        <section className="canvas-workspace" aria-labelledby="evidence-heading">
          <div className="workspace-heading">
            <p>全回共通｜分析の作法</p>
            <h2 id="evidence-heading">主張と根拠資料を結びつける</h2>
            <span>資料を集めるだけでなく、どの主張を支えるかまで記録する。</span>
          </div>
          <div className="evidence-list">
            {data.evidence.map((item, index) => (
              <article className="evidence-item" key={item.id}>
                <div className="evidence-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="evidence-fields">
                  <label className="canvas-field compact-field"><span>分析領域</span><select value={item.area} onChange={(event) => updateEvidence(item.id, { area: event.target.value as EvidenceArea })}><option>分析対象</option><option>外部・競争</option><option>経営資源</option><option>収益構造</option></select></label>
                  <label className="canvas-field compact-field"><span>資料種別</span><select value={item.sourceType} onChange={(event) => updateEvidence(item.id, { sourceType: event.target.value })}><option>有価証券報告書</option><option>統合報告書</option><option>決算資料</option><option>企業ウェブサイト</option><option>公的統計</option><option>学術文献</option><option>報道</option><option>その他</option></select></label>
                  <Field label="資料名" value={item.title} onChange={(value) => updateEvidence(item.id, { title: value })} placeholder="発行主体と資料名" />
                  <Field label="年" value={item.year} onChange={(value) => updateEvidence(item.id, { year: value })} placeholder="2026" />
                  <div className="wide-field"><Field label="URL" value={item.url} onChange={(value) => updateEvidence(item.id, { url: value })} placeholder="https://..." /></div>
                  <div className="wide-field"><Field label="この資料が支える主張" value={item.note} onChange={(value) => updateEvidence(item.id, { note: value })} placeholder="数値・引用・比較対象と、それが何を示すか" multiline /></div>
                </div>
                {data.evidence.length > 1 && <button className="remove-evidence" type="button" onClick={() => setData((current) => ({ ...current, evidence: current.evidence.filter((evidence) => evidence.id !== item.id) }))}>削除</button>}
              </article>
            ))}
          </div>
          <button className="add-evidence" type="button" onClick={() => setData((current) => ({ ...current, evidence: [...current.evidence, emptyEvidence()] }))}>＋ 根拠資料を追加</button>
        </section>
      );
    }

    return (
      <section className="canvas-workspace integration-workspace" aria-labelledby="integration-heading">
        <div className="workspace-heading">
          <p>第13〜14回｜統合と総括</p>
          <h2 id="integration-heading">外部環境から利益まで、因果でつなぐ</h2>
          <span>各箱の文章がつながらない場合は、分析単位か根拠を見直す。</span>
        </div>
        <div className="strategy-map">
          <article>
            <span>外部環境・産業構造</span>
            <strong>{strongForces.length ? strongForces.join("・") : "強い競争圧力を未特定"}</strong>
            <p>{Object.values(data.pest).filter(Boolean)[0] || "重要なPEST変化を入力する"}</p>
            <small>根拠 {evidenceCount("外部・競争")}件</small>
          </article>
          <b aria-hidden="true">→</b>
          <article>
            <span>競争上の位置</span>
            <strong>{data.competitors || "競争相手を未特定"}</strong>
            <p>{data.positioning || "誰に・どの価値を・どんな活動で提供するか"}</p>
            <small>機能的ドメイン：{data.functionalDomain || "未入力"}</small>
          </article>
          <b aria-hidden="true">→</b>
          <article>
            <span>経営資源</span>
            <strong>{data.resourceName || "資源・能力を未特定"}</strong>
            <p>{vrioResult}</p>
            <small>根拠 {evidenceCount("経営資源")}件</small>
          </article>
          <b aria-hidden="true">→</b>
          <article>
            <span>収益構造</span>
            <strong>{data.chargeTarget || "課金対象を未特定"}</strong>
            <p>{data.profitHypothesis || "利益が生まれる仕組みを一文で置く"}</p>
            <small>根拠 {evidenceCount("収益構造")}件</small>
          </article>
        </div>
        <div className="integration-conclusion">
          <span>分析対象</span>
          <h3>{data.caseName || "企業・事業名を入力してください"}</h3>
          <p>{data.purpose || "分析目的が入ると、この戦略マップで何を説明すべきかが明確になります。"}</p>
        </div>
      </section>
    );
  };

  return (
    <main className="canvas-page">
      <header className="canvas-hero">
        <div>
          <Link href="/">← 収益構造シミュレーター</Link>
          <p>経営戦略論｜第4〜13回</p>
          <h1>戦略分析キャンバス</h1>
          <span>一つの企業・事業を、根拠とともに最後まで追いかける。</span>
        </div>
        <div className="canvas-actions">
          <small>{ready ? "この端末に自動保存" : "下書きを確認中"}</small>
          <button type="button" onClick={copySummary}>{copyLabel}</button>
        </div>
      </header>

      <div className="canvas-progress" aria-label={`入力進捗 ${progress}%`}>
        <div><span>分析の完成度</span><strong>{progress}%</strong></div>
        <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
      </div>

      <nav className="canvas-steps" aria-label="分析ステップ">
        {steps.map((step, index) => (
          <button key={step.label} type="button" aria-current={activeStep === index ? "step" : undefined} onClick={() => setActiveStep(index)}>
            <span>{step.short}</span>{step.label}
          </button>
        ))}
      </nav>

      <div className="canvas-layout">
        {renderStep()}
        <aside className="analysis-coach" aria-labelledby="coach-heading">
          <div className="coach-heading"><span>分析コーチ</span><strong id="coach-heading">次に確認すること</strong></div>
          {issues.length ? (
            <ol>{issues.slice(0, 6).map((issue) => <li key={issue}>{issue}</li>)}</ol>
          ) : (
            <p className="all-clear">主要項目がそろいました。統合マップの因果関係を言葉で説明してみてください。</p>
          )}
          <div className="coach-snapshot">
            <span>現在の主語</span>
            <strong>{data.caseName || "未設定"}</strong>
            <small>{data.analysisUnit}レベル</small>
          </div>
          <div className="coach-snapshot">
            <span>VRIO診断</span>
            <strong>{vrioResult}</strong>
            <small>{data.resourceName || "資源・能力を未設定"}</small>
          </div>
        </aside>
      </div>

      <div className="canvas-pagination">
        <button type="button" disabled={activeStep === 0} onClick={() => setActiveStep((current) => Math.max(0, current - 1))}>← 前へ</button>
        <span>{activeStep + 1} / {steps.length}</span>
        <button type="button" disabled={activeStep === steps.length - 1} onClick={() => setActiveStep((current) => Math.min(steps.length - 1, current + 1))}>次へ →</button>
      </div>
    </main>
  );
}
