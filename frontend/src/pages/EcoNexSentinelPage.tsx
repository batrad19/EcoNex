import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield, AlertTriangle, MapPin, Eye, Upload, CheckCircle2,
  Clock, AlertCircle, TrendingUp, BarChart3, Radio, Zap,
  FileText, Camera, Navigation, RefreshCw, ChevronRight,
  X, Building2, Flame, Droplets, Users, Activity, Info,
  Search, Filter, Download, ExternalLink
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'

// ─── Leaflet ─────────────────────────────────────────────────────────────────
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

function MapFlyController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.4 })
  }, [center, zoom, map])
  return null
}

const createRadarIcon = (risk_label: string, isSelected: boolean) => {
  if (risk_label === 'CRITICAL') {
    return L.divIcon({
      className: 'custom-radar-marker',
      html: `
        <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:absolute;width:36px;height:36px;border-radius:50%;background:rgba(239,68,68,0.4);animation:pulse-ring 1.8s infinite;"></div>
          <div style="position:absolute;width:22px;height:22px;border-radius:50%;background:rgba(239,68,68,0.6);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
          <div style="position:relative;width:${isSelected ? '22px' : '16px'};height:${isSelected ? '22px' : '16px'};border-radius:50%;background:linear-gradient(135deg,#ef4444,#b91c1c);border:${isSelected ? '3px' : '2px'} solid white;box-shadow:0 0 16px rgba(239,68,68,1);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:900;">
            !
          </div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18]
    })
  } else if (risk_label === 'HIGH') {
    return L.divIcon({
      className: 'custom-radar-marker',
      html: `
        <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(249,115,22,0.35);animation:pulse-ring-orange 2.2s infinite;"></div>
          <div style="position:relative;width:${isSelected ? '18px' : '14px'};height:${isSelected ? '18px' : '14px'};border-radius:50%;background:linear-gradient(135deg,#f97316,#c2410c);border:${isSelected ? '3px' : '2px'} solid white;box-shadow:0 0 10px rgba(249,115,22,0.85);display:flex;align-items:center;justify-content:center;color:white;font-size:9px;font-weight:bold;">
            ▲
          </div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -15]
    })
  } else if (risk_label === 'MODERATE') {
    return L.divIcon({
      className: 'custom-radar-marker',
      html: `
        <div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:absolute;width:22px;height:22px;border-radius:50%;background:rgba(245,158,11,0.25);"></div>
          <div style="position:relative;width:${isSelected ? '16px' : '12px'};height:${isSelected ? '16px' : '12px'};border-radius:50%;background:linear-gradient(135deg,#f59e0b,#b45309);border:2px solid white;box-shadow:0 0 8px rgba(245,158,11,0.7);"></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -12]
    })
  } else {
    return L.divIcon({
      className: 'custom-radar-marker',
      html: `
        <div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <div style="position:relative;width:${isSelected ? '14px' : '10px'};height:${isSelected ? '14px' : '10px'};border-radius:50%;background:linear-gradient(135deg,#10b981,#047857);border:1.5px solid white;box-shadow:0 0 6px rgba(16,185,129,0.7);"></div>
        </div>
      `,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -9]
    })
  }
}

interface TopHotspot {
  area_id: string
  area_code: string
  ward_name: string
  city: string
  district: string
  latitude?: number
  longitude?: number
  risk_level: number
  risk_label: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  risk_score: number
  waste_sites_count?: number
  top_factors?: { factor: string; impact: string; detail?: string }[]
}
// ─── Types ───────────────────────────────────────────────────────────────────
interface RiskArea {
  id: string
  area_code: string
  ward_name: string
  city: string
  district: string
  ulb_name: string
  center_latitude: number
  center_longitude: number
  waste_sites_count: number
  land_use_type: string
  risk_level: number
  risk_label: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  risk_score_100: number
  risk_probability: number
  top_factors: { factor: string; impact: string; detail?: string }[]
  feature_snapshot: Record<string, number>
  model_version: string
}

interface DashboardOverview {
  summary: {
    total_areas: number
    critical_risk_areas: number
    high_risk_areas: number
    moderate_risk_areas: number
    low_risk_areas: number
    total_citizen_reports: number
    pending_reports: number
    confirmed_reports: number
    total_field_inspections: number
    verified_incidents: number
    total_e_waste_tonnage_detected: number
  }
  risk_breakdown: Record<string, number>
  top_hotspots: TopHotspot[]
}

interface CitizenReport {
  id: string
  report_number: string
  latitude: number
  longitude: number
  address: string
  ward_name: string
  city: string
  suspected_waste_type: string
  image_url?: string
  ai_verification_status: string
  ai_confidence?: number
  ai_notes?: string
  report_status: string
  created_at: string
}

interface ModelPerf {
  geographical_model: {
    model_name: string
    algorithm: string
    accuracy: number
    macro_f1: number
    feature_importances: { feature: string; weight: number }[]
  }
  visual_model: {
    model_name: string
    algorithm: string
    accuracy: number
    macro_f1: number
    classes: { class: string; label: string; precision: number; recall: number }[]
  }
}

// ─── Color helpers ────────────────────────────────────────────────────────────
const RISK_COLORS: Record<string, { hex: string; bg: string; text: string; border: string; fill: string }> = {
  LOW:      { hex: '#10b981', bg: 'bg-emerald-50',  text: 'text-emerald-700',  border: 'border-emerald-200', fill: '#10b981' },
  MODERATE: { hex: '#f59e0b', bg: 'bg-amber-50',    text: 'text-amber-700',    border: 'border-amber-200',   fill: '#f59e0b' },
  HIGH:     { hex: '#f97316', bg: 'bg-orange-50',   text: 'text-orange-700',   border: 'border-orange-200',  fill: '#f97316' },
  CRITICAL: { hex: '#ef4444', bg: 'bg-red-50',      text: 'text-red-700',      border: 'border-red-200',     fill: '#ef4444' },
}

const RISK_RADIUS: Record<string, number> = { LOW: 5, MODERATE: 7, HIGH: 9, CRITICAL: 12 }

// ─── Tab definitions ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'map', label: 'Risk Map', icon: MapPin },
  { id: 'reports', label: 'Citizen Reports', icon: FileText },
  { id: 'report-submit', label: 'Submit Report', icon: Camera },
  { id: 'performance', label: 'AI Performance', icon: BarChart3 },
]

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: number | string; icon: React.ElementType; color: string; sub?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl shadow-sm border ${color} p-5 flex gap-4 items-center`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color.replace('border-', 'bg-').replace('-200', '-100')}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-2xl font-extrabold text-charcoal">{value}</div>
        <div className="text-xs font-semibold text-sage mt-0.5">{label}</div>
        {sub && <div className="text-xs text-sage/70 mt-0.5">{sub}</div>}
      </div>
    </motion.div>
  )
}

