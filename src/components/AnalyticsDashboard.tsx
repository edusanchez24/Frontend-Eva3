import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { ApiError, apiRequest } from '../api/client'
import type { Producto, Venta } from '../types'

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
)

type AssistantResult = {
  respuesta: string
  modelo: string
  datos_analizados: {
    productos_evaluados: number
    alertas_stock_critico: number
  }
}

type AnalyticsDashboardProps = {
  onSessionExpired: () => void
}

const QUICK_QUESTIONS = [
  '¿Qué productos y tallas debo reponer con urgencia?',
  'Analiza el rendimiento actual de nuestras ventas',
  '¿Qué estrategias me recomiendas para mover el stock disponible?',
]

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatSaleDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Fecha desconocida'
    : new Intl.DateTimeFormat('es-CL', { dateStyle: 'short' }).format(date)
}

function errorStatus(error: unknown) {
  return error instanceof ApiError ? error.status : 0
}

function stockColor(stock: number) {
  if (stock <= 0) return '#ff6b66'
  if (stock <= 3) return '#ffb547'
  return '#62d84f'
}

function AnalyticsDashboard({ onSessionExpired }: AnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState<'charts' | 'assistant'>('charts')
  const [products, setProducts] = useState<Producto[]>([])
  const [sales, setSales] = useState<Venta[]>([])
  const [stockFilter, setStockFilter] = useState<'all' | 'critical'>('all')
  const [loading, setLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [question, setQuestion] = useState('')
  const [lastQuestion, setLastQuestion] = useState('')
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [assistantError, setAssistantError] = useState('')
  const [assistantResult, setAssistantResult] = useState<AssistantResult | null>(null)
  const stockCanvas = useRef<HTMLCanvasElement>(null)
  const salesCanvas = useRef<HTMLCanvasElement>(null)

  const visibleProducts = useMemo(
    () => stockFilter === 'critical'
      ? products.filter((product) => product.stock <= 3)
      : products,
    [products, stockFilter],
  )

  const sortedSales = useMemo(
    () => [...sales].sort((left, right) => (
      new Date(left.fecha).getTime() - new Date(right.fecha).getTime()
    )),
    [sales],
  )

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const [productData, salesData] = await Promise.all([
          apiRequest<Producto[]>('/api/productos/', { signal: controller.signal }),
          apiRequest<Venta[]>('/api/ventas/', { signal: controller.signal }),
        ])
        if (controller.signal.aborted) return
        setDashboardError('')
        setProducts(productData.filter((product) => product.activo))
        setSales(salesData)
      } catch (error) {
        if (controller.signal.aborted) return
        if (errorStatus(error) === 401) {
          onSessionExpired()
          return
        }
        setDashboardError(error instanceof ApiError
          ? error.message
          : 'No se pudo conectar con el backend. Revisa tu conexion e intenta de nuevo.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [onSessionExpired, refreshKey])

  function retryDashboard() {
    setLoading(true)
    setDashboardError('')
    setRefreshKey((current) => current + 1)
  }

  useEffect(() => {
    if (!stockCanvas.current || loading || dashboardError) return
    const chart = new Chart(stockCanvas.current, {
      type: 'bar',
      data: {
        labels: visibleProducts.map((product) => product.nombre),
        datasets: [{
          label: 'Unidades disponibles',
          data: visibleProducts.map((product) => product.stock),
          backgroundColor: visibleProducts.map((product) => stockColor(product.stock)),
          borderRadius: 4,
          borderWidth: 0,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `${context.raw} unidades disponibles`,
              afterLabel: (context) => `SKU: ${visibleProducts[context.dataIndex]?.codigo || 'Sin codigo'}`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#9a9aa3' },
            grid: { color: 'rgba(255,255,255,.07)' },
          },
          y: {
            ticks: { autoSkip: false, color: '#d8d8dd' },
            grid: { display: false },
          },
        },
      } satisfies ChartOptions<'bar'>,
    })
    return () => chart.destroy()
  }, [dashboardError, loading, visibleProducts])

  useEffect(() => {
    if (!salesCanvas.current || loading || dashboardError) return
    const chart = new Chart(salesCanvas.current, {
      type: 'line',
      data: {
        labels: sortedSales.map((sale) => `${formatSaleDate(sale.fecha)} · #${sale.id}`),
        datasets: [{
          label: 'Ingresos',
          data: sortedSales.map((sale) => sale.total),
          borderColor: '#ff6a2a',
          backgroundColor: 'rgba(255, 77, 0, .14)',
          pointBackgroundColor: '#ff7a1a',
          pointBorderColor: '#141418',
          pointRadius: 4,
          pointHoverRadius: 7,
          fill: true,
          tension: 0.25,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => items[0]?.label || 'Venta',
              label: (context) => `Ingreso: ${formatPrice(Number(context.raw))}`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: '#9a9aa3', maxRotation: 55, minRotation: 25 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#9a9aa3',
              callback: (value) => formatPrice(Number(value)),
            },
            grid: { color: 'rgba(255,255,255,.07)' },
          },
        },
      } satisfies ChartOptions<'line'>,
    })
    return () => chart.destroy()
  }, [dashboardError, loading, sortedSales])

  async function askAssistant(value: string) {
    const normalized = value.trim()
    setLastQuestion(normalized)
    setAssistantResult(null)
    setAssistantError('')
    if (!normalized) {
      setAssistantError('Debes ingresar una consulta para analizar.')
      return
    }

    setAssistantLoading(true)
    try {
      const result = await apiRequest<AssistantResult>('/api/asistente-ia/', {
        method: 'POST',
        body: JSON.stringify({ pregunta: normalized }),
      })
      setAssistantResult(result)
    } catch (error) {
      const status = errorStatus(error)
      if (status === 401) {
        onSessionExpired()
        return
      }
      const messages: Record<number, string> = {
        400: 'Debes ingresar una consulta para analizar.',
        429: 'Se alcanzo el limite de solicitudes de IA. Intenta nuevamente en unos segundos.',
        502: 'Error al conectar con el proveedor de IA. Puedes reintentar.',
        504: 'El servicio de IA tardo demasiado en responder. Puedes reintentar.',
        500: 'El servicio de IA no esta configurado en el servidor.',
      }
      setAssistantError(messages[status] || (
        error instanceof ApiError
          ? error.message
          : 'No se pudo conectar con el backend. Revisa tu conexion e intenta de nuevo.'
      ))
    } finally {
      setAssistantLoading(false)
    }
  }

  return (
    <main className="analytics-shell">
      <header className="analytics-heading">
        <div>
          <p className="analytics-kicker">CONTROL / INTELIGENCIA DEL NEGOCIO</p>
          <h1>Analítica <span>&amp; Métricas</span></h1>
          <p>Inventario y ventas actuales, consultados desde la API de SNEAK//CTRL.</p>
        </div>
        <button className="secondary-button analytics-refresh" onClick={retryDashboard} disabled={loading}>
          {loading ? <><span className="spinner small" />Actualizando</> : 'Actualizar datos'}
        </button>
      </header>

      <div className="analytics-tabs" role="tablist" aria-label="Paneles de analítica">
        <button
          id="metrics-tab"
          className={activeTab === 'charts' ? 'analytics-tab active' : 'analytics-tab'}
          role="tab"
          aria-selected={activeTab === 'charts'}
          aria-controls="metrics-panel"
          onClick={() => setActiveTab('charts')}
        >Analítica y métricas</button>
        <button
          id="assistant-tab"
          className={activeTab === 'assistant' ? 'analytics-tab active' : 'analytics-tab'}
          role="tab"
          aria-selected={activeTab === 'assistant'}
          aria-controls="assistant-panel"
          onClick={() => setActiveTab('assistant')}
        >Analista IA del negocio</button>
      </div>

      {activeTab === 'charts' ? (
        <section id="metrics-panel" className="analytics-panel" role="tabpanel" aria-labelledby="metrics-tab">
          <div className="analytics-toolbar">
            <div>
              <h2>Datos reales de la tienda</h2>
              <p>El gráfico de stock usa <code>/api/productos/</code>; los ingresos usan <code>/api/ventas/</code>.</p>
            </div>
            <label className="analytics-filter">
              Productos
              <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value as 'all' | 'critical')}>
                <option value="all">Todos los productos</option>
                <option value="critical">Solo stock crítico (≤ 3)</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="analytics-loading" role="status"><span className="spinner" /><p>Cargando productos y ventas...</p></div>
          ) : dashboardError ? (
            <div className="analytics-error" role="alert">
              <p>{dashboardError}</p>
              <button className="secondary-button" onClick={retryDashboard}>Reintentar</button>
            </div>
          ) : (
            <>
              <div className="analytics-legend" aria-label="Leyenda de inventario">
                <span><i className="legend-dot critical-zero" />Agotado</span>
                <span><i className="legend-dot critical-low" />Stock crítico: 1–3</span>
                <span><i className="legend-dot healthy-stock" />Stock saludable: más de 3</span>
              </div>
              <div className="analytics-grid">
                <article className="analytics-card">
                  <div className="analytics-card-heading">
                    <div><p>INVENTARIO</p><h2>Stock por producto</h2></div>
                    <Icon name="box" />
                  </div>
                  {visibleProducts.length ? (
                    <div className="analytics-chart-wrap"><canvas ref={stockCanvas} aria-label="Barras horizontales de stock actual por producto" /></div>
                  ) : <p className="analytics-empty">No hay productos para este filtro.</p>}
                  <p className="analytics-caption">Las barras críticas se resaltan en ámbar o rojo. Pasa el cursor para ver unidades y SKU.</p>
                </article>
                <article className="analytics-card">
                  <div className="analytics-card-heading">
                    <div><p>INGRESOS REGISTRADOS</p><h2>Evolución de ventas</h2></div>
                    <Icon name="receipt" />
                  </div>
                  {sortedSales.length ? (
                    <div className="analytics-chart-wrap"><canvas ref={salesCanvas} aria-label="Ingresos por venta con fecha e identificador" /></div>
                  ) : <p className="analytics-empty">Aún no hay ventas registradas.</p>}
                  <p className="analytics-caption">Cada punto representa una venta, identificada por fecha e ID; los montos se muestran en pesos chilenos.</p>
                </article>
              </div>
              <p className="analytics-data-count">{products.length} productos activos · {sales.length} ventas consultadas</p>
            </>
          )}
        </section>
      ) : (
        <section id="assistant-panel" className="analytics-panel" role="tabpanel" aria-labelledby="assistant-tab">
          <div className="assistant-intro">
            <p className="analytics-kicker">ANÁLISIS CON DATOS ACTUALES</p>
            <h2>Analista IA del negocio</h2>
            <p>Consulta inventario y ventas actuales. El análisis se procesa con el modelo configurado en el backend.</p>
          </div>
          <div className="assistant-card">
            <p className="assistant-label">Consultas rápidas</p>
            <div className="assistant-chips">
              {QUICK_QUESTIONS.map((prompt) => (
                <button key={prompt} className="assistant-chip" disabled={assistantLoading} onClick={() => { setQuestion(prompt); void askAssistant(prompt) }}>{prompt}</button>
              ))}
            </div>
            <form className="assistant-form" onSubmit={(event) => { event.preventDefault(); void askAssistant(question) }}>
              <label htmlFor="assistant-question">Tu consulta</label>
              <textarea
                id="assistant-question"
                rows={4}
                maxLength={1000}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    void askAssistant(question)
                  }
                }}
                placeholder="Ej.: ¿Qué tallas tienen menor disponibilidad?"
                disabled={assistantLoading}
              />
              <div className="assistant-form-footer">
                <span>Enter para enviar · Shift + Enter para una nueva línea</span>
                <button className="primary-button assistant-submit" type="submit" disabled={assistantLoading}>
                  {assistantLoading && <span className="spinner small" />}
                  {assistantLoading ? 'Analizando...' : 'Analizar →'}
                </button>
              </div>
            </form>

            {assistantLoading && (
              <div className="assistant-loading" role="status" aria-live="polite">
                <span className="spinner" />
                <p>Analizando datos reales de Supabase con IA...</p>
              </div>
            )}
            {assistantError && (
              <div className="analytics-error" role="alert">
                <p>{assistantError}</p>
                {lastQuestion && <button className="secondary-button" onClick={() => void askAssistant(lastQuestion)} disabled={assistantLoading}>Reintentar</button>}
              </div>
            )}
            {assistantResult && (
              <article className="assistant-result" aria-live="polite">
                <header className="assistant-result-heading">
                  <h3>Resultado del análisis</h3>
                  <span className="model-badge">{assistantResult.modelo}</span>
                </header>
                <p className="assistant-answer">{assistantResult.respuesta}</p>
                <div className="assistant-counts">
                  <span>Productos evaluados <strong>{assistantResult.datos_analizados.productos_evaluados}</strong></span>
                  <span>Alertas de stock crítico <strong>{assistantResult.datos_analizados.alertas_stock_critico}</strong></span>
                </div>
              </article>
            )}
          </div>
        </section>
      )}
    </main>
  )
}

function Icon({ name }: { name: 'box' | 'receipt' }) {
  return name === 'box'
    ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m3 7 9-5 9 5-9 5-9-5Zm0 0v10l9 5 9-5V7m-9 5v10" /></svg>
    : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 3v18l3-2 4 2 4-2 3 2V3l-3 2-4-2-4 2-3-2Zm3 6h8m-8 4h8" /></svg>
}

export default AnalyticsDashboard
