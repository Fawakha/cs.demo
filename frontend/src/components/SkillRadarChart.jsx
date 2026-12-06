import React, { useState } from 'react';

const CX = 210;
const CY = 166;
const MAX_R = 100;
const GRID_LEVELS = [20, 40, 60, 80, 100];

function polarPoint(angleDeg, radius) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY + Math.sin(rad) * radius,
  };
}

function getToneColor(val) {
  if (val >= 75) return '#10B981';
  if (val >= 55) return '#F59E0B';
  return '#FF2A44';
}

function getMetricToneColor(tone) {
  if (tone === 'good') return '#10B981';
  if (tone === 'warning') return '#F59E0B';
  if (tone === 'danger') return '#FF4D63';
  return '#E2E8F0';
}

export default function SkillRadarChart({ skillProfile, kastPercent = 0 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const skill = skillProfile || {};
  const breakdown = skill.breakdown || {};
  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 0));

  const axes = [
    {
      key: 'aim',
      label: 'AIM',
      subtitle: 'Стрільба та механіка',
      raw: clamp(skill.aimScore),
      display: `${Math.round(clamp(skill.aimScore))}`,
      angle: -90,
      anchor: 'middle',
      dx: 0,
      dy: -16,
      tooltipPos: 'bottom',
      items: Array.isArray(breakdown.aim) ? breakdown.aim : [],
    },
    {
      key: 'positioning',
      label: 'POSITIONING',
      subtitle: 'Позиціонування та дисципліна',
      raw: clamp(skill.positioningScore),
      display: `${Math.round(clamp(skill.positioningScore))}`,
      angle: -18,
      anchor: 'start',
      dx: 14,
      dy: -4,
      tooltipPos: 'left',
      items: Array.isArray(breakdown.positioning) ? breakdown.positioning : [],
    },
    {
      key: 'utility',
      label: 'UTILITY',
      subtitle: 'Ефективність гранат',
      raw: clamp(skill.utilityScore),
      display: `${Math.round(clamp(skill.utilityScore))}`,
      angle: 54,
      anchor: 'start',
      dx: 12,
      dy: 14,
      tooltipPos: 'top-left',
      items: Array.isArray(breakdown.utility) ? breakdown.utility : [],
    },
    {
      key: 'impact',
      label: 'IMPACT',
      subtitle: 'Вплив на перемоги в раундах',
      raw: clamp(skill.impactScore),
      display: `${Math.round(clamp(skill.impactScore))}`,
      angle: 126,
      anchor: 'end',
      dx: -12,
      dy: 14,
      tooltipPos: 'top-right',
      items: Array.isArray(breakdown.impact) ? breakdown.impact : [],
    },
    {
      key: 'kast',
      label: 'KAST%',
      subtitle: 'Kill / Assist / Survive / Traded',
      raw: clamp(kastPercent),
      display: `${clamp(kastPercent).toFixed(1)}%`,
      angle: 198,
      anchor: 'end',
      dx: -14,
      dy: -4,
      tooltipPos: 'right',
      items: Array.isArray(breakdown.kast) ? breakdown.kast : [],
    },
  ];

  const avgScore = Math.round(
    axes.reduce((sum, a) => sum + a.raw, 0) / axes.length
  );

  const dataPoints = axes.map((a) => {
    const r = (Math.max(6, a.raw) / 100) * MAX_R;
    return polarPoint(a.angle, r);
  });

  const polygonPointsAttr = dataPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const hoveredAxis = hoveredIdx !== null ? axes[hoveredIdx] : null;

  return (
    <div className="viz-card skill-radar-card">
      <div className="viz-card-head">
        <div>
          <h3 className="viz-card-title display-font">Профіль скілу</h3>
          <p className="viz-card-sub">Наведи на будь-яку вісь, щоб побачити точну розшифровку</p>
        </div>
        <div className="radar-overall-pill display-font tabular">
          <span className="radar-overall-label">OVR</span>
          <strong style={{ color: getToneColor(avgScore) }}>{avgScore}</strong>
        </div>
      </div>

      <div className="skill-radar-svg-wrap">
        <svg
          viewBox="0 0 420 322"
          className="skill-radar-svg"
          role="img"
          aria-label={`Павутинка скілу: Aim ${axes[0].display}, Positioning ${axes[1].display}, Utility ${axes[2].display}, Impact ${axes[3].display}, KAST ${axes[4].display}`}
        >
          <defs>
            <filter id="skillNeonGlow" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="vertexGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="skillPolyFill" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="rgba(255, 42, 68, 0.36)" />
              <stop offset="100%" stopColor="rgba(255, 42, 68, 0.18)" />
            </radialGradient>
          </defs>

          {/* Concentric pentagon graphite grid */}
          {GRID_LEVELS.map((lvl) => {
            const r = (lvl / 100) * MAX_R;
            const ringPts = axes
              .map((a) => {
                const p = polarPoint(a.angle, r);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            const isOuter = lvl === 100;
            return (
              <polygon
                key={lvl}
                points={ringPts}
                fill={isOuter ? 'rgba(8, 9, 13, 0.45)' : 'none'}
                stroke={
                  isOuter
                    ? 'rgba(255, 255, 255, 0.14)'
                    : 'rgba(255, 255, 255, 0.065)'
                }
                strokeWidth={isOuter ? 1.25 : 1}
              />
            );
          })}

          {/* Radial spokes */}
          {axes.map((a, idx) => {
            const outer = polarPoint(a.angle, MAX_R);
            const isActive = hoveredIdx === idx;
            return (
              <line
                key={a.key}
                x1={CX}
                y1={CY}
                x2={outer.x}
                y2={outer.y}
                stroke={
                  isActive
                    ? 'rgba(255, 42, 68, 0.65)'
                    : 'rgba(255, 255, 255, 0.08)'
                }
                strokeWidth={isActive ? 1.8 : 1}
              />
            );
          })}

          {/* Subtle numeric scale markers along vertical axis */}
          {[40, 80].map((lvl) => (
            <text
              key={`lvl-${lvl}`}
              x={CX + 5}
              y={CY - (lvl / 100) * MAX_R + 3}
              fill="rgba(148, 163, 184, 0.42)"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {lvl}
            </text>
          ))}

          {/* Skill Polygon */}
          <polygon
            points={polygonPointsAttr}
            fill="rgba(255, 42, 68, 0.25)"
            stroke="#FF2A44"
            strokeWidth="2.4"
            strokeLinejoin="round"
            filter="url(#skillNeonGlow)"
          />

          {/* Glowing Vertex Dots */}
          {dataPoints.map((pt, idx) => {
            const axis = axes[idx];
            const isActive = hoveredIdx === idx;
            return (
              <g
                key={axis.key}
                className="radar-vertex-group"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                tabIndex={0}
                role="button"
                aria-label={`${axis.label}: ${axis.display}`}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 12 : 7.5}
                  fill="rgba(255, 42, 68, 0.28)"
                  filter="url(#vertexGlow)"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.6 : 4.2}
                  fill="#FF2A44"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="18"
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                />
              </g>
            );
          })}

          {/* Axis Labels & Exact Values */}
          {axes.map((a, idx) => {
            const outer = polarPoint(a.angle, MAX_R);
            const lx = outer.x + a.dx;
            const ly = outer.y + a.dy;
            const isActive = hoveredIdx === idx;
            const valColor = getToneColor(a.raw);

            return (
              <g
                key={`lbl-${a.key}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <text
                  x={lx}
                  y={ly - 5}
                  textAnchor={a.anchor}
                  fill={isActive ? '#FFFFFF' : '#9AA4B6'}
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fontFamily="Chakra Petch, Inter, sans-serif"
                >
                  {a.label}
                </text>
                <text
                  x={lx}
                  y={ly + 12}
                  textAnchor={a.anchor}
                  fill={valColor}
                  fontSize="14.5"
                  fontWeight="700"
                  fontFamily="Chakra Petch, JetBrains Mono, sans-serif"
                >
                  {a.display}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Rich Dark Glass Formula Breakdown Tooltip */}
        {hoveredAxis && (
          <div
            className={`skill-radar-tooltip pos-${hoveredAxis.tooltipPos}`}
            role="tooltip"
          >
            <div className="srt-head">
              <div>
                <div className="srt-title display-font">{hoveredAxis.label}</div>
                <div className="srt-sub">{hoveredAxis.subtitle}</div>
              </div>
              <span
                className="srt-score display-font tabular"
                style={{ color: getToneColor(hoveredAxis.raw) }}
              >
                {hoveredAxis.display}
              </span>
            </div>

            {hoveredAxis.items.length > 0 ? (
              <div className="srt-list">
                {hoveredAxis.items.map((item) => (
                  <div key={item.label} className="srt-row">
                    <span className="srt-label">{item.label}</span>
                    <strong
                      className="srt-val mono tabular"
                      style={{ color: getMetricToneColor(item.tone) }}
                    >
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="srt-empty">
                Оцінка: <strong>{hoveredAxis.display}</strong> / 100
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
