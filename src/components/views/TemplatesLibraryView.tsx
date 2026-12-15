import React, { useMemo } from 'react';
import { ArrowRight, FileUp, Layers, Trash2 } from 'lucide-react';
import { BRIDGE_SHEETS_CATALOG, BridgeSheetId } from '../../model/bridgeSuiteParams';
import { DeclarativeBridgeTemplate } from '../../model/bridgeTemplates';
import {
  COMPOSITE_SHEETS_CATALOG,
  CompositeSheetId,
} from '../../model/compositeBridgeSuite';

export type ActiveBridgeTemplateId = 'psc-l-girder' | 'composite-steel-bridge' | string;

interface TemplatesLibraryViewProps {
  activeTemplateId: ActiveBridgeTemplateId;
  activeSheetId?: BridgeSheetId;
  activeCompositeSheetId?: CompositeSheetId;
  builtinDeclarativeTemplates: DeclarativeBridgeTemplate[];
  customTemplates: DeclarativeBridgeTemplate[];
  onSelectTemplate: (id: ActiveBridgeTemplateId, sheetId?: BridgeSheetId) => void;
  onSelectCompositeSheet?: (sheetId: CompositeSheetId) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onOpenAiTemplateGenerator: (prefillBrief?: string) => void;
}

interface CatalogItem {
  id: string;
  name: string;
  bridgeType: string;
  viewsSummary: string;
  varCountLabel: string;
  lispCommand: string;
  isCustom: boolean;
  suiteKind: 'psc' | 'composite' | null;
}

export const TemplatesLibraryView: React.FC<TemplatesLibraryViewProps> = ({
  activeTemplateId,
  activeSheetId,
  activeCompositeSheetId,
  builtinDeclarativeTemplates,
  customTemplates,
  onSelectTemplate,
  onSelectCompositeSheet,
  onDeleteCustomTemplate,
  onOpenAiTemplateGenerator,
}) => {
  const items = useMemo<CatalogItem[]>(() => {
    const compositeBase: CatalogItem = {
      id: 'composite-steel-bridge',
      name: 'Composite Steel Plate Girder Bridge — Complete 15-Sheet Set',
      bridgeType: 'Unified 15-Sheet Suite (All 15 Reference Drawings)',
      viewsSummary:
        '15 Synchronized CAD Sheets · GAD, Deck Slab, Section 1, Top Plan, Foundation Plan, 5 Abutment Sheets & 5 Pier Sheets + Vector Reference PDFs',
      varCountLabel: '62 shared + rebar vars',
      lispCommand: 'c:CSBGAD..c:CSBPR5',
      isCustom: false,
      suiteKind: 'composite',
    };

    const pscBase: CatalogItem = {
      id: 'psc-l-girder',
      name: '45.0m PSC I-Girder Bridge — Complete 10-Sheet Set',
      bridgeType: 'Unified 10-Sheet Suite',
      viewsSummary:
        '10 Synchronized CAD Sheets · Shared Common Dimensions, Rebar, Prestress Cables & Bearing Forces',
      varCountLabel: '30 shared + sheet vars',
      lispCommand: 'c:SSDIM1..c:BRGFORCE',
      isCustom: false,
      suiteKind: 'psc',
    };

    const mapped = [...builtinDeclarativeTemplates, ...customTemplates].map((t) => ({
      id: t.id,
      name: t.name,
      bridgeType: t.bridgeType,
      viewsSummary: `${t.views.length} Views · Schedule & Notes`,
      varCountLabel: `${t.variables.length} variables`,
      lispCommand: `c:${t.lispCommand}`,
      isCustom: t.source === 'ai-generated',
      suiteKind: null,
    }));

    return [compositeBase, pscBase, ...mapped];
  }, [builtinDeclarativeTemplates, customTemplates]);

  return (
    <div className="flex-1 bg-white border border-slate-200 rounded-lg p-5 space-y-5 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-base font-bold text-slate-900">Bridge Templates</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{items.length}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenAiTemplateGenerator()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <FileUp className="w-3.5 h-3.5" />
          New Template from PDF / AI
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
        {items.map((item) => {
          const isActive = item.id === activeTemplateId;
          return (
            <div
              key={item.id}
              className={`p-4 rounded-lg border flex flex-col justify-between gap-4 transition-colors ${
                item.suiteKind ? 'md:col-span-2 lg:col-span-3' : ''
              } ${isActive ? 'border-slate-900 bg-slate-50/60' : 'border-slate-200 bg-white'}`}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span>{item.bridgeType}</span>
                  {isActive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">Active</span>
                    </>
                  )}
                </div>

                <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>

                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                  <div>{item.viewsSummary}</div>
                  <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-slate-700">
                    <span>{item.varCountLabel}</span>
                    <span>{item.lispCommand}</span>
                  </div>
                </div>

                {item.suiteKind === 'composite' && (
                  <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {COMPOSITE_SHEETS_CATALOG.map((sh) => {
                      const isShActive = isActive && activeCompositeSheetId === sh.id;
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => {
                            if (onSelectCompositeSheet) {
                              onSelectCompositeSheet(sh.id);
                            } else {
                              onSelectTemplate('composite-steel-bridge');
                            }
                          }}
                          className={`text-left px-2.5 py-2 rounded border transition-colors ${
                            isShActive
                              ? 'border-slate-900 bg-white text-slate-900'
                              : 'border-slate-200 bg-white/80 text-slate-700 hover:border-slate-400 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-[10px] font-mono text-slate-500">
                            Sh-{sh.sheetNumber} · {sh.category}
                          </div>
                          <div className="text-xs font-semibold truncate mt-0.5">
                            {sh.shortLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {item.suiteKind === 'psc' && (
                  <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {BRIDGE_SHEETS_CATALOG.map((sh) => {
                      const isShActive = isActive && activeSheetId === sh.id;
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => onSelectTemplate('psc-l-girder', sh.id)}
                          className={`text-left px-2.5 py-2 rounded border transition-colors ${
                            isShActive
                              ? 'border-slate-900 bg-white text-slate-900'
                              : 'border-slate-200 bg-white/80 text-slate-700 hover:border-slate-400 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-[10px] font-mono text-slate-500">
                            Sh-{sh.sheetNumber} · {sh.category}
                          </div>
                          <div className="text-xs font-semibold truncate mt-0.5">
                            {sh.shortLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectTemplate(item.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {isActive ? 'Open Active Sheet' : 'Load Template'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {item.isCustom && (
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => onDeleteCustomTemplate(item.id)}
                    className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
