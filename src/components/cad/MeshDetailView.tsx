import React from 'react';
import {
  computeDynamicSheetLayout,
  computeMeshM1Geometry,
} from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import {
  CadPalette,
  DimHorizontal,
  DimVertical,
  UnderlinedViewTitle,
} from './CadPrimitives';

interface MeshDetailViewProps {
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
}

export const MeshDetailView: React.FC<MeshDetailViewProps> = ({
  params,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  showDimensions,
}) => {
  const m1 = params.bars.m1;
  const geom = computeMeshM1Geometry(params);
  const layout = computeDynamicSheetLayout(params);
  const isActive = selectedBar === 'm1' || hoveredBar === 'm1';

  // Fixed true 1:10 engineering scale so changing m1 width/length physically resizes the mesh
  const scale = layout.meshScale;
  const boxW = geom.effectiveWidth * scale;
  const boxH = geom.effectiveLength * scale;
  const x0 = layout.xMeshOrigin;
  const y0 = layout.yMeshOrigin;
  const pitchXPx = geom.spacingX * scale;
  const pitchYPx = geom.spacingY * scale;

  // Continuous serpentine vertical path (legs along Y, alternating U-bends + 180-deg end hooks)
  const rx = pitchXPx / 2;
  const hookR = Math.max(2.2, Math.min(4.2, rx * 0.42));
  let vertPath = `M ${x0 + hookR * 2} ${y0 + rx + hookR * 1.4} L ${x0 + hookR * 2} ${y0 + rx} A ${hookR} ${hookR} 0 0 0 ${x0} ${y0 + rx}`;
  let lastVertX = x0;
  let lastVertGoingDown = true;
  for (let i = 0; i <= geom.baysX; i++) {
    const x = x0 + i * pitchXPx;
    const goingDown = i % 2 === 0;
    lastVertX = x;
    lastVertGoingDown = goingDown;
    if (goingDown) {
      vertPath += ` L ${x} ${y0 + boxH - rx}`;
      if (i < geom.baysX) {
        const nextX = x + pitchXPx;
        vertPath += ` A ${rx} ${rx} 0 0 0 ${nextX} ${y0 + boxH - rx}`;
      }
    } else {
      vertPath += ` L ${x} ${y0 + rx}`;
      if (i < geom.baysX) {
        const nextX = x + pitchXPx;
        vertPath += ` A ${rx} ${rx} 0 0 1 ${nextX} ${y0 + rx}`;
      }
    }
  }
  // End hook on final vertical leg
  if (lastVertGoingDown) {
    vertPath += ` A ${hookR} ${hookR} 0 0 1 ${lastVertX - hookR * 2} ${y0 + boxH - rx} L ${lastVertX - hookR * 2} ${y0 + boxH - rx - hookR * 1.4}`;
  } else {
    vertPath += ` A ${hookR} ${hookR} 0 0 0 ${lastVertX - hookR * 2} ${y0 + rx} L ${lastVertX - hookR * 2} ${y0 + rx + hookR * 1.4}`;
  }

  // Continuous serpentine horizontal path (legs along X, alternating U-bends + 180-deg end hooks)
  const ry = pitchYPx / 2;
  const hookRY = Math.max(2.2, Math.min(4.2, ry * 0.42));
  let horizPath = `M ${x0 + ry + hookRY * 1.4} ${y0 + hookRY * 2} L ${x0 + ry} ${y0 + hookRY * 2} A ${hookRY} ${hookRY} 0 0 1 ${x0 + ry} ${y0}`;
  let lastHorizY = y0;
  let lastHorizGoingRight = true;
  for (let j = 0; j <= geom.baysY; j++) {
    const y = y0 + j * pitchYPx;
    const goingRight = j % 2 === 0;
    lastHorizY = y;
    lastHorizGoingRight = goingRight;
    if (goingRight) {
      horizPath += ` L ${x0 + boxW - ry} ${y}`;
      if (j < geom.baysY) {
        const nextY = y + pitchYPx;
        horizPath += ` A ${ry} ${ry} 0 0 1 ${x0 + boxW - ry} ${nextY}`;
      }
    } else {
      horizPath += ` L ${x0 + ry} ${y}`;
      if (j < geom.baysY) {
        const nextY = y + pitchYPx;
        horizPath += ` A ${ry} ${ry} 0 0 0 ${x0 + ry} ${nextY}`;
      }
    }
  }
  if (lastHorizGoingRight) {
    horizPath += ` A ${hookRY} ${hookRY} 0 0 0 ${x0 + boxW - ry} ${lastHorizY - hookRY * 2} L ${x0 + boxW - ry - hookRY * 1.4} ${lastHorizY - hookRY * 2}`;
  } else {
    horizPath += ` A ${hookRY} ${hookRY} 0 0 1 ${x0 + ry} ${lastHorizY - hookRY * 2} L ${x0 + ry + hookRY * 1.4} ${lastHorizY - hookRY * 2}`;
  }

  const strokeColor = isActive ? palette.highlight : palette.rebar;
  const strokeW = isActive ? 2.1 : 1.35;

  return (
    <g
      className="cursor-pointer"
      onClick={() => onSelectBar('m1')}
      onMouseEnter={() => onHoverBar('m1')}
      onMouseLeave={() => onHoverBar(null)}
    >
      {/* Subtle bounding guide frame of mesh m1 */}
      <rect
        x={x0}
        y={y0}
        width={boxW}
        height={boxH}
        fill={isActive ? palette.highlightFill : 'none'}
        fillOpacity={0.28}
        stroke={palette.dim}
        strokeOpacity={0.35}
        strokeWidth={0.75}
      />

      {/* Serpentine continuous bars */}
      <path d={vertPath} fill="none" stroke={strokeColor} strokeWidth={strokeW} />
      <path d={horizPath} fill="none" stroke={strokeColor} strokeWidth={strokeW} />

      {/* Dimensions: Total width & typical pitch X (offset outside narrow bay!), Total length & typical pitch Y */}
      {showDimensions && (
        <>
          <DimHorizontal
            x1={x0}
            x2={x0 + boxW}
            y={y0 - 42}
            extFromY1={y0}
            extFromY2={y0}
            label={`${geom.effectiveWidth}`}
            palette={palette}
          />
          {geom.baysX >= 3 && (
            <DimHorizontal
              x1={x0 + pitchXPx * 2}
              x2={x0 + pitchXPx * 3}
              y={y0 - 18}
              extFromY1={y0}
              extFromY2={y0}
              label={`${m1.spacingX} (TYP.)`}
              palette={palette}
              fontSize={9.2}
              labelOffsetX={38}
            />
          )}

          <DimVertical
            x={x0 - 42}
            y1={y0}
            y2={y0 + boxH}
            extFromX1={x0}
            extFromX2={x0}
            label={`${geom.effectiveLength}`}
            palette={palette}
          />
          {geom.baysY >= 3 && (
            <DimVertical
              x={x0 - 17}
              y1={y0 + boxH - pitchYPx * 3}
              y2={y0 + boxH - pitchYPx * 2}
              extFromX1={x0}
              extFromX2={x0}
              label={`${m1.spacingY} (TYP.)`}
              palette={palette}
              fontSize={9.2}
              labelOffsetY={-38}
            />
          )}
        </>
      )}

      <UnderlinedViewTitle
        cx={x0 + boxW / 2}
        y={y0 + boxH + 34}
        lines={[`DETAIL OF ${m1.dia} Φ`, "MESH TYPE 'm1'"]}
        subNote={`(IN ${m1.layers === 2 ? 'TWO' : m1.layers} LAYERS ABOVE BEARING)`}
        scaleText="(SCALE-1:10)"
        palette={palette}
      />
    </g>
  );
};
