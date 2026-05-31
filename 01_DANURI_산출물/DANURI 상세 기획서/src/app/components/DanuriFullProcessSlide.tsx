// DanuriFullProcessSlide.tsx
// "0. DANURI 전체 프로세스" — G1+G2 병렬 입력 → G3 merge → G4 단선 흐름

import svgPaths2 from "../../imports/svg-ys9bvnmsfm";
import { ProcessLeftPanel, LpStandardLegend } from "./ProcessLeftPanel";

const FP = "'Pretendard Variable', Pretendard, 'Noto Sans KR', sans-serif";
const FN = "'Noto Sans KR', sans-serif";
const FM = "'Monaco', 'Menlo', 'Consolas', monospace";

// ─── Scale ────────────────────────────────────────────────────────────────────
const S  = 2.65;
const LP = S * 0.78;

function px(n: number) { return Math.round(n * S); }
function lp(n: number) { return Math.round(n * LP); }
// 플로우차트 패널 전용 스케일
function fp(n: number) { return Math.round(n * S * 0.65); }

// ─── Process groups data ──────────────────────────────────────────────────────
const GROUPS = [
  {
    id: 1,
    step: "01",
    title: "회원가입 및 로그인",
    titleEn: "AUTH & LOGIN",
    accent: "#7c3aed",
    gradA: "#4c1d95", gradB: "#7c3aed",
    lightBg: "rgba(124,58,237,0.04)",
    innerBorder: "rgba(124,58,237,0.12)",
    badgeBg: "#ede9fe",
    badgeText: "#4c1d95",
    arrowCol: "#c4b5fd",
    nodes: [
      { label: "개별 사용자 회원가입",       num: "1.1" },
      { label: "계정 일괄 등록 및 배포",     num: "1.2" },
      { label: "통합 로그인 및 권한 라우팅", num: "1.3" },
    ],
  },
  {
    id: 2,
    step: "02",
    title: "프로젝트 관리",
    titleEn: "PROJECT MANAGEMENT",
    accent: "#3b82f6",
    gradA: "#1d4ed8", gradB: "#3b82f6",
    lightBg: "rgba(59,130,246,0.04)",
    innerBorder: "rgba(59,130,246,0.12)",
    badgeBg: "#dbeafe",
    badgeText: "#1e40af",
    arrowCol: "#93c5fd",
    nodes: [
      { label: "프로젝트 생성",      num: "2.1" },
      { label: "프로젝트 환경 설정", num: "2.2" },
      { label: "권한 및 멤버 관리",  num: "2.3" },
    ],
  },
  {
    id: 3,
    step: "03",
    title: "인시던트/SR 관리",
    titleEn: "SR MANAGEMENT",
    accent: "#10b981",
    gradA: "#059669", gradB: "#34d399",
    lightBg: "rgba(16,185,129,0.04)",
    innerBorder: "rgba(16,185,129,0.12)",
    badgeBg: "#d1fae5",
    badgeText: "#065f46",
    arrowCol: "#6ee7b7",
    nodes: [
      { label: "통합 대시보드 및 요청 조회", num: "3.1" },
      { label: "서비스 요청(SR) 등록",       num: "3.2" },
      { label: "티켓 접수 및 분류",           num: "3.3" },
      { label: "담당자 배정",                 num: "3.4" },
    ],
  },
  {
    id: 4,
    step: "04",
    title: "변경 관리",
    titleEn: "CHANGE MANAGEMENT",
    accent: "#f59e0b",
    gradA: "#b45309", gradB: "#fbbf24",
    lightBg: "rgba(245,158,11,0.04)",
    innerBorder: "rgba(245,158,11,0.12)",
    badgeBg: "#fef3c7",
    badgeText: "#78350f",
    arrowCol: "#fcd34d",
    nodes: [
      { label: "변경 계획 수립",              num: "4.1" },
      { label: "변경 승인 (CAB/ECAB)",        num: "4.2" },
      { label: "변경 작업 수행",              num: "4.3" },
      { label: "테스트 및 검증",              num: "4.4" },
      { label: "배포 결과 기록 및 티켓 종료", num: "4.5" },
    ],
  },
];

// ─── LEFT PANEL ───────────────────────────────────────────────────────────────