// ─── Risk Badge ───────────────────────────────────────────────────────────────
function RiskBadge({ level }: { level: string }) {
  const c = RISK_COLORS[level] || RISK_COLORS.LOW
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${c.bg} ${c.text} border ${c.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full`} style={{ background: c.hex }} />
      {level}
    </span>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EcoNexSentinelPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [mapAreas, setMapAreas] = useState<RiskArea[]>([])
  const [reports, setReports] = useState<CitizenReport[]>([])
  const [modelPerf, setModelPerf] = useState<ModelPerf | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedArea, setSelectedArea] = useState<RiskArea | null>(null)
  const [mapCity, setMapCity] = useState('')
  const [mapRisk, setMapRisk] = useState<string>('')
  const [mapCenter, setMapCenter] = useState<[number, number]>([12.9716, 77.5946])
  const [mapZoom, setMapZoom] = useState(11)
  const [mapTheme, setMapTheme] = useState<'dark' | 'light'>('dark')
  const [searchWard, setSearchWard] = useState('')
  const [reportFile, setReportFile] = useState<File | null>(null)
  const [reportLat, setReportLat] = useState('')
  const [reportLon, setReportLon] = useState('')
  const [reportDesc, setReportDesc] = useState('')
  const [reportAddr, setReportAddr] = useState('')
  const [reportWasteType, setReportWasteType] = useState('e_waste')
  const [submitting, setSubmitting] = useState(false)
  const [submitResult, setSubmitResult] = useState<any>(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── Load data ──────────────────────────────────────────────────────────────
  const loadOverview = useCallback(async () => {
    try {
      const r = await api.get('/sentinel/overview')
      setOverview(r.data)
    } catch {}
  }, [])

  const loadMapAreas = useCallback(async () => {
    try {
      const params: Record<string, string> = {}
      if (mapCity) params.city = mapCity
      if (mapRisk !== '') params.risk_level = mapRisk
      const r = await api.get('/sentinel/risk-map', { params })
      setMapAreas(r.data.areas || [])
    } catch {}
  }, [mapCity, mapRisk])

  const loadReports = useCallback(async () => {
    try {
      const r = await api.get('/sentinel/reports')
      setReports(r.data.reports || [])
    } catch {}
  }, [])

  const handleCitySelect = (city: string) => {
    setMapCity(city)
    if (city === 'Bengaluru') {
      setMapCenter([12.9716, 77.5946])
      setMapZoom(11)
    } else if (city === 'Delhi') {
      setMapCenter([28.5355, 77.2410])
      setMapZoom(11)
    } else if (city === 'Noida') {
      setMapCenter([28.5668, 77.3622])
      setMapZoom(12)
    } else {
      setMapCenter([20.5937, 78.9629])
      setMapZoom(5)
    }
  }

  const filteredAreas = mapAreas.filter(a => {
    if (searchWard && !a.ward_name.toLowerCase().includes(searchWard.toLowerCase()) && !a.district.toLowerCase().includes(searchWard.toLowerCase())) {
      return false
    }
    return true
  })

  const loadModelPerf = useCallback(async () => {
    try {
      const r = await api.get('/sentinel/model-performance')
      setModelPerf(r.data)
    } catch {}
  }, [])

  useEffect(() => {
    setLoading(true)
    Promise.all([loadOverview(), loadMapAreas(), loadReports(), loadModelPerf()])
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { loadMapAreas() }, [mapCity, mapRisk])

  // ── GPS grab ───────────────────────────────────────────────────────────────
  const grabGPS = () => {
    if (!navigator.geolocation) return
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setReportLat(pos.coords.latitude.toFixed(6))
        setReportLon(pos.coords.longitude.toFixed(6))
        setGpsLoading(false)
      },
      () => { setGpsLoading(false) },
      { timeout: 10000 }
    )
  }

  // ── Report submit ──────────────────────────────────────────────────────────
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportLat || !reportLon) { alert('GPS coordinates required. Please use the GPS button.'); return }
    setSubmitting(true)
    setSubmitResult(null)
    try {
      const fd = new FormData()
      fd.append('latitude', reportLat)
      fd.append('longitude', reportLon)
      fd.append('address_text', reportAddr)
      fd.append('description', reportDesc)
      fd.append('suspected_waste_type', reportWasteType)
      fd.append('estimated_quantity', 'small_pile')
      if (reportFile) fd.append('image', reportFile)

      const r = await api.post('/sentinel/reports', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setSubmitResult(r.data)
      setReportDesc('')
      setReportAddr('')
      setReportLat('')
      setReportLon('')
      setReportFile(null)
      await loadReports()
      await loadOverview()
    } catch (err: any) {
      setSubmitResult({ error: err?.response?.data?.detail || 'Submission failed. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-96 gap-6">
          <div className="relative w-20 h-20">
            <div className="absolute inset-0 rounded-full border-4 border-red-100 border-t-red-500 animate-spin" />
            <Shield className="absolute inset-0 m-auto w-8 h-8 text-red-500" />
          </div>
          <div className="text-center">
            <p className="font-bold text-charcoal">Initializing EcoNex Sentinel</p>
            <p className="text-sm text-sage mt-1">Loading AI models and geographic risk data…</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const s = overview?.summary

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6 pb-12">

        {/* ─── Header ─────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-red-900 to-orange-900 p-8 shadow-xl"
        >
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #ef4444 0%, transparent 50%), radial-gradient(circle at 80% 20%, #f97316 0%, transparent 50%)' }} />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-red-500/30 backdrop-blur flex items-center justify-center border border-red-400/30">
                  <Shield className="w-6 h-6 text-red-200" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold text-white leading-tight">EcoNex Sentinel</h1>
                  <p className="text-red-200/80 text-xs font-medium tracking-widest uppercase">AI-Powered E-Waste Dumping Intelligence</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm max-w-xl leading-relaxed">
                Real-time geographic dumping hotspot prediction, citizen incident reporting with
                visual AI verification, and field inspection management across {s?.total_areas || 0} evaluated municipal units.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/20 text-center min-w-20">
                <div className="text-2xl font-extrabold text-red-300">{s?.critical_risk_areas || 0}</div>
                <div className="text-xs text-red-200/70 font-medium">Critical Zones</div>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/20 text-center min-w-20">
                <div className="text-2xl font-extrabold text-orange-300">{s?.verified_incidents || 0}</div>
                <div className="text-xs text-orange-200/70 font-medium">Verified Incidents</div>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/20 text-center min-w-20">
                <div className="text-2xl font-extrabold text-amber-300">{(s?.total_e_waste_tonnage_detected || 0).toFixed(2)}t</div>
                <div className="text-xs text-amber-200/70 font-medium">E-Waste Detected</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ─── Tabs ────────────────────────────────────────────────────────── */}
        <div className="flex gap-1 p-1 bg-white rounded-2xl shadow-sm border border-sage/10 overflow-x-auto no-scrollbar">
          {TABS.map(tab => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-md'
                    : 'text-sage hover:text-charcoal hover:bg-ivory'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ─── Overview Tab ─────────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard label="Total Areas Evaluated" value={s?.total_areas || 0} icon={MapPin} color="border-slate-200" />
              <KpiCard label="Critical Risk Zones" value={s?.critical_risk_areas || 0} icon={AlertTriangle} color="border-red-200" sub="Immediate action needed" />
              <KpiCard label="High Risk Areas" value={s?.high_risk_areas || 0} icon={Flame} color="border-orange-200" sub="Proactive monitoring" />
              <KpiCard label="Citizen Reports" value={s?.total_citizen_reports || 0} icon={FileText} color="border-blue-200" sub={`${s?.pending_reports || 0} pending`} />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard label="Moderate Risk" value={s?.moderate_risk_areas || 0} icon={Eye} color="border-amber-200" />
              <KpiCard label="Low Risk" value={s?.low_risk_areas || 0} icon={CheckCircle2} color="border-emerald-200" />
              <KpiCard label="Field Inspections" value={s?.total_field_inspections || 0} icon={Activity} color="border-purple-200" />
              <KpiCard label="E-Waste Detected" value={`${(s?.total_e_waste_tonnage_detected || 0).toFixed(2)} t`} icon={Zap} color="border-red-200" sub="Metric tonnes confirmed" />
            </div>

            {/* Risk breakdown donut-style bar */}
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm p-6">
              <h3 className="text-base font-bold text-charcoal mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-red-500" /> Geographic Risk Distribution
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Critical', count: s?.critical_risk_areas || 0, color: '#ef4444' },
                  { label: 'High', count: s?.high_risk_areas || 0, color: '#f97316' },
                  { label: 'Moderate', count: s?.moderate_risk_areas || 0, color: '#f59e0b' },
                  { label: 'Low', count: s?.low_risk_areas || 0, color: '#10b981' },
                ].map(item => {
                  const pct = s?.total_areas ? (item.count / s.total_areas) * 100 : 0
                  return (
                    <div key={item.label}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-charcoal">{item.label}</span>
                        <span className="text-sm font-bold" style={{ color: item.color }}>{item.count} areas ({pct.toFixed(1)}%)</span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{ background: item.color }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Top hotspots */}
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm p-6">
              <h3 className="text-base font-bold text-charcoal mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" /> Priority Inspection Queue
              </h3>
              <div className="space-y-3">
                {(overview?.top_hotspots || []).map((h, i) => (
                  <motion.div
                    key={h.area_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center gap-4 p-4 rounded-xl border ${RISK_COLORS[h.risk_label]?.border} ${RISK_COLORS[h.risk_label]?.bg} cursor-pointer hover:shadow-md transition-all`}
                      onClick={() => {
                      setActiveTab('map')
                      if (h.latitude && h.longitude) {
                        setMapCenter([h.latitude, h.longitude])
                        setMapZoom(13)
                      }
                    }}
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm"
                      style={{ background: RISK_COLORS[h.risk_label]?.hex + '22', color: RISK_COLORS[h.risk_label]?.hex }}>
                      #{i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-charcoal text-sm truncate">{h.ward_name}</div>
                      <div className="text-xs text-sage">{h.city} · {h.district}</div>
                    </div>
                    <div className="text-right">
                      <RiskBadge level={h.risk_label} />
                      <div className="text-xs text-sage mt-1">Score: {h.risk_score}%</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-sage flex-shrink-0" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ─── Risk Map Tab ─────────────────────────────────────────────────── */}
        {activeTab === 'map' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Command Bar & Filters */}
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm p-4 space-y-3">
              {/* Top Row: City switchers + Map Theme + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-charcoal mr-1 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-red-500" /> Sector:
                  </span>
                  {[
                    { id: '', label: 'All Regions' },
                    { id: 'Bengaluru', label: 'Bengaluru (BBMP)' },
                    { id: 'Delhi', label: 'Delhi NCR' },
                    { id: 'Noida', label: 'Noida' },
                  ].map(c => (
                    <button
                      key={c.id}
                      onClick={() => handleCitySelect(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        mapCity === c.id
                          ? 'bg-slate-900 text-white shadow-md'
                          : 'bg-ivory text-charcoal hover:bg-slate-100'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {/* Theme Switcher */}
                  <button
                    onClick={() => setMapTheme(t => t === 'dark' ? 'light' : 'dark')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-charcoal flex items-center gap-1.5 transition"
                  >
                    <Radio className="w-3.5 h-3.5 text-red-500" />
                    {mapTheme === 'dark' ? 'Tactical Dark' : 'Standard Light'}
                  </button>

                  {/* Ward search input */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-sage absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search ward / district..."
                      value={searchWard}
                      onChange={e => setSearchWard(e.target.value)}
                      className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-sage/20 bg-ivory focus:outline-none focus:border-red-400 w-44"
                    />
                    {searchWard && (
                      <button onClick={() => setSearchWard('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sage hover:text-charcoal">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Working interactive risk buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-charcoal mr-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-red-500" /> Hazard Filter:
                  </span>
                  {[
                    { level: '', label: 'All Hazards', hex: '#475569', count: mapAreas.length },
                    { level: '3', label: 'Critical Risk', hex: '#ef4444', count: mapAreas.filter(a => a.risk_level === 3).length },
                    { level: '2', label: 'High Risk', hex: '#f97316', count: mapAreas.filter(a => a.risk_level === 2).length },
                    { level: '1', label: 'Moderate Risk', hex: '#f59e0b', count: mapAreas.filter(a => a.risk_level === 1).length },
                    { level: '0', label: 'Low Risk', hex: '#10b981', count: mapAreas.filter(a => a.risk_level === 0).length },
                  ].map(btn => {
                    const isActive = mapRisk === btn.level
                    return (
                      <button
                        key={btn.level}
                        onClick={() => setMapRisk(isActive && btn.level !== '' ? '' : btn.level)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border ${
                          isActive
                            ? 'text-white shadow-lg scale-105'
                            : 'bg-white text-charcoal hover:bg-slate-50 border-slate-200'
                        }`}
                        style={isActive ? { background: btn.hex, borderColor: btn.hex, boxShadow: `0 4px 12px ${btn.hex}40` } : {}}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: btn.hex }} />
                        {btn.label}
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isActive ? 'bg-white/30 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          {btn.count}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="text-xs text-sage font-semibold flex items-center gap-2">
                  <span className="flex items-center gap-1 text-emerald-600 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" /> Live Radar Active
                  </span>
                  <span>· Showing <strong>{filteredAreas.length}</strong> wards</span>
                </div>
              </div>
            </div>

            {/* Map Container with Animated Radar Markers */}
            <div className={`rounded-3xl overflow-hidden border border-slate-700/30 shadow-2xl relative ${mapTheme === 'dark' ? 'dark-map-tiles' : ''}`} style={{ height: '560px' }}>
              <MapContainer
                center={mapCenter}
                zoom={mapZoom}
                style={{ height: '100%', width: '100%' }}
                zoomControl
              >
                <MapFlyController center={mapCenter} zoom={mapZoom} />

                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {filteredAreas.map(area => {
                  const isSelected = selectedArea?.id === area.id
                  const icon = createRadarIcon(area.risk_label, isSelected)
                  return (
                    <Marker
                      key={area.id}
                      position={[area.center_latitude, area.center_longitude]}
                      icon={icon}
                      eventHandlers={{
                        click: () => {
                          setSelectedArea(area)
                          setMapCenter([area.center_latitude, area.center_longitude])
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -14]} opacity={0.95}>
                        <div className="text-xs font-bold text-gray-900">{area.ward_name}</div>
                        <div className="text-[11px] text-gray-600">{area.city} · Score: {area.risk_score_100}%</div>
                      </Tooltip>
                      <Popup maxWidth={280}>
                        <div className="p-1 font-sans">
                          <div className="font-extrabold text-sm text-gray-900 mb-0.5">{area.ward_name}</div>
                          <div className="text-xs text-gray-500 mb-2">{area.city}, {area.district}</div>
                          <div className="flex items-center gap-1.5 mb-2 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: RISK_COLORS[area.risk_label]?.hex }} />
                            <span className="font-bold text-xs">{area.risk_label} RISK</span>
                            <span className="text-xs ml-auto font-extrabold text-gray-700">{area.risk_score_100}%</span>
                          </div>
                          {area.top_factors.slice(0, 2).map((f, i) => (
                            <div key={i} className="text-xs text-gray-600 mb-0.5">▸ {f.factor}</div>
                          ))}
                          <button
                            onClick={() => setSelectedArea(area)}
                            className="mt-2 text-xs bg-red-600 text-white font-bold px-3 py-1.5 rounded-lg hover:bg-red-700 w-full transition shadow-sm"
                          >
                            Inspect Ward Telemetry
                          </button>
                        </div>
                      </Popup>
                    </Marker>
                  )
                })}
              </MapContainer>

              {/* Animated Radar Legend in top right corner of the map */}
              <div className="absolute top-4 right-4 z-[1000] bg-slate-900/90 backdrop-blur-md rounded-2xl p-3 border border-slate-700/60 shadow-xl text-white text-xs space-y-1.5">
                <div className="font-extrabold text-[11px] text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" /> Hotspot Legend
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 shadow-sm" />
                  <span className="text-slate-200">Critical Dumping Zone</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-500 shadow-sm" />
                  <span className="text-slate-200">High Risk Area</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 shadow-sm" />
                  <span className="text-slate-200">Moderate Vulnerability</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm" />
                  <span className="text-slate-200">Routine Surveillance</span>
                </div>
              </div>
            </div>

            {/* Area detail panel */}
            <AnimatePresence>
              {selectedArea && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className={`bg-white rounded-2xl border-2 ${RISK_COLORS[selectedArea.risk_label]?.border} shadow-lg p-6`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-charcoal">{selectedArea.ward_name}</h3>
                      <div className="text-sm text-sage">{selectedArea.city} · {selectedArea.district} · {selectedArea.ulb_name}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RiskBadge level={selectedArea.risk_label} />
                      <button onClick={() => setSelectedArea(null)} className="p-1 rounded-lg hover:bg-ivory text-sage">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                    <div className="text-center p-3 bg-ivory rounded-xl">
                      <div className="text-xl font-extrabold text-charcoal">{selectedArea.risk_score_100}%</div>
                      <div className="text-xs text-sage mt-0.5">Risk Score</div>
                    </div>
                    <div className="text-center p-3 bg-ivory rounded-xl">
                      <div className="text-xl font-extrabold text-charcoal">{(selectedArea.risk_probability * 100).toFixed(0)}%</div>
                      <div className="text-xs text-sage mt-0.5">Model Confidence</div>
                    </div>
                    <div className="text-center p-3 bg-ivory rounded-xl">
                      <div className="text-xl font-extrabold text-charcoal">{selectedArea.waste_sites_count}</div>
                      <div className="text-xs text-sage mt-0.5">Waste Sites</div>
                    </div>
                    <div className="text-center p-3 bg-ivory rounded-xl">
                      <div className="text-xs font-semibold text-charcoal leading-tight">{selectedArea.land_use_type}</div>
                      <div className="text-xs text-sage mt-0.5">Land Use</div>
                    </div>
                  </div>

                  {selectedArea.top_factors.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-charcoal mb-3 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-red-500" /> Contributing Risk Factors
                      </h4>
                      <div className="space-y-2">
                        {selectedArea.top_factors.map((f, i) => (
                          <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${f.impact === 'Critical' ? 'bg-red-50 border border-red-100' : f.impact === 'High' ? 'bg-orange-50 border border-orange-100' : 'bg-amber-50 border border-amber-100'}`}>
                            <AlertCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${f.impact === 'Critical' ? 'text-red-500' : f.impact === 'High' ? 'text-orange-500' : 'text-amber-500'}`} />
                            <div>
                              <div className="text-sm font-semibold text-charcoal">{f.factor}</div>
                              {f.detail && <div className="text-xs text-sage mt-0.5">{f.detail}</div>}
                            </div>
                            <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${f.impact === 'Critical' ? 'bg-red-100 text-red-700' : f.impact === 'High' ? 'bg-orange-100 text-orange-700' : 'bg-amber-100 text-amber-700'}`}>
                              {f.impact}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ─── Citizen Reports Tab ──────────────────────────────────────────── */}
        {activeTab === 'reports' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-charcoal flex items-center gap-2">
                <FileText className="w-5 h-5 text-red-500" /> Citizen Reports
                <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">{reports.length}</span>
              </h2>
              <button
                onClick={() => setActiveTab('report-submit')}
                className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:shadow-lg transition-all"
              >
                <Camera className="w-4 h-4" /> File New Report
              </button>
            </div>

            {reports.length === 0 ? (
              <div className="text-center py-16 text-sage">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-semibold">No reports yet</p>
                <p className="text-sm mt-1">Be the first to report illegal dumping in your area.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((rep, i) => {
                  const statusColor = {
                    PENDING: 'bg-amber-50 border-amber-200 text-amber-700',
                    UNDER_INSPECTION: 'bg-blue-50 border-blue-200 text-blue-700',
                    CONFIRMED: 'bg-red-50 border-red-200 text-red-700',
                    REJECTED: 'bg-slate-50 border-slate-200 text-slate-500',
                  }[rep.report_status] || 'bg-slate-50 border-slate-200 text-slate-500'

                  const aiColor = rep.ai_verification_status === 'VERIFIED_EWASTE'
                    ? 'text-red-600 bg-red-50 border-red-200'
                    : rep.ai_verification_status === 'NO_DUMPING_DETECTED'
                    ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
                    : 'text-amber-600 bg-amber-50 border-amber-200'

                  return (
                    <motion.div
                      key={rep.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="bg-white rounded-2xl border border-sage/10 shadow-sm p-5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                            <AlertTriangle className="w-5 h-5 text-red-500" />
                          </div>
                          <div>
                            <div className="font-bold text-charcoal text-sm">{rep.report_number}</div>
                            <div className="text-xs text-sage mt-0.5">
                              {rep.ward_name}{rep.city ? ` · ${rep.city}` : ''} · {rep.suspected_waste_type.replace('_', ' ').toUpperCase()}
                            </div>
                            {rep.address && <div className="text-xs text-sage/70 mt-0.5 italic">{rep.address}</div>}
                            <div className="text-xs text-sage/60 mt-1">{new Date(rep.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusColor}`}>
                            {rep.report_status.replace('_', ' ')}
                          </span>
                          {rep.ai_verification_status && (
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${aiColor}`}>
                              AI: {rep.ai_verification_status.replace(/_/g, ' ')}
                              {rep.ai_confidence ? ` (${(rep.ai_confidence * 100).toFixed(0)}%)` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      {rep.ai_notes && (
                        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <p className="text-xs text-charcoal/70 italic">{rep.ai_notes}</p>
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ─── Submit Report Tab ────────────────────────────────────────────── */}
        {activeTab === 'report-submit' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-red-500 to-orange-500 p-6">
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                  <Camera className="w-6 h-6" /> Report Illegal Dumping
                </h2>
                <p className="text-red-100 text-sm mt-1">
                  Submit photographic evidence of suspected e-waste dumping. AI visual verification runs automatically.
                </p>
              </div>
              <form onSubmit={handleSubmitReport} className="p-6 space-y-5">
                {/* GPS */}
                <div>
                  <label className="text-sm font-bold text-charcoal mb-2 block">📍 GPS Coordinates <span className="text-red-500">*</span></label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Latitude"
                      value={reportLat}
                      onChange={e => setReportLat(e.target.value)}
                      className="flex-1 border border-sage/20 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-400"
                    />
                    <input
                      type="text"
                      placeholder="Longitude"
                      value={reportLon}
                      onChange={e => setReportLon(e.target.value)}
                      className="flex-1 border border-sage/20 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-400"
                    />
                    <button
                      type="button"
                      onClick={grabGPS}
                      disabled={gpsLoading}
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      {gpsLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                      GPS
                    </button>
                  </div>
                  {reportLat && reportLon && (
                    <div className="mt-1.5 text-xs text-emerald-600 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Location captured: {reportLat}, {reportLon}
                    </div>
                  )}
                </div>

                {/* Address */}
                <div>
                  <label className="text-sm font-bold text-charcoal mb-2 block">📌 Nearby Address / Landmark</label>
                  <input
                    type="text"
                    placeholder="e.g. Near Koramangala water tank, 2nd Cross"
                    value={reportAddr}
                    onChange={e => setReportAddr(e.target.value)}
                    className="w-full border border-sage/20 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-400"
                  />
                </div>

                {/* Waste type */}
                <div>
                  <label className="text-sm font-bold text-charcoal mb-2 block">♻️ Suspected Waste Type</label>
                  <select
                    value={reportWasteType}
                    onChange={e => setReportWasteType(e.target.value)}
                    className="w-full border border-sage/20 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-400"
                  >
                    <option value="e_waste">🖥️ Electronic / E-Waste</option>
                    <option value="general_waste">🗑️ General Municipal Waste</option>
                    <option value="hazardous_waste">☢️ Hazardous Chemicals / Batteries</option>
                    <option value="mixed">🔀 Mixed / Unknown</option>
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="text-sm font-bold text-charcoal mb-2 block">📝 Description</label>
                  <textarea
                    rows={3}
                    placeholder="Describe what you observed — approximate quantity, type of items, duration, etc."
                    value={reportDesc}
                    onChange={e => setReportDesc(e.target.value)}
                    className="w-full border border-sage/20 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-400 resize-none"
                  />
                </div>

                {/* Photo upload */}
                <div>
                  <label className="text-sm font-bold text-charcoal mb-2 block">📸 Attach Photograph</label>
                  <div
                    className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${reportFile ? 'border-red-400 bg-red-50' : 'border-sage/30 hover:border-red-300 hover:bg-red-50/30'}`}
                    onClick={() => fileRef.current?.click()}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileRef}
                      onChange={e => setReportFile(e.target.files?.[0] || null)}
                    />
                    {reportFile ? (
                      <div className="flex items-center justify-center gap-2 text-red-600">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="text-sm font-semibold">{reportFile.name}</span>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 mx-auto mb-2 text-sage/50" />
                        <p className="text-sm text-sage">Click to attach photo evidence</p>
                        <p className="text-xs text-sage/60 mt-1">AI will analyze the image for e-waste and waste classification</p>
                      </>
                    )}
                  </div>
                </div>

                {/* Info box */}
                <div className="flex gap-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
                  <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-blue-700">
                    Your report will be AI-verified using our MobileNetV3-Small visual waste detector.
                    Accurate GPS coordinates and clear photos improve detection confidence and expedite field inspection.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !reportLat || !reportLon}
                  className="w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Submitting &amp; Running AI Verification…</>
                  ) : (
                    <><Shield className="w-4 h-4" /> Submit Report to EcoNex Sentinel</>
                  )}
                </button>

                {/* Result */}
                <AnimatePresence>
                  {submitResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`p-4 rounded-xl border ${submitResult.error ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}
                    >
                      {submitResult.error ? (
                        <div className="flex items-center gap-2 text-red-700 text-sm font-semibold">
                          <AlertCircle className="w-4 h-4" /> {submitResult.error}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                            <CheckCircle2 className="w-4 h-4" /> Report Submitted Successfully!
                          </div>
                          <div className="text-xs text-emerald-700/80">
                            Report No: <strong>{submitResult.report?.report_number}</strong>
                          </div>
                          <div className="text-xs text-emerald-700/80">
                            Nearest Ward: <strong>{submitResult.report?.nearest_ward}</strong>
                          </div>
                          {submitResult.report?.ai_verification && (
                            <div className="mt-2 p-2 bg-white rounded-lg border border-emerald-200">
                              <div className="text-xs font-bold text-charcoal mb-1">AI Visual Verification</div>
                              <div className="text-xs text-charcoal/70">
                                Status: <strong>{submitResult.report.ai_verification.status}</strong>
                                {submitResult.report.ai_verification.confidence && (
                                  <> · Confidence: <strong>{(submitResult.report.ai_verification.confidence * 100).toFixed(0)}%</strong></>
                                )}
                              </div>
                              {submitResult.report.ai_verification.notes && (
                                <div className="text-xs italic text-charcoal/60 mt-1">{submitResult.report.ai_verification.notes}</div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </motion.div>
        )}

        {/* ─── AI Performance Tab ───────────────────────────────────────────── */}
        {activeTab === 'performance' && modelPerf && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Geo model */}
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-charcoal">{modelPerf.geographical_model.model_name}</h3>
                  <div className="text-sm text-sage">{modelPerf.geographical_model.algorithm}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                {[
                  { label: 'Accuracy', value: `${(modelPerf.geographical_model.accuracy * 100).toFixed(2)}%`, color: 'text-emerald-600' },
                  { label: 'Macro F1-Score', value: modelPerf.geographical_model.macro_f1.toFixed(4), color: 'text-blue-600' },
                  { label: 'Spatial Validation', value: 'Spatial Split', color: 'text-orange-600' },
                ].map(m => (
                  <div key={m.label} className="p-4 bg-slate-50 rounded-xl text-center">
                    <div className={`text-xl font-extrabold ${m.color}`}>{m.value}</div>
                    <div className="text-xs text-sage mt-0.5">{m.label}</div>
                  </div>
                ))}
              </div>

              <h4 className="text-sm font-bold text-charcoal mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-red-500" /> Feature Importance (XGBoost)
              </h4>
              <div className="space-y-2.5">
                {modelPerf.geographical_model.feature_importances.map(f => (
                  <div key={f.feature}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-charcoal">{f.feature}</span>
                      <span className="text-xs font-bold text-blue-600">{(f.weight * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${f.weight * 100}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 p-3 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-700 font-medium">
                  🧠 <strong>Spatial Evaluation:</strong> Model trained on Bengaluru (BBMP) ward data, tested blind on
                  Delhi NCR wards — zero data leakage. Achieved 82.26% accuracy with 0.8245 Macro-F1.
                </p>
              </div>
            </div>

            {/* Visual model */}
            <div className="bg-white rounded-2xl border border-sage/10 shadow-sm p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center">
                  <Camera className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-charcoal">{modelPerf.visual_model.model_name}</h3>
                  <div className="text-sm text-sage">{modelPerf.visual_model.algorithm}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-slate-50 rounded-xl text-center">
                  <div className="text-xl font-extrabold text-emerald-600">{(modelPerf.visual_model.accuracy * 100).toFixed(2)}%</div>
                  <div className="text-xs text-sage mt-0.5">Test Accuracy</div>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl text-center">
                  <div className="text-xl font-extrabold text-blue-600">{modelPerf.visual_model.macro_f1.toFixed(4)}</div>
                  <div className="text-xs text-sage mt-0.5">Macro F1-Score</div>
                </div>
              </div>

              <h4 className="text-sm font-bold text-charcoal mb-3">Per-Class Performance</h4>
              <div className="space-y-3">
                {modelPerf.visual_model.classes.map(cls => (
                  <div key={cls.class} className="p-3 bg-slate-50 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-charcoal">{cls.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-sage">Precision</span>
                          <span className="font-bold text-blue-600">{(cls.precision * 100).toFixed(0)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-blue-500" style={{ width: `${cls.precision * 100}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-sage">Recall</span>
                          <span className="font-bold text-emerald-600">{(cls.recall * 100).toFixed(0)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${cls.recall * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

      </div>
    </DashboardLayout>
  )
}
