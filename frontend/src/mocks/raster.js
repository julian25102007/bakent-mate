import { colorAt } from '../utils/colorScales'

// Convierte una malla de valores en un PNG (data URL) coloreado con la escala dada
export function gridToPngDataUrl({ values, width, height, min, max, scale }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(width, height)
  const range = max - min || 1
  for (let i = 0; i < values.length; i++) {
    const [r, g, b] = colorAt(scale, (values[i] - min) / range)
    img.data.set([r, g, b, 255], i * 4)
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}
