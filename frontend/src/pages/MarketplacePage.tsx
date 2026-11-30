import 'leaflet/dist/leaflet.css'
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, Search, X, Loader2, AlertCircle,
  Truck, Filter, ShieldCheck, Navigation, ExternalLink,
  Phone, Mail, Globe, Building2, RefreshCw, ChevronDown,
  SlidersHorizontal, Zap, CheckCircle2, Map, List,
  ArrowUpDown, Package, Wifi, WifiOff
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'

// ── Leaflet icon fix ──────────────────────────────────────────────────────────
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ── Animated Leaflet Radar Icons ──────────────────────────────────────────
const userIcon = L.divIcon({
  className: 'custom-user-marker',
  html: `
    <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:28px;height:28px;border-radius:50%;background:rgba(59,130,246,0.35);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
      <div style="position:relative;width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid white;box-shadow:0 0 10px rgba(37,99,235,0.8);"></div>
    </div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
})

const verifiedIcon = L.divIcon({
  className: 'custom-verified-marker',
  html: `
    <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:34px;height:34px;border-radius:50%;background:rgba(16,185,129,0.35);animation:pulse-ring-green 2s infinite;"></div>
      <div style="position:relative;width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg, #10b981, #059669);border:2.5px solid white;box-shadow:0 0 10px rgba(16,185,129,0.7);display:flex;align-items:center;justify-content:center;color:white;font-size:12px;font-weight:bold;">
        ♻
      </div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -17],
})

const externalIcon = L.divIcon({
  className: 'custom-external-marker',
  html: `
    <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:28px;height:28px;border-radius:50%;background:rgba(245,158,11,0.25);animation:pulse-ring-orange 2.2s infinite;"></div>
      <div style="position:relative;width:18px;height:18px;border-radius:50%;background:linear-gradient(135deg, #f59e0b, #d97706);border:2px solid white;box-shadow:0 0 8px rgba(245,158,11,0.6);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;">
        🏭
      </div>
    </div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
})

const pendingIcon = L.divIcon({
  className: 'custom-pending-marker',
  html: `
    <div style="position:relative;width:26px;height:26px;display:flex;align-items:center;justify-content:center;">
      <div style="position:relative;width:16px;height:16px;border-radius:50%;background:linear-gradient(135deg, #3b82f6, #1d4ed8);border:2px solid white;box-shadow:0 0 6px rgba(59,130,246,0.6);display:flex;align-items:center;justify-content:center;color:white;font-size:9px;">
        ⏳
      </div>
    </div>
  `,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -13],
})

// ── Types ─────────────────────────────────────────────────────────────────────

interface RecyclerItem {
  id: string
  source: 'econex' | 'osm'
  source_label: string
  facility_type: string
  business_name: string
  is_verified: boolean
  econex_verified: boolean
  verification_status?: string
  latitude?: number | null
  longitude?: number | null
  address?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
  contact_phone?: string | null
  contact_email?: string | null
  website?: string | null
  accepted_categories: string[]
  collection_capacity_kg?: number | null
  trust_score?: any
  distance_km?: number | null
  opening_hours?: string | null
  user_id?: string
}

interface GpsLocation {
  lat: number
  lon: number
  label: string
}

// ── Constants ─────────────────────────────────────────────────────────────────

const INDIA_CENTER: [number, number] = [20.5937, 78.9629]

const RADIUS_OPTIONS = [5, 10, 25, 50, 100]

const CAT_LABEL: Record<string, string> = {
  laptop: 'Laptop', mobile_phone: 'Mobile', battery: 'Battery',
  keyboard: 'Keyboard', mouse: 'Mouse', pcb: 'Circuit Board', monitor: 'Monitor',
  printer: 'Printer', television: 'Television', cables: 'Cables',
  charger_adapter: 'Charger/Adapter', other_ewaste: 'Other E-Waste',
}

const CAT_ICONS: Record<string, string> = {
  laptop: '💻', mobile_phone: '📱', battery: '🔋', keyboard: '⌨️', mouse: '🖱️',
  pcb: '🔌', monitor: '🖥️', printer: '🖨️', television: '📺', cables: '🔗',
  charger_adapter: '🔌', other_ewaste: '♻️',
}

const ALL_CATEGORIES = Object.keys(CAT_LABEL)

function distLabel(km?: number | null) {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

function googleMapsUrl(lat: number, lon: number, name: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&destination_place_id=${encodeURIComponent(name)}`
}

// ── Map flyto controller ───────────────────────────────────────────────────────

function FlyToLocation({ target }: { target: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 14, { duration: 1 })
  }, [target, map])
  return null
}

