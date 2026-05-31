import React from 'react';
import { ArrowUpRight, ArrowDownRight, FileText, Loader2, AlertTriangle, ClipboardCheck } from 'lucide-react';
import { KpiMetric } from '../data/mockData';

interface KpiTilesProps {
  metrics: KpiMetric[];
  onSelect?: (key: KpiMetric['key']) => void;
}

const toneStyles: Record<KpiMetric['tone'], { value: string; accent: string; bar: string }> = {
  navy:   { value: '#1e3a5f', accent: '#1e3a5f', bar: '#1e3a5f' },
  slate:  { value: '#1e3a5f', accent: '#475569', bar: '#94a3b8' },
  danger: { value: '#b91c1c', accent: '#b91c1c', bar: '#dc2626' },
  warn:   { value: '#1e3a5f', accent: '#4b5563', bar: '#94a3b8' },
};

const iconFor: Record<KpiMetric['key'], React.ReactNode> = {
  newSr:      <FileText size={14} />,
  inProgress: <Loader2 size={14} />,
  slaRisk:    <AlertTriangle size={14} />,
  cabPending: <ClipboardCheck size={14} />,
};

export function KpiTiles({ metrics, onSelect }: KpiTilesProps) {
  return (
    <div className="grid grid-cols-4 gap-3">
      {metrics.map(m => {
        const tone = toneStyles[m.tone];
        return (
          <button
            key={m.key}
            onClick={() => onSelect?.(m.key)}
            className="text-left bg-white rounded border border-[#e5e7eb] hover:border-[#1e3a5f] transition-colors overflow-hidden flex flex-col"
          >
            <div className="h-[3px]" style={{ background: tone.bar }} />
            <div className="px-3 py-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[#4b5563]" style={{ color: tone.accent }}>
                  {iconFor[m.key]}
                  <span className="text-[12px] font-semibold">{m.label}</span>
                </div>
                {m.trend && (
                  <span
                    className="flex items-center gap-0.5 text-[11px] font-semibold"
                    style={{ color: m.trend.positive ? '#15803d' : '#b91c1c' }}
                  >
                    {m.trend.positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                    {Math.abs(m.trend.delta)}%
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-[26px] font-bold leading-none tabular-nums" style={{ color: tone.value }}>
                  {m.value}
                </span>
                <span className="text-[11px] text-[#6b7280]">{m.sub}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
