import { WHO_LIMITS } from '../constants/airQualityConstants';
import { findBestVentilationWindow, getHourlyActivityRecommendation } from './chartMath';

export const HOURLY_SVG_DIM = {
  width: 640,
  height: 185,
  padL: 38,
  padR: 14,
  padT: 24,
  padB: 26,
};

/**
 * Computes SVG coordinates, path strings, and ventilation window bounds for the hourly chart.
 *
 * @param {import('../types/vayuTypes').HourlyPoint[]} hourly - Hourly AQI/PM2.5 series.
 * @returns {{plotH: number, baseY: number, yMax: number, whoY: number, points: Array<import('../types/vayuTypes').HourlyPoint & {idx: number, x: number, y: number, status: string}>, linePath: string, areaPath: string, bestWindow: ReturnType<typeof findBestVentilationWindow>, windowX1: number, windowX2: number} | null} Geometry or null when empty.
 */
export function buildHourlyGeometry(hourly) {
  if (!hourly.length) return null;
  const plotW = HOURLY_SVG_DIM.width - HOURLY_SVG_DIM.padL - HOURLY_SVG_DIM.padR;
  const plotH = HOURLY_SVG_DIM.height - HOURLY_SVG_DIM.padT - HOURLY_SVG_DIM.padB;
  const maxPm25 = Math.max(WHO_LIMITS.pm25 * 2, ...hourly.map((h) => Number(h.pm25 || 0)));
  const yMax = Math.ceil(maxPm25 / 10) * 10;

  /** @param {number} idx */
  const getX = (idx) =>
    hourly.length === 1
      ? HOURLY_SVG_DIM.padL + plotW / 2
      : HOURLY_SVG_DIM.padL + (idx / (hourly.length - 1)) * plotW;
  /** @param {number} val */
  const getY = (val) =>
    HOURLY_SVG_DIM.padT + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;

  const points = hourly.map((pt, idx) => ({
    ...pt,
    idx,
    x: getX(idx),
    y: getY(Number(pt.pm25 || 0)),
    status: getHourlyActivityRecommendation(pt.aqi, pt.pm25),
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const baseY = HOURLY_SVG_DIM.padT + plotH;
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY} L ${points[0].x.toFixed(1)} ${baseY} Z`;
  const bestWindow = findBestVentilationWindow(hourly);

  return {
    plotH,
    baseY,
    yMax,
    whoY: getY(WHO_LIMITS.pm25),
    points,
    linePath,
    areaPath,
    bestWindow,
    windowX1: bestWindow ? getX(bestWindow.startIndex) : 0,
    windowX2: bestWindow ? getX(bestWindow.endIndex) : 0,
  };
}