function RecenterButton({ pos }: { pos: GpsLocation | null }) {
  const map = useMap()
  if (!pos) return null
  return (
    <button
      onClick={() => map.flyTo([pos.lat, pos.lon], 13)}
      className="absolute bottom-4 right-4 z-[1000] bg-white rounded-xl shadow-lg p-2 border border-gray-200 hover:bg-gray-50 transition-colors"
      title="Re-center to your location"
    >
      <Navigation className="w-5 h-5 text-blue-600" />
    </button>
  )
}

// ── GPS location hook ──────────────────────────────────────────────────────────

type GpsStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'error'

function useGpsLocation() {
  const [status, setStatus] = useState<GpsStatus>('idle')
  const [location, setLocation] = useState<GpsLocation | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('denied')
      setErrorMsg('Geolocation is not supported by your browser.')
      return
    }
    setStatus('requesting')
    setErrorMsg(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your Location' })
        setStatus('granted')
      },
      (err) => {
        setStatus(err.code === 1 ? 'denied' : 'error')
        setErrorMsg(
          err.code === 1
            ? 'Location permission denied. Use manual search below.'
            : 'Could not get your location. Try manual search.'
        )
      },
      { timeout: 10000, maximumAge: 60000 }
    )
  }, [])

  return { status, location, errorMsg, request, setLocation }
}

// ── Skeleton card ──────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="p-4 rounded-2xl border border-gray-100 bg-white animate-pulse space-y-3">
      <div className="flex gap-3">
        <div className="w-12 h-12 rounded-xl bg-gray-200 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
        </div>
      </div>
      <div className="h-3 bg-gray-100 rounded w-full" />
      <div className="flex gap-2">
        <div className="h-7 bg-gray-100 rounded-lg flex-1" />
        <div className="h-7 bg-gray-100 rounded-lg flex-1" />
      </div>
    </div>
  )
}

// ── Recycler card ──────────────────────────────────────────────────────────────

