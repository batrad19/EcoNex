import 'leaflet/dist/leaflet.css'
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import {
  MapPin, CheckCircle, Phone, Mail, ChevronLeft, Truck, Loader2,
  AlertCircle, X, Calendar, Package, Scale, Info, Building2,
  ShieldCheck, Globe, Navigation, ExternalLink, Zap, Clock,
  Star, ArrowRight
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

// ── Leaflet icon fix ──────────────────────────────────────────────────────────
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const verifiedMarker = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

// ── Types ─────────────────────────────────────────────────────────────────────

interface RecyclerProfile {
  id: string
  user_id: string
  business_name: string
  business_reg_no?: string
  city: string
  state: string
  address?: string
  pincode?: string
  accepted_categories: string[]
  service_areas?: string[]
  collection_capacity_kg?: number
  is_verified: boolean
  verification_status?: string
  latitude?: number | null
  longitude?: number | null
  contact_phone?: string | null
  contact_email?: string | null
  website?: string | null
  description?: string
}

interface CollectionRequestForm {
  pickup_address: string
  preferred_date: string
  item_description: string
  quantity: string
  weight_kg: string
}

// ── Constants ─────────────────────────────────────────────────────────────────

const INDIA_CENTER: [number, number] = [20.5937, 78.9629]

const CAT_LABEL: Record<string, string> = {
  laptop: 'Laptop', mobile_phone: 'Mobile Phone', battery: 'Battery',
  keyboard: 'Keyboard', mouse: 'Mouse', pcb: 'Circuit Board', monitor: 'Monitor',
  printer: 'Printer', television: 'Television', cables: 'Cables',
  charger_adapter: 'Charger/Adapter', other_ewaste: 'Other E-Waste',
}

const CAT_ICON: Record<string, string> = {
  laptop: '💻', mobile_phone: '📱', battery: '🔋', keyboard: '⌨️', mouse: '🖱️',
  pcb: '🔌', monitor: '🖥️', printer: '🖨️', television: '📺', cables: '🔗',
  charger_adapter: '🔋', other_ewaste: '♻️',
}

const EMPTY_FORM: CollectionRequestForm = {
  pickup_address: '', preferred_date: '', item_description: '', quantity: '1', weight_kg: '',
}

// ── Request Collection Modal ──────────────────────────────────────────────────

function RequestCollectionModal({
  recyclerId,
  recyclerName,
  onClose,
}: {
  recyclerId: string
  recyclerName: string
  onClose: () => void
}) {
  const [form, setForm] = useState<CollectionRequestForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (field: keyof CollectionRequestForm, val: string) =>
    setForm(f => ({ ...f, [field]: val }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await api.post('/marketplace/requests', {
        recycler_id: recyclerId,
        pickup_address: form.pickup_address,
        preferred_date: form.preferred_date || null,
        item_description: form.item_description,
        quantity: parseInt(form.quantity) || 1,
        weight_kg: parseFloat(form.weight_kg) || null,
      })
      setSuccess(true)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-5 border-b border-sage/20 sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-bold text-forest text-lg">Request Collection</h2>
            <p className="text-xs text-sage">{recyclerName}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-ivory text-sage hover:text-forest transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="font-bold text-forest text-lg mb-2">Request Submitted!</h3>
            <p className="text-sage text-sm mb-6">
              Your collection request has been sent to <strong>{recyclerName}</strong>.
              You can track its status in the Collections tab.
            </p>
            <button onClick={onClose} className="eco-btn">Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-lg p-3 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-forest mb-1">Pickup Address *</label>
              <textarea required className="input-field resize-none" rows={3}
                placeholder="Enter your full pickup address…"
                value={form.pickup_address}
                onChange={e => set('pickup_address', e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-medium text-forest mb-1">Preferred Pickup Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sage" />
                <input type="date" min={today} className="input-field pl-9"
                  value={form.preferred_date}
                  onChange={e => set('preferred_date', e.target.value)} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-forest mb-1">Item Description *</label>
              <textarea required className="input-field resize-none" rows={3}
                placeholder="Describe the e-waste items (type, make/model, quantity…)"
                value={form.item_description}
                onChange={e => set('item_description', e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-forest mb-1">Quantity (items)</label>
                <div className="relative">
                  <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sage" />
                  <input type="number" min="1" className="input-field pl-9" placeholder="1"
                    value={form.quantity}
                    onChange={e => set('quantity', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-forest mb-1">Est. Weight (kg)</label>
                <div className="relative">
                  <Scale className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sage" />
                  <input type="number" min="0" step="0.1" className="input-field pl-9" placeholder="2.5"
                    value={form.weight_kg}
                    onChange={e => set('weight_kg', e.target.value)} />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose}
                className="flex-1 px-4 py-2 rounded-xl border border-sage/30 text-sage hover:bg-ivory transition-colors text-sm font-medium">
                Cancel
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 eco-btn flex items-center justify-center gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
                {submitting ? 'Submitting…' : 'Submit Request'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function RecyclerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [recycler, setRecycler] = useState<RecyclerProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [trustScore, setTrustScore] = useState<any>(null)
  const [userDistance, setUserDistance] = useState<number | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api.get(`/recyclers/${id}`)
      .then(({ data }) => {
        setRecycler(data)
        // Load trust score
        return api.get(`/recyclers/${id}/trust-score`)
      })
      .then(res => setTrustScore(res.data))
      .catch(err => {
        if (!recycler) setError(err.response?.data?.detail || 'Recycler not found.')
      })
      .finally(() => setLoading(false))
  }, [id])

  // Get user GPS for distance
  useEffect(() => {
    if (recycler?.latitude && recycler?.longitude && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          const R = 6371
          const dLat = (recycler.latitude! - pos.coords.latitude) * Math.PI / 180
          const dLon = (recycler.longitude! - pos.coords.longitude) * Math.PI / 180
          const a = Math.sin(dLat/2)**2 + Math.cos(pos.coords.latitude * Math.PI/180) * Math.cos(recycler.latitude! * Math.PI/180) * Math.sin(dLon/2)**2
          setUserDistance(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)))
        },
        () => {},
        { timeout: 5000, maximumAge: 300000 }
      )
    }
  }, [recycler])

  const mapCenter: [number, number] = recycler?.latitude && recycler?.longitude
    ? [recycler.latitude, recycler.longitude]
    : INDIA_CENTER

  const dirUrl = recycler?.latitude && recycler?.longitude
    ? `https://www.google.com/maps/dir/?api=1&destination=${recycler.latitude},${recycler.longitude}`
    : null

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-emerald-600 mx-auto mb-3" />
            <p className="text-sage text-sm">Loading recycler profile…</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (error || !recycler) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-forest font-bold text-lg mb-2">Recycler Not Found</h2>
          <p className="text-sage text-sm mb-6">{error ?? 'The requested recycler could not be found.'}</p>
          <button onClick={() => navigate('/marketplace')} className="eco-btn flex items-center gap-2">
            <ChevronLeft className="w-4 h-4" /> Back to Marketplace
          </button>
        </div>
      </DashboardLayout>
    )
  }

  const scoreVal = trustScore?.score ?? null
  const scoreClass = trustScore?.classification ?? null
  const avatarLetter = (recycler.business_name || 'R')[0].toUpperCase()

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 pb-10">

        {/* Back */}
        <button
          onClick={() => navigate('/marketplace')}
          className="flex items-center gap-1 text-sage hover:text-forest text-sm transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        {/* ── Hero Banner ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 p-6 sm:p-8 text-white"
        >
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <svg width="100%" height="100%" viewBox="0 0 500 220">
              <circle cx="420" cy="40" r="140" stroke="white" strokeWidth="1" fill="none" opacity="0.4" />
              <circle cx="420" cy="40" r="90" stroke="white" strokeWidth="1" fill="none" opacity="0.3" />
            </svg>
          </div>

          <div className="relative">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5 mb-5">
              {/* Avatar */}
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-black text-2xl flex-shrink-0 border border-white/30">
                {avatarLetter}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{recycler.business_name}</h1>
                  {recycler.is_verified && (
                    <span className="flex items-center gap-1 bg-emerald-500/30 text-emerald-100 text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-400/40">
                      <ShieldCheck className="w-3.5 h-3.5" /> EcoNex Verified
                    </span>
                  )}
                  {!recycler.is_verified && (
                    <span className="flex items-center gap-1 bg-blue-500/20 text-blue-100 text-xs font-medium px-2 py-0.5 rounded-full border border-blue-400/30">
                      <Zap className="w-3 h-3" /> EcoNex Registered
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-white/80 text-sm">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {[recycler.address, recycler.city, recycler.state].filter(Boolean).join(', ')}
                  </span>
                  {recycler.pincode && (
                    <span className="text-white/60">PIN: {recycler.pincode}</span>
                  )}
                  {userDistance != null && (
                    <span className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full text-xs">
                      <Navigation className="w-3 h-3" />
                      ~{userDistance.toFixed(1)} km from you (straight-line)
                    </span>
                  )}
                </div>

                {recycler.business_reg_no && (
                  <p className="text-white/50 text-xs mt-1">Reg. No: {recycler.business_reg_no}</p>
                )}
              </div>

              {/* Trust score badge */}
              {scoreVal != null && (
                <div className="flex-shrink-0 text-center bg-white/10 rounded-2xl p-3 border border-white/20 min-w-[80px]">
                  <div className={`text-3xl font-black ${scoreVal >= 75 ? 'text-emerald-300' : scoreVal >= 50 ? 'text-amber-300' : 'text-red-300'}`}>
                    {scoreVal}
                  </div>
                  <div className="text-white/60 text-[11px] mt-0.5">/ 100</div>
                  <div className="text-white/80 text-xs font-medium mt-1">{scoreClass}</div>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 bg-white text-emerald-800 font-semibold px-5 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors text-sm shadow-md"
              >
                <Truck className="w-4 h-4" /> Request Pickup
              </button>
              {dirUrl && (
                <a
                  href={dirUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-5 py-2.5 rounded-xl transition-colors text-sm border border-white/20"
                >
                  <Navigation className="w-4 h-4" /> Get Directions
                </a>
              )}
              <button
                onClick={() => navigate(`/recyclers/${id}/trust`)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-5 py-2.5 rounded-xl transition-colors text-sm border border-white/20"
              >
                <ShieldCheck className="w-4 h-4" /> Trust Score Details
              </button>
            </div>
          </div>
        </motion.div>

        {/* ── Two-column content ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Left: details (3 cols) */}
          <div className="lg:col-span-3 space-y-5">

            {/* Accepted categories */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="glass-card p-5"
            >
              <h2 className="font-bold text-forest mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                <Package className="w-4 h-4 text-emerald-600" /> Accepted E-Waste Categories
              </h2>
              {recycler.accepted_categories?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {recycler.accepted_categories.map(cat => (
                    <span key={cat} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
                      <span>{CAT_ICON[cat] ?? '♻️'}</span> {CAT_LABEL[cat] ?? cat}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sage text-sm italic">No category information available.</p>
              )}
            </motion.div>

            {/* Contact info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="glass-card p-5"
            >
              <h2 className="font-bold text-forest mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                <Phone className="w-4 h-4 text-emerald-600" /> Contact Information
              </h2>
              {isAuthenticated ? (
                <div className="space-y-3">
                  {recycler.contact_phone && (
                    <a href={`tel:${recycler.contact_phone}`} className="flex items-center gap-3 text-sm text-forest hover:text-emerald-600 transition-colors group">
                      <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center group-hover:bg-green-100">
                        <Phone className="w-4 h-4 text-green-600" />
                      </div>
                      {recycler.contact_phone}
                    </a>
                  )}
                  {recycler.contact_email && (
                    <a href={`mailto:${recycler.contact_email}`} className="flex items-center gap-3 text-sm text-forest hover:text-emerald-600 transition-colors group">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100">
                        <Mail className="w-4 h-4 text-blue-600" />
                      </div>
                      {recycler.contact_email}
                    </a>
                  )}
                  {recycler.website && (
                    <a href={recycler.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-forest hover:text-emerald-600 transition-colors group">
                      <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center group-hover:bg-purple-100">
                        <Globe className="w-4 h-4 text-purple-600" />
                      </div>
                      <span className="truncate">{recycler.website.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink className="w-3 h-3 ml-auto text-sage" />
                    </a>
                  )}
                  {!recycler.contact_phone && !recycler.contact_email && !recycler.website && (
                    <p className="text-sage text-sm italic">No contact information available.</p>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-700 text-sm">
                  <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span><strong>Log in</strong> to view full contact details and request pickup.</span>
                </div>
              )}
            </motion.div>

            {/* Service areas */}
            {recycler.service_areas && recycler.service_areas.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="glass-card p-5"
              >
                <h2 className="font-bold text-forest mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                  <MapPin className="w-4 h-4 text-emerald-600" /> Service Areas
                </h2>
                <div className="flex flex-wrap gap-2">
                  {recycler.service_areas.map((area, i) => (
                    <span key={i} className="flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-sm">
                      <MapPin className="w-3 h-3" /> {area}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Collection capacity */}
            {recycler.collection_capacity_kg && (
              <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
                className="glass-card p-5"
              >
                <h2 className="font-bold text-forest mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                  <Scale className="w-4 h-4 text-emerald-600" /> Collection Capacity
                </h2>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <Scale className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-forest">{recycler.collection_capacity_kg} kg</div>
                    <div className="text-xs text-sage">maximum collection capacity per request</div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Right: map (2 cols) */}
          <div className="lg:col-span-2 space-y-5">

            {/* Map */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="glass-card overflow-hidden"
            >
              <div className="p-4 border-b border-sage/10 flex items-center justify-between">
                <h2 className="font-bold text-forest flex items-center gap-2 text-sm uppercase tracking-wide">
                  <MapPin className="w-4 h-4 text-emerald-600" /> Location
                </h2>
                {dirUrl && (
                  <a
                    href={dirUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Get Directions
                  </a>
                )}
              </div>
              <div style={{ height: 260 }}>
                <MapContainer
                  center={mapCenter}
                  zoom={recycler.latitude ? 13 : 5}
                  style={{ height: '100%', width: '100%' }}
                  className="z-0"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {recycler.latitude && recycler.longitude && (
                    <Marker
                      position={[recycler.latitude, recycler.longitude]}
                      icon={recycler.is_verified ? verifiedMarker : new L.Icon.Default()}
                    >
                      <Popup>
                        <div className="text-sm">
                          <div className="font-semibold text-gray-800">{recycler.business_name}</div>
                          {recycler.city && <div className="text-gray-500 text-xs mt-0.5">{recycler.city}, {recycler.state}</div>}
                        </div>
                      </Popup>
                    </Marker>
                  )}
                </MapContainer>
              </div>
              {!recycler.latitude && (
                <div className="p-3 bg-amber-50 border-t border-amber-100 text-xs text-amber-600 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" /> Exact location not available on map.
                </div>
              )}
              {recycler.address && (
                <div className="p-3 border-t border-gray-100 text-xs text-gray-600 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-gray-400" />
                  {recycler.address}, {recycler.city}, {recycler.state}
                  {recycler.pincode ? ` - ${recycler.pincode}` : ''}
                </div>
              )}
            </motion.div>

            {/* Quick pickup CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="glass-card p-5 bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-forest text-sm">Schedule Pickup</h3>
                  <p className="text-xs text-sage">Responsible e-waste collection</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mb-3">
                Submit a collection request and this recycler will arrange responsible pickup of your e-waste.
              </p>
              <button
                onClick={() => setShowModal(true)}
                disabled={!isAuthenticated}
                className="w-full eco-btn text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Truck className="w-4 h-4" />
                {isAuthenticated ? 'Request Pickup' : 'Login to Request'}
              </button>
              {!isAuthenticated && (
                <button
                  onClick={() => navigate('/login')}
                  className="w-full mt-2 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                >
                  Login or Register →
                </button>
              )}
            </motion.div>

          </div>
        </div>

        {/* Collection request modal */}
        <AnimatePresence>
          {showModal && (
            <RequestCollectionModal
              recyclerId={recycler.id}
              recyclerName={recycler.business_name}
              onClose={() => setShowModal(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  )
}
