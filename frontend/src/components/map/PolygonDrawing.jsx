import { useEffect, useRef, useState } from 'react'
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting,
} from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'

/**
 * Dibujo y edición de UN polígono (la parcela) sobre un mapa MapLibre.
 * onChange(feature | null) se llama cada vez que el polígono cambia o se borra.
 */
export default function PolygonDrawing({ map, onChange }) {
  const drawRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [mode, setMode] = useState('idle') // 'idle' | 'draw' | 'edit'
  const [hasPolygon, setHasPolygon] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!map) return undefined

    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map }),
      modes: [
        new TerraDrawPolygonMode({
          validation: (feature) => ValidateNotSelfIntersecting(feature),
        }),
        new TerraDrawSelectMode({
          flags: {
            polygon: {
              feature: {
                draggable: true,
                coordinates: { midpoints: true, draggable: true, deletable: true },
              },
            },
          },
        }),
      ],
    })

    const getPolygon = () =>
      draw.getSnapshot().find((f) => f.geometry.type === 'Polygon') ?? null

    draw.start()
    drawRef.current = draw

    draw.on('finish', (id, context) => {
      if (context.action === 'draw') {
        // Solo se permite una parcela: se descartan otros polígonos
        const others = draw
          .getSnapshot()
          .filter((f) => f.id !== id)
          .map((f) => f.id)
        if (others.length) draw.removeFeatures(others)
        draw.selectFeature(id)
        setMode('edit')
      }
      const polygon = getPolygon()
      setHasPolygon(Boolean(polygon))
      onChangeRef.current?.(polygon)
    })

    return () => {
      drawRef.current = null
      try {
        draw.stop()
      } catch {
        // el mapa ya pudo haberse destruido
      }
    }
  }, [map])

  const startDrawing = () => {
    const draw = drawRef.current
    if (!draw) return
    draw.clear()
    setHasPolygon(false)
    onChangeRef.current?.(null)
    draw.setMode('polygon')
    setMode('draw')
  }

  const startEditing = () => {
    const draw = drawRef.current
    if (!draw) return
    const polygon = draw.getSnapshot().find((f) => f.geometry.type === 'Polygon')
    if (!polygon) return
    draw.selectFeature(polygon.id)
    setMode('edit')
  }

  const clearAll = () => {
    const draw = drawRef.current
    if (!draw) return
    draw.clear()
    draw.setMode('static')
    setHasPolygon(false)
    setMode('idle')
    onChangeRef.current?.(null)
  }

  return (
    <div className="map-toolbar">
      <button type="button" onClick={startDrawing} className={mode === 'draw' ? 'active' : ''}>
        {hasPolygon ? 'Redibujar' : 'Dibujar parcela'}
      </button>
      <button
        type="button"
        onClick={startEditing}
        disabled={!hasPolygon}
        className={mode === 'edit' ? 'active' : ''}
      >
        Editar vértices
      </button>
      <button type="button" onClick={clearAll} disabled={!hasPolygon && mode !== 'draw'}>
        Borrar
      </button>
      {mode === 'draw' && (
        <span className="toolbar-hint">Clic para agregar puntos; doble clic o clic en el último punto para terminar.</span>
      )}
    </div>
  )
}