function LeftPanel() {
  return (
    <ProcessLeftPanel
      subject="시스템 관리자"
      version="v1.0 - 2026.03.03"
      screen="-"
      description="DANURI 관리자 시스템의 전체 프로세스 흐름을 정의합니다. 회원가입/로그인(G1)과 프로젝트 관리(G2)는 독립적으로 수행되며, 완료 후 모두 SR 관리(G3) 통합 대시보드로 라우팅됩니다. 이후 변경 관리(G4)로 이어지는 4개 그룹 구조입니다."
      legendTitle="범례"
    >
      <LpStandardLegend />
    </ProcessLeftPanel>
  );
}

// ─── GROUP CARD COMPONENTS ────────────────────────────────────────────────────

type GroupData = typeof GROUPS[number];

function StepNode({ node, group }: { node: GroupData["nodes"][number]; group: GroupData }) {
  return (
    <div style={{
      minHeight: fp(40),
      height: "auto",
      background: "#fff",
      borderRadius: fp(8),
      borderLeft: `${fp(3.5)}px solid ${group.accent}`,
      display: "flex", alignItems: "center",
      padding: `${fp(7)}px ${fp(12)}px ${fp(7)}px ${fp(10)}px`,
      gap: fp(8),
      width: "100%", boxSizing: "border-box",
      flexShrink: 0,
    }}>
      <span style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: group.badgeBg, color: group.badgeText,
        fontFamily: FM, fontSize: fp(8.5), fontWeight: 700,
        borderRadius: fp(4), padding: `${fp(2)}px ${fp(6)}px`,
        whiteSpace: "nowrap", flexShrink: 0, letterSpacing: "0.4px",
        border: `1px solid ${group.accent}22`,
      }}>{node.num}</span>
      <div style={{ width: 1, height: fp(14), background: "rgba(0,0,0,0.08)", flexShrink: 0 }} />
      <span style={{
        fontFamily: FN, fontSize: fp(11), fontWeight: 600, color: "#1f2937",
        flex: 1, wordBreak: "keep-all", lineHeight: 1.35,
      }}>{node.label}</span>
    </div>
  );
}

function StepArrow({ color }: { color: string }) {
  const h = fp(18);
  return (
    <div style={{ display: "flex", justifyContent: "center", height: h, alignItems: "center", flexShrink: 0 }}>
      <svg width={fp(10)} height={h} viewBox={`0 0 10 ${h}`} fill="none">
        <line x1="5" y1="0" x2="5" y2={h - 6} stroke={color} strokeWidth="1.8" strokeOpacity="0.55" />
        <path
          d={`M 2.5 ${h - 8} L 5 ${h - 1} L 7.5 ${h - 8}`}
          stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          strokeOpacity="0.75" fill="none"
        />
      </svg>
    </div>
  );
}

