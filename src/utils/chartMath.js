export const WHO_LIMITS = {
  pm25: 15,
  pm10: 45,
  no2: 25,
  o3: 100,
};

export function getHourlyActivityRecommendation(aqi, pm25) {
  const numAqi = Number(aqi || 0);
  const numPm25 = Number(pm25 || 0);
  if (numAqi <= 100 && numPm25 <= 35) return 'Safe to Ventilate';
  if (numAqi <= 200) return 'Mask Required';
  return 'Stay Indoors';
}

export function findBestVentilationWindow(hourly) {
  if (!Array.isArray(hourly) || hourly.length === 0) {
    return null;
  }

  const windowSize = Math.min(3, hourly.length);
  let bestStart = 0;
  let lowestAvgPm25 = Infinity;

  for (let i = 0; i <= hourly.length - windowSize; i += 1) {
    let sumPm25 = 0;
    for (let j = 0; j < windowSize; j += 1) {
      sumPm25 += Number(hourly[i + j]?.pm25 ?? 0);
    }
    const avg = sumPm25 / windowSize;
    if (avg < lowestAvgPm25) {
      lowestAvgPm25 = avg;
      bestStart = i;
    }
  }

  const endIndex = bestStart + windowSize - 1;
  const slice = hourly.slice(bestStart, endIndex + 1);
  const avgAqi = Math.round(
    slice.reduce((sum, pt) => sum + Number(pt?.aqi ?? 0), 0) / slice.length
  );

  return {
    startIndex: bestStart,
    endIndex,
    startHour: hourly[bestStart]?.hour || '00:00',
    endHour: hourly[endIndex]?.hour || '00:00',
    avgPm25: Number(lowestAvgPm25.toFixed(1)),
    avgAqi,
  };
}

export function computePollutantBreakdown(metrics, family = []) {
  const safeFamily = Array.isArray(family) ? family : [];
  const hasSensitive =
    safeFamily.includes('infants') ||
    safeFamily.includes('asthma') ||
    safeFamily.includes('elderly');

  const rawItems = [
    {
      id: 'pm25',
      label: 'PM2.5',
      value: Number(metrics?.pm25 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.pm25,
      color: '#1E5631',
      guidance: hasSensitive
        ? 'Ultra-fine soot penetrates deep into infant & asthmatic airways—prioritize bedroom filtration.'
        : 'Fine particles reach deep lung tissue; N95 masks and HEPA/box-fan filters block ≥95%.',
    },
    {
      id: 'pm10',
      label: 'PM10',
      value: Number(metrics?.pm10 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.pm10,
      color: '#9A3412',
      guidance: hasSensitive
        ? 'Coarse road & construction dust settles near toddler floor height—wet mop daily instead of dry sweeping.'
        : 'Coarse dust irritates eyes and upper airways; keep entryways wiped and shoes outside.',
    },
    {
      id: 'no2',
      label: 'NO₂',
      value: Number(metrics?.no2 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.no2,
      color: '#92400E',
      guidance: safeFamily.includes('commuters')
        ? 'Traffic exhaust & gas-stove NO₂ triggers airway inflammation—avoid arterial roads and use kitchen exhaust.'
        : 'Combustion gas from traffic and gas stoves; vent kitchens with an exhaust fan during cooking.',
    },
    {
      id: 'o3',
      label: 'O₃',
      value: Number(metrics?.o3 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.o3,
      color: '#065F46',
      guidance:
        'Ground-level ozone peaks under afternoon sunlight; move strenuous outdoor exercise earlier or indoors when elevated.',
    },
  ];

  const ratios = rawItems.map((item) => Math.max(0.1, item.value / item.whoLimit));
  const totalRatio = ratios.reduce((sum, r) => sum + r, 0) || 1;

  return rawItems.map((item, idx) => {
    const whoMultiple = Number((item.value / item.whoLimit).toFixed(1));
    const sharePct = Math.round((ratios[idx] / totalRatio) * 100);
    return {
      ...item,
      whoMultiple,
      sharePct,
    };
  });
}

export function computeExposureProjection({
  aqi = 200,
  pm25 = 120,
  pm25ReductionPct = 0,
  annualCo2SavedKg = 0,
  completedChecklistRatio = 0,
}) {
  const baselinePm25 = Math.max(10, Number(pm25) || Math.round(Number(aqi || 150) * 0.6));
  const checklistBonusPct = Math.round(Math.max(0, Math.min(1, completedChecklistRatio)) * 18);
  const combinedReductionPct = Math.min(88, Math.max(0, pm25ReductionPct + checklistBonusPct));
  const protectedPm25 = Number((baselinePm25 * (1 - combinedReductionPct / 100)).toFixed(1));

  // Typical adult breathes ~16 m³ air/day -> daily avoided PM2.5 in mg
  const dailyPm25AvoidedMg = Math.max(0, ((baselinePm25 - protectedPm25) * 16) / 1000);
  const monthlyCo2Kg = (Number(annualCo2SavedKg) || 0) / 12;

  const months = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
  const curve = months.map((label, idx) => {
    const m = idx + 1;
    return {
      month: m,
      label,
      cumulativeCo2Kg: Math.round(monthlyCo2Kg * m),
      cumulativePm25AvoidedMg: Number((dailyPm25AvoidedMg * 30 * m).toFixed(1)),
    };
  });

  return {
    baselinePm25: Number(baselinePm25.toFixed(1)),
    protectedPm25,
    combinedReductionPct,
    checklistBonusPct,
    curve,
  };
}
