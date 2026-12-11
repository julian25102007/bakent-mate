import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function SiteFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="footer-grid">
        <div>
          <Logo light />
          <p>Análisis del escurrimiento superficial del agua de lluvia en terrenos agrícolas.</p>
        </div>
        <div>
          <h5>Plataforma</h5>
          <Link to="/parcels">Parcelas</Link>
          <Link to="/parcels/new">Nueva parcela</Link>
        </div>
        <div>
          <h5>Análisis</h5>
          <span>Terreno 2D y 3D</span>
          <span>Simulación y riesgo</span>
          <span>Comparación de escenarios</span>
        </div>
      </div>
      <small className="footer-note">Los resultados provienen del motor hidrológico; distingue siempre datos medidos de estimados.</small>
    </footer>
  )
}
