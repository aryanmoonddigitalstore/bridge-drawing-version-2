import React from 'react';
import { computeDynamicSheetLayout } from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import { CadPalette } from './CadPrimitives';
import { CrossSectionViews } from './CrossSectionViews';
import { LongitudinalViews } from './LongitudinalViews';
import { MeshDetailView } from './MeshDetailView';
import { ScheduleAndNotesView } from './ScheduleAndNotesView';
import { TitleBlockView } from './TitleBlockView';

interface GirderSheetArtworkProps {
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId | null) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
}

export const GirderSheetArtwork: React.FC<GirderSheetArtworkProps> = ({
  params,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  showDimensions,
}) => {
  const layout = computeDynamicSheetLayout(params);

  return (
    <>
      {/* Sheet Background */}
      <rect
        x={0}
        y={0}
        width={layout.sheetWidth}
        height={layout.sheetHeight}
        fill={palette.bg}
      />

      {/* Outer & Inner ISO A1 Double Sheet Border */}
      <rect
        x={14}
        y={14}
        width={layout.sheetWidth - 28}
        height={layout.sheetHeight - 28}
        fill="none"
        stroke={palette.border}
        strokeWidth={1.3}
      />
      <rect
        x={24}
        y={24}
        width={layout.sheetWidth - 48}
        height={layout.sheetHeight - 48}
        fill="none"
        stroke={palette.border}
        strokeWidth={1.8}
      />

      {/* Left Column: Elevation, Half Plan Web, Half Plan Bottom Flange */}
      <LongitudinalViews
        params={params}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={(b) => onSelectBar(b)}
        onHoverBar={onHoverBar}
        showDimensions={showDimensions}
      />

      {/* Bottom-Left: Detail of Mesh Type 'm1' */}
      <MeshDetailView
        params={params}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={(b) => onSelectBar(b)}
        onHoverBar={onHoverBar}
        showDimensions={showDimensions}
      />

      {/* Center Column: Sections A-A, B-B, C-C, D-D */}
      <CrossSectionViews
        params={params}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={(b) => onSelectBar(b)}
        onHoverBar={onHoverBar}
        showDimensions={showDimensions}
      />

      {/* Right Column: Schedule of Beam Reinforcement & Notes */}
      <ScheduleAndNotesView
        params={params}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={(b) => onSelectBar(b)}
        onHoverBar={onHoverBar}
      />

      {/* Bottom Full-Width Strip: Title Block & Revision Table */}
      <TitleBlockView params={params} palette={palette} />
    </>
  );
};
