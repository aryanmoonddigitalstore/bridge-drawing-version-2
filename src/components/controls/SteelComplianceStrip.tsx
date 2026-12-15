import React from 'react';
import { AlertTriangle, CheckCircle2, FileText, Layers, X } from 'lucide-react';
import {
  HandoverSpanGroup,
  ParsedHandoverSummary,
} from '../../model/designLineHandover';
import { ZoneComplianceResult } from '../../model/rebarAutoSizer';

interface SteelComplianceStripProps {
  handover: ParsedHandoverSummary | null;
  activeSpanGroupIdx: number;
  onSelectSpanGroup: (idx: number) => void;
  complianceResults: ZoneComplianceResult[];
  refPdfPath?: string;
  onClearHandover: () => void;
}

export const SteelComplianceStrip: React.FC<SteelComplianceStripProps> = ({
  handover,
  activeSpanGroupIdx,
  onSelectSpanGroup,
  complianceResults,
  refPdfPath,
  onClearHandover,
}) => {
  if (!handover && !refPdfPath) return null;

  const hasDeficit = complianceResults.some((r) => r.status === 'DEFICIT');

  return (
    <div className="no-print px-5 py-1.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
      <div className="flex flex-wrap items-center gap-2">
        {handover && (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Layers className="w-3.5 h-3.5 text-blue-700" />
              {handover.projectName}
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700">
                {handover.bridgeType}
              </span>
            </span>

            {handover.isMixedBridge && handover.spanGroups.length > 1 && (
              <div className="inline-flex items-center gap-1 pl-2 border-l border-slate-300">
                <span className="text-[11px] text-slate-500 font-medium">Span Groups:</span>
                {handover.spanGroups.map((grp: HandoverSpanGroup, idx: number) => (
                  <button
                    key={grp.groupId}
                    type="button"
                    onClick={() => onSelectSpanGroup(idx)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      idx === activeSpanGroupIdx
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>
            )}

            {complianceResults.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-slate-300">
                {complianceResults.map((res) => (
                  <span
                    key={res.id}
                    title={`${res.label} (${res.ircClause ?? 'IRC:112'}): Provided ${res.astProv} ${res.unit} vs Required ${res.astReq} ${res.unit}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] border ${
                      res.status === 'PASS'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-rose-50 text-rose-800 border-rose-400 font-semibold'
                    }`}
                  >
                    {res.status === 'PASS' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-3 h-3 text-rose-600" />
                    )}
                    {res.zone}: {res.barSummary} ({res.astProv}/{res.astReq} {res.unit}{' '}
                    {res.marginPct >= 0 ? `+${res.marginPct}%` : `${res.marginPct}%`})
                  </span>
                ))}
              </div>
            )}

            {hasDeficit && (
              <span className="text-[11px] font-semibold text-rose-700">
                Under-reinforced zone detected — increase bar dia or tighten spacing!
              </span>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {refPdfPath && (
          <a
            href={refPdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700 hover:border-slate-500 hover:text-slate-900 font-medium text-[11px]"
          >
            <FileText className="w-3 h-3" />
            Reference PDF
          </a>
        )}
        {handover && (
          <button
            type="button"
            onClick={onClearHandover}
            title="Clear imported Design Line handover"
            className="p-0.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
