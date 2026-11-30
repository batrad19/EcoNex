import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  QrCode, Search, Download, CheckCircle2, Clock, Truck,
  Building2, Wrench, ShieldCheck, ArrowRight, RefreshCw,
  PlusCircle, AlertCircle, Copy, ExternalLink, Calendar,
  Package, Tag, MapPin, ChevronRight, Camera
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

interface TrackingEvent {
  status: string
  timestamp: string
  notes?: string
}

interface TrackingData {
  tracking_id: string
  category?: string
  item_name?: string
  current_status: string
  created_at: string
  events: TrackingEvent[]
}

const LIFECYCLE_STAGES = [
  { key: 'Item Registered', label: 'Item Registered', icon: Tag, desc: 'E-waste item cataloged & unique QR issued' },
  { key: 'Awaiting Collection', label: 'Awaiting Collection', icon: Clock, desc: 'Pickup scheduled with assigned collector' },
  { key: 'Collection Accepted', label: 'Collection Accepted', icon: CheckCircle2, desc: 'Collector accepted pickup order' },
  { key: 'Picked Up', label: 'Picked Up', icon: Truck, desc: 'Item collected from household/business' },
  { key: 'Received at Recycling Facility', label: 'Received at Facility', icon: Building2, desc: 'Delivered to certified R2 recycler' },
  { key: 'Under Inspection', label: 'Under Inspection', icon: Wrench, desc: 'Toxicity, hazard & yield assessment' },
  { key: 'Processing', label: 'Processing & Recovery', icon: RefreshCw, desc: 'Dismantling, refurbishment & precious metal recovery' },
  { key: 'Processing Completed', label: 'Processing Completed', icon: ShieldCheck, desc: 'Zero-landfill compliance certified' },
]

const EWASTE_CATEGORIES = [
  'Laptop', 'Mobile Phone', 'Battery', 'Keyboard', 'Mouse',
  'PCB', 'Monitor', 'Printer', 'Television', 'Cables',
  'Charger/Adapter', 'Other E-Waste'
]