function GroupCard({ group }: { group: GroupData }) {
  return (
    <div style={{
      borderRadius: fp(14),
      overflow: "hidden",
      alignSelf: "center",
      width: "100%",
      boxShadow: "0 3px 14px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.05), 0 0 0 1px rgba(0,0,0,0.04)",
    }}>
      <div style={{
        height: fp(40),
        background: `linear-gradient(135deg, ${group.gradA} 0%, ${group.gradB} 100%)`,
        display: "flex", alignItems: "center", gap: fp(9),
        padding: `0 ${fp(12)}px`,
        flexShrink: 0,
        overflow: "hidden",
      }}>
        <div style={{
          width: fp(24), height: fp(24), borderRadius: fp(5),
          background: "rgba(255,255,255,0.22)",
          border: "1px solid rgba(255,255,255,0.35)",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <span style={{ fontFamily: FM, fontSize: fp(10), fontWeight: 700, color: "#fff", letterSpacing: "-0.5px" }}>
            {group.step}
          </span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontFamily: FN, fontSize: fp(11), fontWeight: 700, color: "#fff",
            lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {group.title}
          </p>
          <p style={{ fontFamily: FM, fontSize: fp(6.5), color: "rgba(255,255,255,0.6)", letterSpacing: "0.5px", marginTop: fp(2), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {group.titleEn}
          </p>
        </div>
        <div style={{
          background: "rgba(255,255,255,0.2)",
          borderRadius: fp(10), border: "1px solid rgba(255,255,255,0.28)",
          padding: `${fp(2)}px ${fp(7)}px`,
          flexShrink: 0,
        }}>
          <span style={{ fontFamily: FM, fontSize: fp(8), color: "rgba(255,255,255,0.92)", letterSpacing: "0.3px", whiteSpace: "nowrap" }}>
            {group.nodes.length} steps
          </span>
        </div>
      </div>
      <div style={{
        background: group.lightBg,
        borderTop: `1px solid ${group.innerBorder}`,
        padding: fp(10),
        display: "flex", flexDirection: "column",
      }}>
        {group.nodes.map((node, i) => (
          <div key={i}>
            <StepNode node={node} group={group} />
            {i < group.nodes.length - 1 && <StepArrow color={group.arrowCol} />}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── CONNECTOR: 단일 S-커브 (G3 → G4) ───────────────────────────────────────

function GroupConnector({
  fromY, toY, fromColor, toColor, label, svgH, w,
}: {
  fromY: number; toY: number;
  fromColor: string; toColor: string;
  label: string; svgH: number; w: number;
}) {
  const mx   = w * 0.5;
  const path = `M 0 ${fromY} C ${mx} ${fromY} ${mx} ${toY} ${w} ${toY}`;
  const ah   = fp(4.5);
  const midY = (fromY + toY) / 2;
  const bw   = fp(38); const bh = fp(13);
  const gid  = `connGrad_${label.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <div style={{ width: w, flexShrink: 0, height: svgH, alignSelf: "center" }}>
      <svg
        width={w} height={svgH} viewBox={`0 0 ${w} ${svgH}`}
        fill="none" style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor={fromColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor={toColor}   stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path d={path} stroke={fromColor} strokeWidth={fp(4)} opacity={0.07} />
        <path d={path} stroke={`url(#${gid})`} strokeWidth={fp(1.8)} />
        <circle cx={0} cy={fromY} r={fp(3)}   fill={fromColor} opacity={0.9} />
        <circle cx={0} cy={fromY} r={fp(5.5)} fill={fromColor} opacity={0.12} />
        <path
          d={`M ${w - ah} ${toY - ah * 0.7} L ${w} ${toY} L ${w - ah} ${toY + ah * 0.7}`}
          stroke={toColor} strokeWidth={fp(1.8)} strokeLinecap="round" strokeLinejoin="round"
        />
        <circle cx={w} cy={toY} r={fp(2.5)} fill={toColor} opacity={0.85} />
        <circle cx={w} cy={toY} r={fp(5)}   fill={toColor} opacity={0.12} />
        <rect x={mx - bw / 2} y={midY - bh / 2} width={bw} height={bh} rx={fp(4)} fill="white" />
        <rect x={mx - bw / 2} y={midY - bh / 2} width={bw} height={bh} rx={fp(4)} fill={fromColor} opacity={0.07} />
        <rect x={mx - bw / 2} y={midY - bh / 2} width={bw} height={bh} rx={fp(4)} stroke={fromColor} strokeWidth="0.8" opacity={0.45} />
        <text
          x={mx} y={midY + fp(3)} textAnchor="middle"
          fontFamily="'Noto Sans KR', 'Arial', sans-serif"
          fontSize={fp(7.5)} fill={fromColor}
        >{label}</text>
      </svg>
    </div>
  );
}

// ─── CONNECTOR: 듀얼 S-커브 (G1+G2 → G3 merge) ──────────────────────────────

function DualGroupConnector({
  fromY1, fromY2, toY,
  color1, color2, toColor,
  label1, label2,
  svgH, w,
}: {
  fromY1: number; fromY2: number; toY: number;
  color1: string; color2: string; toColor: string;
  label1: string; label2: string;
  svgH: number; w: number;
}) {
  const mx    = w * 0.62;
  const path1 = `M 0 ${fromY1} C ${mx} ${fromY1} ${mx} ${toY} ${w} ${toY}`;
  const path2 = `M 0 ${fromY2} C ${mx} ${fromY2} ${mx} ${toY} ${w} ${toY}`;
  const ah    = fp(4.5);
  const bw    = fp(40); const bh = fp(13);
  const lx    = w * 0.28;
  const mid1Y = fromY1 * 0.55 + toY * 0.45;
  const mid2Y = fromY2 * 0.55 + toY * 0.45;

  return (
    <div style={{ width: w, flexShrink: 0, height: svgH, alignSelf: "center" }}>
      <svg
        width={w} height={svgH} viewBox={`0 0 ${w} ${svgH}`}
        fill="none" style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <linearGradient id="dualGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor={color1}  stopOpacity="0.9" />
            <stop offset="100%" stopColor={toColor}  stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="dualGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor={color2}  stopOpacity="0.9" />
            <stop offset="100%" stopColor={toColor}  stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Curve 1: G1 → G3 */}
        <path d={path1} stroke={color1} strokeWidth={fp(4)} opacity={0.07} />
        <path d={path1} stroke="url(#dualGrad1)" strokeWidth={fp(1.8)} />
        <circle cx={0} cy={fromY1} r={fp(3)}   fill={color1} opacity={0.9} />
        <circle cx={0} cy={fromY1} r={fp(5.5)} fill={color1} opacity={0.12} />

        {/* Curve 2: G2 → G3 */}
        <path d={path2} stroke={color2} strokeWidth={fp(4)} opacity={0.07} />
        <path d={path2} stroke="url(#dualGrad2)" strokeWidth={fp(1.8)} />
        <circle cx={0} cy={fromY2} r={fp(3)}   fill={color2} opacity={0.9} />
        <circle cx={0} cy={fromY2} r={fp(5.5)} fill={color2} opacity={0.12} />

        {/* 공유 도착점 (merge) */}
        <path
          d={`M ${w - ah} ${toY - ah * 0.7} L ${w} ${toY} L ${w - ah} ${toY + ah * 0.7}`}
          stroke={toColor} strokeWidth={fp(1.8)} strokeLinecap="round" strokeLinejoin="round"
        />
        <circle cx={w} cy={toY} r={fp(3)} fill={toColor} opacity={0.85} />
        <circle cx={w} cy={toY} r={fp(6)} fill={toColor} opacity={0.12} />

        {/* 레이블 배지 1 */}
        <rect x={lx - bw / 2} y={mid1Y - bh / 2} width={bw} height={bh} rx={fp(4)} fill="white" />
        <rect x={lx - bw / 2} y={mid1Y - bh / 2} width={bw} height={bh} rx={fp(4)} fill={color1} opacity={0.07} />
        <rect x={lx - bw / 2} y={mid1Y - bh / 2} width={bw} height={bh} rx={fp(4)} stroke={color1} strokeWidth="0.8" opacity={0.45} />
        <text
          x={lx} y={mid1Y + fp(3)} textAnchor="middle"
          fontFamily="'Noto Sans KR', 'Arial', sans-serif"
          fontSize={fp(7.5)} fill={color1}
        >{label1}</text>

        {/* 레이블 배지 2 */}
        <rect x={lx - bw / 2} y={mid2Y - bh / 2} width={bw} height={bh} rx={fp(4)} fill="white" />
        <rect x={lx - bw / 2} y={mid2Y - bh / 2} width={bw} height={bh} rx={fp(4)} fill={color2} opacity={0.07} />
        <rect x={lx - bw / 2} y={mid2Y - bh / 2} width={bw} height={bh} rx={fp(4)} stroke={color2} strokeWidth="0.8" opacity={0.45} />
        <text
          x={lx} y={mid2Y + fp(3)} textAnchor="middle"
          fontFamily="'Noto Sans KR', 'Arial', sans-serif"
          fontSize={fp(7.5)} fill={color2}
        >{label2}</text>
      </svg>
    </div>
  );
}

// ─── FLOWCHART PANEL ─────────────────────────────────────────────────────────

function FlowchartPanel() {
  const HEADER_H  = fp(40);
  const NODE_H    = fp(40);
  const ARW_H     = fp(18);
  const NODES_PAD = fp(10);
  const COLSEP    = fp(16);   // G1 ↔ G2 사이 간격
  const CONN_W    = fp(50);
  const DUAL_W    = fp(70);

  const gH = (n: number) =>
    HEADER_H + NODES_PAD * 2 + n * NODE_H + (n - 1) * ARW_H;

  const g1H = gH(3);
  const g2H = gH(3);
  const g3H = gH(4);
  const g4H = gH(5);

  const LEFT_H = g1H + COLSEP + g2H;
  const MAX_H  = Math.max(LEFT_H, g3H, g4H);

  const g1Top = (MAX_H - LEFT_H) / 2;
  const g2Top = g1Top + g1H + COLSEP;
  const g3Top = (MAX_H - g3H) / 2;
  const g4Top = (MAX_H - g4H) / 2;

  const nodeY = (cardTop: number, idx: number) =>
    cardTop + HEADER_H + NODES_PAD + idx * (NODE_H + ARW_H) + NODE_H / 2;

  const y_G1_last  = nodeY(g1Top, 2);
  const y_G2_last  = nodeY(g2Top, 2);
  const y_G3_first = nodeY(g3Top, 0);
  const y_G3_last  = nodeY(g3Top, 3);
  const y_G4_first = nodeY(g4Top, 0);

  return (
    <div style={{
      flex: 1, minWidth: 0, height: "100%",
      background: "#f4f6fb",
      backgroundImage: `radial-gradient(circle, rgba(0,0,0,0.07) 1px, transparent 1px)`,
      backgroundSize: `${fp(18)}px ${fp(18)}px`,
      borderRight: `${px(0.667)}px solid #e8e8e8`,
      display: "flex", alignItems: "center",
      padding: `${fp(22)}px ${fp(16)}px`,
      gap: 0,
      overflow: "hidden",
    }}>

      {/* 좌측 열: G1 (위) + G2 (아래) */}
      <div style={{
        flex: 1, minWidth: 0,
        position: "relative",
        height: MAX_H,
        alignSelf: "center",
        flexShrink: 0,
      }}>
        <div style={{ position: "absolute", top: g1Top, left: 0, right: 0 }}>
          <GroupCard group={GROUPS[0]} />
        </div>
        <div style={{ position: "absolute", top: g2Top, left: 0, right: 0 }}>
          <GroupCard group={GROUPS[1]} />
        </div>
      </div>

      {/* 듀얼 커넥터: G1+G2 → G3 */}
      <DualGroupConnector
        fromY1={y_G1_last}
        fromY2={y_G2_last}
        toY={y_G3_first}
        color1={GROUPS[0].accent}
        color2={GROUPS[1].accent}
        toColor={GROUPS[2].accent}
        label1="1.3 → 3.1"
        label2="2.3 → 3.1"
        svgH={MAX_H}
        w={DUAL_W}
      />

      {/* G3 */}
      <div style={{ flex: 1, minWidth: 0 }}><GroupCard group={GROUPS[2]} /></div>

      {/* 단일 커넥터: G3 → G4 */}
      <GroupConnector
        fromY={y_G3_last} toY={y_G4_first}
        fromColor={GROUPS[2].accent} toColor={GROUPS[3].accent}
        label="3.4 → 4.1" svgH={MAX_H} w={CONN_W}
      />

      {/* G4 */}
      <div style={{ flex: 1, minWidth: 0 }}><GroupCard group={GROUPS[3]} /></div>
    </div>
  );
}

// ─── MAIN SLIDE ───────────────────────────────────────────────────────────────

export default function DanuriFullProcessSlide() {
  return (
    <div style={{
      width: "100%", height: "100%",
      background: "#fff",
      display: "flex", flexDirection: "column",
      overflow: "hidden",
      fontFamily: FP,
    }}>
      {/* 헤더 */}
      <div style={{
        height: px(34), flexShrink: 0,
        background: "#fff", borderBottom: `${px(0.667)}px solid #e5e7eb`,
        display: "flex", alignItems: "center", gap: px(8),
        paddingLeft: px(14),
      }}>
        <span style={{ fontFamily: FP, fontSize: px(13), fontWeight: 700, color: "#111" }}>Menu Structure</span>
        <div style={{ width: px(0.831), height: px(10), background: "#d9d9d9" }} />
        <span style={{ fontFamily: FP, fontSize: px(13), fontWeight: 700, color: "#226bef" }}>0. DANURI 전체 프로세스</span>
        <span style={{ fontFamily: FP, fontSize: px(13), color: "#9ca3af" }}>— 시스템 전체 프로세스 정의</span>
      </div>

      {/* 서브 캡션 */}
      <div style={{
        height: px(28), flexShrink: 0,
        background: "#fafafa", borderBottom: `${px(0.667)}px solid #f0f0f0`,
        display: "flex", alignItems: "center", paddingLeft: px(14),
      }}>
        <p style={{ fontFamily: FN, fontSize: px(10.5), color: "#9ca3af", letterSpacing: "0.3px" }}>
          DANURI 관리자 시스템 전체 프로세스의 흐름과 노드 구성 방식을 정의합니다
        </p>
      </div>

      {/* Body */}
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <LeftPanel />
        <FlowchartPanel />
      </div>
    </div>
  );
}
