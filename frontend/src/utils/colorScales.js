const SCALES = {
  elevation: ['#2c7bb6', '#abd9e9', '#ffffbf', '#fdae61', '#8c510a'],
  slope: ['#1a9850', '#a6d96a', '#ffffbf', '#fdae61', '#d73027'],
  runoff: ['#f7fbff', '#9ecae1', '#4292c6', '#2171b5', '#08306b'],
  risk: ['#1a9850', '#fee08b', '#d73027'],
}

// Variable de raster -> escala de color y etiquetas para el selector y la leyenda
export const VARIABLES = {
  elevation: { label: 'Elevación', scale: 'elevation' },
  slope: { label: 'Pendiente', scale: 'slope' },
  runoff: { label: 'Escurrimiento', scale: 'runoff' },
  risk: { label: 'Riesgo', scale: 'risk' },
}

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// t en [0, 1] -> [r, g, b]
export function colorAt(scale, t) {
  const stops = SCALES[scale].map(hexToRgb)
  const x = Math.min(Math.max(t, 0), 1) * (stops.length - 1)
  const i = Math.min(Math.floor(x), stops.length - 2)
  const f = x - i
  return stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f))
}

export const gradientCss = (scale) => `linear-gradient(to right, ${SCALES[scale].join(', ')})`
export const scaleStops = (scale) => SCALES[scale]