function RecyclerCard({
  item,
  selected,
  userLocation,
  onSelect,
  onRequestPickup,
}: {
  item: RecyclerItem
  selected: boolean
  userLocation: GpsLocation | null
  onSelect: () => void
  onRequestPickup: () => void
}) {
  const navigate = useNavigate()
  const isEcoNex = item.source === 'econex'
  const isVerified = item.econex_verified
  const dist = distLabel(item.distance_km)

  const dirUrl =
    item.latitude && item.longitude
      ? googleMapsUrl(item.latitude, item.longitude, item.business_name)
      : null

  const avatarLetter = (item.business_name || 'R')[0].toUpperCase()
  const avatarBg = isVerified
    ? 'bg-emerald-600'
    : isEcoNex
    ? 'bg-blue-500'
    : 'bg-amber-500'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onSelect}
      className={`group rounded-2xl border cursor-pointer transition-all duration-200 overflow-hidden ${
        selected
          ? 'border-emerald-400 shadow-lg shadow-emerald-100 ring-1 ring-emerald-300'
          : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-md'
      }`}
    >
      {/* Header */}
      <div className={`p-4 ${selected ? 'bg-emerald-50' : 'bg-white'}`}>
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className={`w-12 h-12 rounded-xl ${avatarBg} flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-sm`}>
            {avatarLetter}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-1">
              <h3 className="font-bold text-gray-900 text-sm leading-tight truncate pr-1">
                {item.business_name}
              </h3>
              {dist && (
                <span className="flex-shrink-0 text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  {dist}
                </span>
              )}
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-1 mt-1">
              {isVerified && (
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> EcoNex Verified
                </span>
              )}
              {isEcoNex && !isVerified && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full border border-blue-200">
                  <Zap className="w-3 h-3" /> EcoNex
                </span>
              )}
              {!isEcoNex && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-200">
                  <MapPin className="w-3 h-3" /> {item.facility_type}
                </span>
              )}
            </div>

            {/* Location */}
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1 truncate">
              <MapPin className="w-3 h-3 flex-shrink-0" />
              {[item.address, item.city, item.state].filter(Boolean).join(', ') || 'Location on map'}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 pb-3 space-y-2 border-t border-gray-100 bg-white">
        {/* Categories */}
        {item.accepted_categories?.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2">
            {item.accepted_categories.slice(0, 5).map(cat => (
              <span key={cat} className="text-xs bg-gray-50 text-gray-600 px-1.5 py-0.5 rounded-md border border-gray-200">
                {CAT_ICONS[cat]} {CAT_LABEL[cat] ?? cat}
              </span>
            ))}
            {item.accepted_categories.length > 5 && (
              <span className="text-xs text-gray-400">+{item.accepted_categories.length - 5}</span>
            )}
          </div>
        )}

        {/* Contact row */}
        <div className="flex items-center gap-3 text-xs text-gray-500">
          {item.contact_phone && (
            <a href={`tel:${item.contact_phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1 hover:text-emerald-600">
              <Phone className="w-3 h-3" /> {item.contact_phone}
            </a>
          )}
          {item.website && (
            <a href={item.website} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="flex items-center gap-1 hover:text-emerald-600">
              <Globe className="w-3 h-3" /> Website
            </a>
          )}
          {item.collection_capacity_kg && (
            <span className="flex items-center gap-1">
              <Package className="w-3 h-3" /> {item.collection_capacity_kg} kg/day
            </span>
          )}
        </div>

        {/* Distance note */}
        {item.distance_km != null && (
          <p className="text-[11px] text-gray-400 italic">
            ~{item.distance_km.toFixed(1)} km straight-line distance
          </p>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 pt-1">
          {isEcoNex && (
            <button
              onClick={e => { e.stopPropagation(); navigate(`/recyclers/${item.id}`) }}
              className="flex-1 text-xs px-2 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors font-medium flex items-center justify-center gap-1"
            >
              <Building2 className="w-3 h-3" /> View Profile
            </button>
          )}
          {dirUrl && (
            <a
              href={dirUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="flex-1 text-xs px-2 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors font-medium flex items-center justify-center gap-1"
            >
              <Navigation className="w-3 h-3" /> Directions
            </a>
          )}
          {isEcoNex && (
            <button
              onClick={e => { e.stopPropagation(); onRequestPickup() }}
              className="flex-1 text-xs px-2 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors font-medium flex items-center justify-center gap-1"
            >
              <Truck className="w-3 h-3" /> Pickup
            </button>
          )}
          {!isEcoNex && item.contact_phone && (
            <a
              href={`tel:${item.contact_phone}`}
              onClick={e => e.stopPropagation()}
              className="flex-1 text-xs px-2 py-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition-colors font-medium flex items-center justify-center gap-1"
            >
              <Phone className="w-3 h-3" /> Call
            </a>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ── Filter Panel ──────────────────────────────────────────────────────────────

function FilterPanel({
  radius,
  setRadius,
  source,
  setSource,
  categories,
  setCategories,
  sortBy,
  setSortBy,
  verifiedOnly,
  setVerifiedOnly,
  onClear,
}: {
  radius: number
  setRadius: (r: number) => void
  source: string
  setSource: (s: string) => void
  categories: string[]
  setCategories: (c: string[]) => void
  sortBy: string
  setSortBy: (s: string) => void
  verifiedOnly: boolean
  setVerifiedOnly: (v: boolean) => void
  onClear: () => void
}) {
  const toggleCat = (cat: string) =>
    setCategories(categories.includes(cat) ? categories.filter(c => c !== cat) : [...categories, cat])

  return (
    <div className="p-4 space-y-4 bg-white border-b border-gray-200">
      {/* Distance radius */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
          <Navigation className="w-3.5 h-3.5 text-blue-500" /> Search Radius
        </p>
        <div className="flex flex-wrap gap-1.5">
          {RADIUS_OPTIONS.map(r => (
            <button
              key={r}
              onClick={() => setRadius(r)}
              className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all ${
                radius === r
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'border-gray-300 text-gray-600 hover:border-emerald-400'
              }`}
            >
              {r} km
            </button>
          ))}
        </div>
      </div>

      {/* Source filter */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-2">Recycler Type</p>
        <div className="flex gap-2">
          {[
            { val: 'all', label: 'All Sources' },
            { val: 'econex', label: '🏢 EcoNex Only' },
            { val: 'osm', label: '🗺️ External Only' },
          ].map(opt => (
            <button
              key={opt.val}
              onClick={() => setSource(opt.val)}
              className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all ${
                source === opt.val
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-gray-300 text-gray-600 hover:border-blue-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Verified toggle */}
      <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={verifiedOnly}
          onChange={e => setVerifiedOnly(e.target.checked)}
          className="rounded text-emerald-600 focus:ring-emerald-500"
        />
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        EcoNex Verified Only
      </label>

      {/* Sort */}
      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />
        <span className="text-xs font-semibold text-gray-700">Sort by:</span>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-1 focus:ring-1 focus:ring-emerald-500"
        >
          <option value="distance">Nearest First</option>
          <option value="verified">Verified First</option>
          <option value="name">Alphabetical</option>
        </select>
      </div>

      {/* Categories */}
      <div>
        <p className="text-xs font-semibold text-gray-700 mb-2">E-Waste Categories</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => toggleCat(cat)}
              className={`text-xs px-2 py-0.5 rounded-full border transition-all ${
                categories.includes(cat)
                  ? 'bg-forest text-white border-forest'
                  : 'border-gray-200 text-gray-600 hover:border-emerald-400'
              }`}
            >
              {CAT_ICONS[cat]} {CAT_LABEL[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Clear */}
      <button
        onClick={onClear}
        className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
      >
        <X className="w-3 h-3" /> Clear all filters
      </button>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function MarketplacePage() {
  const navigate = useNavigate()
  const { status: gpsStatus, location: gpsLocation, errorMsg: gpsError, request: requestGps, setLocation } = useGpsLocation()

  const [items, setItems] = useState<RecyclerItem[]>([])
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [econexCount, setEconexCount] = useState(0)
  const [osmCount, setOsmCount] = useState(0)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mapFlyTarget, setMapFlyTarget] = useState<[number, number] | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list')

  // Location search
  const [locationSearch, setLocationSearch] = useState('')
  const [locationSearching, setLocationSearching] = useState(false)

  // Filters
  const [showFilters, setShowFilters] = useState(false)
  const [radius, setRadius] = useState(25)
  const [sourceFilter, setSourceFilter] = useState('all')
  const [catFilter, setCatFilter] = useState<string[]>([])
  const [sortBy, setSortBy] = useState('distance')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [nameSearch, setNameSearch] = useState('')
  const [nameSearchDebounced, setNameSearchDebounced] = useState('')

  // Trust scores for EcoNex recyclers
  const [trustScores, setTrustScores] = useState<Record<string, any>>({})

  const activeFilters = catFilter.length + (verifiedOnly ? 1 : 0) + (sourceFilter !== 'all' ? 1 : 0)

  // Debounce name search
  useEffect(() => {
    const t = setTimeout(() => setNameSearchDebounced(nameSearch), 400)
    return () => clearTimeout(t)
  }, [nameSearch])

  // Auto-request GPS on mount
  useEffect(() => {
    requestGps()
  }, [])

  // Fetch when location or filters change
  const fetchRecyclers = useCallback(async (loc: { lat: number; lon: number } | null) => {
    setLoading(true)
    setApiError(null)
    try {
      if (loc) {
        const params: any = {
          lat: loc.lat,
          lon: loc.lon,
          radius_km: radius,
          sort_by: sortBy,
        }
        if (sourceFilter !== 'all') params.source = sourceFilter
        if (catFilter.length === 1) params.category = catFilter[0]

        const { data } = await api.get('/recyclers/nearby', { params })
        let resultItems: RecyclerItem[] = data.items || []

        // Apply client-side filters
        if (verifiedOnly) resultItems = resultItems.filter(r => r.econex_verified)
        if (catFilter.length > 1) {
          resultItems = resultItems.filter(r =>
            catFilter.some(c => r.accepted_categories?.includes(c))
          )
        }
        if (nameSearchDebounced) {
          const q = nameSearchDebounced.toLowerCase()
          resultItems = resultItems.filter(r =>
            r.business_name?.toLowerCase().includes(q) ||
            r.city?.toLowerCase().includes(q) ||
            r.pincode?.includes(q)
          )
        }

        setItems(resultItems)
        setEconexCount(data.econex_count || 0)
        setOsmCount(data.osm_count || 0)
      } else {
        // No location: use search endpoint
        const params: any = { sort_by: sortBy }
        if (nameSearchDebounced) params.q = nameSearchDebounced
        if (verifiedOnly) params.verified_only = true
        if (catFilter.length === 1) params.category = catFilter[0]

        const { data } = await api.get('/recyclers/search', { params })
        let resultItems: RecyclerItem[] = data.items || []
        if (catFilter.length > 1) {
          resultItems = resultItems.filter(r =>
            catFilter.some(c => r.accepted_categories?.includes(c))
          )
        }
        setItems(resultItems)
        setEconexCount(resultItems.filter(r => r.source === 'econex').length)
        setOsmCount(0)
      }
    } catch (err: any) {
      setApiError(err?.response?.data?.detail || 'Failed to load recyclers. Please try again.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [radius, sourceFilter, catFilter, sortBy, verifiedOnly, nameSearchDebounced])

  useEffect(() => {
    if (gpsStatus === 'granted' && gpsLocation) {
      fetchRecyclers(gpsLocation)
    } else if (gpsStatus === 'denied' || gpsStatus === 'error') {
      fetchRecyclers(null)
    }
  }, [gpsLocation, gpsStatus, radius, sourceFilter, catFilter, sortBy, verifiedOnly, nameSearchDebounced])

  // Load trust scores for EcoNex recyclers
  useEffect(() => {
    const econexItems = items.filter(i => i.source === 'econex')
    econexItems.forEach(item => {
      if (!trustScores[item.id]) {
        api.get(`/recyclers/${item.id}/trust-score`)
          .then(res => setTrustScores(prev => ({ ...prev, [item.id]: res.data })))
          .catch(() => {})
      }
    })
  }, [items])

  // Manual location search via nominatim
  const handleLocationSearch = async () => {
    if (!locationSearch.trim()) return
    setLocationSearching(true)
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationSearch + ', India')}&format=json&limit=1`,
        { headers: { 'User-Agent': 'EcoNex/1.0' } }
      )
      const results = await resp.json()
      if (results.length > 0) {
        const { lat, lon, display_name } = results[0]
        const newLoc = { lat: parseFloat(lat), lon: parseFloat(lon), label: display_name }
        setLocation(newLoc)
        setLocationSearch('')
      } else {
        setApiError('Location not found. Try a different city or PIN code.')
      }
    } catch {
      setApiError('Location search failed. Please try again.')
    } finally {
      setLocationSearching(false)
    }
  }

  const handleSelectItem = (item: RecyclerItem) => {
    const newId = item.id === selectedId ? null : item.id
    setSelectedId(newId)
    if (newId && item.latitude && item.longitude) {
      setMapFlyTarget([item.latitude, item.longitude])
    }
  }

  const clearFilters = () => {
    setRadius(25)
    setSourceFilter('all')
    setCatFilter([])
    setSortBy('distance')
    setVerifiedOnly(false)
    setNameSearch('')
  }

  const userPos: [number, number] | null = gpsLocation ? [gpsLocation.lat, gpsLocation.lon] : null
  const mapCenter: [number, number] = userPos || INDIA_CENTER

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full -m-4 sm:-m-6 bg-gray-50">

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white px-4 sm:px-6 pt-5 pb-4 flex-shrink-0">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
                  <MapPin className="w-7 h-7" /> Find Nearby Recyclers
                </h1>
                <p className="text-emerald-200 text-sm mt-1">
                  Discover trusted recycling facilities and responsible e-waste collection partners near you.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Mobile view toggle */}
                <div className="lg:hidden flex bg-white/10 rounded-xl p-0.5 border border-white/20">
                  <button
                    onClick={() => setMobileView('list')}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${mobileView === 'list' ? 'bg-white text-emerald-800' : 'text-white'}`}
                  >
                    <List className="w-3.5 h-3.5" /> List
                  </button>
                  <button
                    onClick={() => setMobileView('map')}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${mobileView === 'map' ? 'bg-white text-emerald-800' : 'text-white'}`}
                  >
                    <Map className="w-3.5 h-3.5" /> Map
                  </button>
                </div>
              </div>
            </div>

            {/* Location bar */}
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-3 space-y-2">
              <div className="flex items-center gap-2">
                {/* GPS status indicator */}
                <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-xl flex-shrink-0 ${
                  gpsStatus === 'granted' ? 'bg-emerald-500/30 text-emerald-100' :
                  gpsStatus === 'requesting' ? 'bg-blue-500/30 text-blue-100' :
                  'bg-red-500/30 text-red-100'
                }`}>
                  {gpsStatus === 'granted' ? <Wifi className="w-3.5 h-3.5" /> :
                   gpsStatus === 'requesting' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                   <WifiOff className="w-3.5 h-3.5" />}
                  {gpsStatus === 'granted' && gpsLocation ? gpsLocation.label :
                   gpsStatus === 'requesting' ? 'Detecting…' :
                   'No GPS'}
                </div>

                <button
                  onClick={requestGps}
                  className="flex items-center gap-1 text-xs text-emerald-200 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0"
                  title="Refresh GPS location"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {gpsStatus === 'granted' ? 'Refresh' : 'Use GPS'}
                </button>

                {/* Results count */}
                {!loading && (
                  <span className="text-xs text-emerald-200 ml-auto">
                    {items.length} result{items.length !== 1 ? 's' : ''} found
                    {econexCount > 0 && ` · ${econexCount} EcoNex`}
                    {osmCount > 0 && ` · ${osmCount} external`}
                  </span>
                )}
              </div>

              {/* Manual location search */}
              <form
                onSubmit={e => { e.preventDefault(); handleLocationSearch() }}
                className="flex gap-2"
              >
                <div className="flex-1 relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/50" />
                  <input
                    value={locationSearch}
                    onChange={e => setLocationSearch(e.target.value)}
                    placeholder="Search by city, PIN code or address…"
                    className="w-full bg-white/10 border border-white/20 rounded-xl pl-8 pr-3 py-1.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-1 focus:ring-white/40"
                  />
                </div>
                <button
                  type="submit"
                  disabled={locationSearching || !locationSearch.trim()}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white text-emerald-800 rounded-xl text-xs font-semibold hover:bg-emerald-50 transition-colors disabled:opacity-50"
                >
                  {locationSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  Search
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* GPS error banner */}
        {(gpsStatus === 'denied' || gpsStatus === 'error') && gpsError && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-700 flex-shrink-0">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}

        {/* Filter bar */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-2 flex items-center gap-3 flex-shrink-0">
          {/* Name search */}
          <div className="flex-1 relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              value={nameSearch}
              onChange={e => setNameSearch(e.target.value)}
              placeholder="Search recycler name…"
              className="w-full border border-gray-200 rounded-xl pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {nameSearch && (
              <button onClick={() => setNameSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(f => !f)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-medium transition-colors flex-shrink-0 ${
              showFilters || activeFilters > 0
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-gray-300 text-gray-600 hover:border-emerald-400'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeFilters > 0 && (
              <span className="bg-white/30 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {activeFilters}
              </span>
            )}
          </button>

          {/* Radius quick-select */}
          <div className="hidden sm:flex items-center gap-1 text-xs text-gray-500 flex-shrink-0">
            <Navigation className="w-3.5 h-3.5 text-blue-500" />
            Radius:
            <select
              value={radius}
              onChange={e => setRadius(parseInt(e.target.value))}
              className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:ring-1 focus:ring-emerald-500 ml-1"
            >
              {RADIUS_OPTIONS.map(r => <option key={r} value={r}>{r} km</option>)}
            </select>
          </div>
        </div>

        {/* Filters panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden flex-shrink-0"
            >
              <FilterPanel
                radius={radius} setRadius={setRadius}
                source={sourceFilter} setSource={setSourceFilter}
                categories={catFilter} setCategories={setCatFilter}
                sortBy={sortBy} setSortBy={setSortBy}
                verifiedOnly={verifiedOnly} setVerifiedOnly={setVerifiedOnly}
                onClear={clearFilters}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* API error */}
        {apiError && (
          <div className="mx-4 sm:mx-6 mt-3 flex-shrink-0">
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {apiError}
              <button onClick={() => setApiError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </div>
          </div>
        )}

        {/* Main content: split layout */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── LEFT: Recycler list ── */}
          <div className={`${mobileView === 'map' ? 'hidden' : 'flex'} lg:flex flex-col w-full lg:w-[400px] xl:w-[440px] flex-shrink-0 overflow-y-auto bg-gray-50 border-r border-gray-200`}>
            {loading ? (
              <div className="p-3 space-y-3">
                {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <MapPin className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-700 font-semibold text-lg">No recyclers found</p>
                <p className="text-gray-400 text-sm mt-1 max-w-xs">
                  {gpsLocation
                    ? `No facilities found within ${radius} km. Try expanding your search radius.`
                    : 'Share your location or search by city to discover nearby recyclers.'}
                </p>
                <div className="flex gap-2 mt-4">
                  {gpsLocation && (
                    <button
                      onClick={() => setRadius(r => Math.min(r + 25, 100))}
                      className="text-sm px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                    >
                      Expand to {Math.min(radius + 25, 100)} km
                    </button>
                  )}
                  {!gpsLocation && (
                    <button
                      onClick={requestGps}
                      className="text-sm px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1"
                    >
                      <Navigation className="w-4 h-4" /> Share Location
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 space-y-2.5">
                {/* Legend */}
                <div className="flex items-center gap-3 text-[11px] text-gray-400 px-1 pb-1">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> EcoNex Verified</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block" /> EcoNex</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> External Facility</span>
                </div>
                {items.map(item => (
                  <RecyclerCard
                    key={item.id}
                    item={item}
                    selected={selectedId === item.id}
                    userLocation={gpsLocation}
                    onSelect={() => handleSelectItem(item)}
                    onRequestPickup={() => navigate(`/recyclers/${item.id}`)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: Map ── */}
          <div className={`${mobileView === 'list' ? 'hidden' : 'flex'} lg:flex flex-1 relative`}>
            <MapContainer
              center={mapCenter}
              zoom={userPos ? 11 : 5}
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <FlyToLocation target={mapFlyTarget} />

              {/* User position marker */}
              {userPos && (
                <>
                  <Marker position={userPos} icon={userIcon}>
                    <Popup>
                      <div className="text-sm font-medium text-blue-700">📍 Your Location</div>
                    </Popup>
                  </Marker>
                  <Circle
                    center={userPos}
                    radius={radius * 1000}
                    pathOptions={{ color: '#3B82F6', fillColor: '#3B82F6', fillOpacity: 0.05, weight: 1, dashArray: '6 4' }}
                  />
                </>
              )}

              {/* Recycler markers */}
              {items.map(item => {
                if (!item.latitude || !item.longitude) return null
                const icon = item.econex_verified
                  ? verifiedIcon
                  : item.source === 'osm'
                  ? externalIcon
                  : pendingIcon

                return (
                  <React.Fragment key={item.id}>
                    {selectedId === item.id && (
                      <Circle
                        center={[item.latitude, item.longitude]}
                        radius={1500}
                        pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.25, weight: 2, dashArray: '5 5' }}
                      />
                    )}
                    <Marker
                      position={[item.latitude, item.longitude]}
                      icon={icon}
                      eventHandlers={{ click: () => handleSelectItem(item) }}
                    >
                      <Popup>
                        <div className="min-w-[160px]">
                          <div className="font-semibold text-sm text-gray-800 mb-1">{item.business_name}</div>
                          {item.econex_verified && (
                            <div className="flex items-center gap-1 text-emerald-600 text-xs mb-1 font-bold">
                              <ShieldCheck className="w-3.5 h-3.5" /> EcoNex Verified
                            </div>
                          )}
                          {item.distance_km != null && (
                            <div className="text-xs text-blue-600 font-semibold mb-1">~{item.distance_km.toFixed(1)} km away</div>
                          )}
                          {item.city && (
                            <div className="text-xs text-gray-500 mb-2">{item.city}{item.state ? `, ${item.state}` : ''}</div>
                          )}
                          <div className="flex gap-1">
                            {item.source === 'econex' && (
                              <button
                                onClick={() => navigate(`/recyclers/${item.id}`)}
                                className="text-xs bg-emerald-600 text-white font-bold px-2 py-1.5 rounded-lg hover:bg-emerald-700 w-full transition shadow-sm"
                              >
                                View Profile
                              </button>
                            )}
                            {item.latitude && item.longitude && (
                              <a
                                href={googleMapsUrl(item.latitude, item.longitude, item.business_name)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs bg-blue-600 text-white font-bold px-2 py-1.5 rounded-lg hover:bg-blue-700 w-full text-center block transition shadow-sm"
                              >
                                Directions
                              </a>
                            )}
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  </React.Fragment>
                )
              })}

              <RecenterButton pos={gpsLocation} />
            </MapContainer>

            {/* Map legend overlay */}
            <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200/80 p-3 text-xs space-y-2">
              <div className="font-bold text-gray-800 text-[11px] uppercase tracking-wider mb-1">Live Map Radar</div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500 shadow-sm animate-pulse" />
                <span className="font-medium text-gray-700">Your GPS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-sm flex items-center justify-center text-[8px] text-white font-bold">♻</span>
                <span className="font-medium text-gray-700">EcoNex Verified</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-amber-500 shadow-sm flex items-center justify-center text-[8px] text-white">🏭</span>
                <span className="font-medium text-gray-700">External Recycler</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </DashboardLayout>
  )
}