export default function EcoNexTracePage() {
  const { user } = useAuth()
  const [searchId, setSearchId] = useState('')
  const [loading, setLoading] = useState(false)
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // Quick generate state
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [genCategory, setGenCategory] = useState(EWASTE_CATEGORIES[0])
  const [genItemName, setGenItemName] = useState('')
  const [generating, setGenerating] = useState(false)

  // Status update state for authorized users
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [nextStatus, setNextStatus] = useState(LIFECYCLE_STAGES[0].key)
  const [statusNotes, setStatusNotes] = useState('')

  // Check URL query param on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tid = params.get('tid')
    if (tid) {
      setSearchId(tid)
      fetchTracking(tid)
    }
  }, [])

  const fetchTracking = async (id: string) => {
    const clean = id.replace('ECONEX-TRACK:', '').trim()
    if (!clean) return
    setLoading(true)
    setError(null)
    try {
      // Use /tracking/public/ so it routes via axios baseURL (/api) to /api/tracking/public/
      const res = await api.get(`/tracking/public/${clean}`)
      setTrackingData(res.data)
      setNextStatus(res.data.current_status)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Tracking record not found. Please verify the Tracking ID.')
      setTrackingData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchId.trim()) {
      fetchTracking(searchId.trim())
    }
  }

  const handleGenerateQR = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!genItemName.trim()) return
    setGenerating(true)
    try {
      const res = await api.post('/tracking/generate', {
        item_name: genItemName,
        category: genCategory,
      })
      setShowGenerateModal(false)
      setGenItemName('')
      setSearchId(res.data.tracking_id)
      fetchTracking(res.data.tracking_id)
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to generate QR code')
    } finally {
      setGenerating(false)
    }
  }

  const handleUpdateStatus = async () => {
    if (!trackingData) return
    setUpdatingStatus(true)
    try {
      await api.put(`/tracking/${trackingData.tracking_id}/status`, {
        status: nextStatus,
        notes: statusNotes || undefined,
      })
      setStatusNotes('')
      await fetchTracking(trackingData.tracking_id)
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to update lifecycle status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleCopyId = () => {
    if (trackingData?.tracking_id) {
      navigator.clipboard.writeText(trackingData.tracking_id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Determine stage indices
  const currentStageIndex = trackingData
    ? LIFECYCLE_STAGES.findIndex(s => s.key === trackingData.current_status)
    : -1

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-forest via-emerald-800 to-forest text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-300 font-semibold text-xs tracking-wider uppercase mb-1">
                <QrCode className="w-4 h-4" /> EcoNex Trace Lifecycle Engine
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                QR-Based E-Waste Chain of Custody
              </h1>
              <p className="text-white/80 text-sm mt-1 max-w-xl">
                Real-time, cryptographically auditable tracking from household doorstep to certified R2 recycling recovery.
              </p>
            </div>
            <button
              onClick={() => setShowGenerateModal(true)}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-forest font-bold px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95 text-sm self-start md:self-auto"
            >
              <PlusCircle className="w-4 h-4" /> Register & Generate QR
            </button>
          </div>

          {/* Search Box */}
          <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Enter or scan Tracking ID (e.g., 550e8400-e29b-41d4-a716-446655440000)"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/95 text-gray-900 placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 shadow-inner"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Track Item
            </button>
          </form>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        {/* Tracking Details View */}
        {trackingData && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Item Card + QR Code */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center text-center">
                <div className="w-48 h-48 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-2 flex items-center justify-center mb-4 relative group">
                  <img
                    src={`/api/tracking/${trackingData.tracking_id}/qr-image`}
                    alt="EcoNex QR Code"
                    className="w-full h-full object-contain rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none'
                    }}
                  />
                  <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <a
                      href={`/api/tracking/${trackingData.tracking_id}/qr-image`}
                      download={`econex_qr_${trackingData.tracking_id.slice(0, 8)}.png`}
                      className="p-2.5 bg-white text-gray-900 rounded-full hover:bg-emerald-50"
                    >
                      <Download className="w-5 h-5" />
                    </a>
                  </div>
                </div>

                <h3 className="font-bold text-lg text-gray-900">{trackingData.item_name || 'E-Waste Item'}</h3>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 mt-1">
                  <Package className="w-3.5 h-3.5" /> {trackingData.category || 'General E-Waste'}
                </span>

                <div className="w-full border-t border-gray-100 my-4 pt-4 space-y-2 text-left text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Tracking ID:</span>
                    <button
                      onClick={handleCopyId}
                      className="font-mono text-gray-800 hover:text-emerald-600 flex items-center gap-1 font-semibold"
                    >
                      {trackingData.tracking_id.slice(0, 8)}...{trackingData.tracking_id.slice(-6)}
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  {copied && <div className="text-right text-[11px] text-emerald-600 font-medium">Copied to clipboard!</div>}

                  <div className="flex justify-between">
                    <span className="text-gray-400">Registered:</span>
                    <span className="font-medium text-gray-700">
                      {new Date(trackingData.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Current Status:</span>
                    <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {trackingData.current_status}
                    </span>
                  </div>
                </div>

                <a
                  href={`/api/tracking/${trackingData.tracking_id}/qr-image`}
                  download={`econex_qr_${trackingData.tracking_id.slice(0, 8)}.png`}
                  className="w-full py-2.5 px-4 bg-forest hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors mt-2"
                >
                  <Download className="w-4 h-4" /> Download Printable QR
                </a>
              </div>

              {/* Status Updater for Authenticated Users */}
              {user && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                  <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-600" /> Update Lifecycle Stage
                  </h4>
                  <div className="space-y-2">
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                    >
                      {LIFECYCLE_STAGES.map((s) => (
                        <option key={s.key} value={s.key}>{s.label}</option>
                      ))}
                    </select>
                    <textarea
                      placeholder="Notes / inspection remarks (optional)..."
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      rows={2}
                      className="w-full text-xs p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      onClick={handleUpdateStatus}
                      disabled={updatingStatus}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Log New Lifecycle Event'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right 2 Columns: Lifecycle Timeline */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Chain of Custody Timeline</h2>
                  <p className="text-xs text-gray-500">Every transition is verifiable and logged with UTC timestamps.</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400">Total Stages: </span>
                  <span className="text-xs font-bold text-emerald-700">{currentStageIndex + 1} / {LIFECYCLE_STAGES.length}</span>
                </div>
              </div>

              {/* Visual Vertical Timeline */}
              <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
                {LIFECYCLE_STAGES.map((stage, idx) => {
                  const isCompleted = idx < currentStageIndex
                  const isCurrent = idx === currentStageIndex
                  const isUpcoming = idx > currentStageIndex
                  const StageIcon = stage.icon

                  // Find logged event matching this stage
                  const matchingEvent = trackingData.events?.find(e => e.status === stage.key)

                  return (
                    <div key={stage.key} className="relative flex items-start gap-4">
                      {/* Node Icon */}
                      <div
                        className={`absolute -left-6 sm:-left-8 top-0.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                          isCompleted
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : isCurrent
                            ? 'bg-white border-emerald-500 text-emerald-600 ring-4 ring-emerald-100 animate-pulse'
                            : 'bg-white border-gray-300 text-gray-400'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <StageIcon className="w-3.5 h-3.5" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 bg-gray-50/50 p-4 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${isCurrent ? 'text-emerald-700' : isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                              {stage.label}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          {matchingEvent && (
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(matchingEvent.timestamp).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{stage.desc}</p>
                        {matchingEvent?.notes && (
                          <div className="mt-2 text-xs text-gray-700 bg-white p-2.5 rounded-lg border border-gray-100 font-sans">
                            <span className="font-semibold text-gray-500">Remarks: </span>
                            {matchingEvent.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* Generate Modal */}
        <AnimatePresence>
          {showGenerateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-emerald-600" /> Register Item & Generate QR
                  </h3>
                  <button onClick={() => setShowGenerateModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>
                <form onSubmit={handleGenerateQR} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Item Title / Device Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Lenovo ThinkPad T480 / Dell Motherboard"
                      value={genItemName}
                      onChange={(e) => setGenItemName(e.target.value)}
                      required
                      className="w-full text-xs p-2.5 border rounded-lg focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">WEEE Category</label>
                    <select
                      value={genCategory}
                      onChange={(e) => setGenCategory(e.target.value)}
                      className="w-full text-xs p-2.5 border rounded-lg focus:ring-1 focus:ring-emerald-500"
                    >
                      {EWASTE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGenerateModal(false)}
                      className="flex-1 py-2 text-xs border rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={generating}
                      className="flex-1 py-2 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5"
                    >
                      {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Create QR Code'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  )
}
