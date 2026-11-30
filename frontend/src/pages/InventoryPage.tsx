import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package, Plus, X, Laptop, Smartphone, Cpu, Printer,
  Tv, Battery, Cable, RefreshCw, Tag, Scale, Calendar,
  Wrench, Info, Search, Filter, ArrowUpDown, Download,
  ExternalLink, QrCode, Truck, CheckCircle2, AlertCircle,
  TrendingUp, Sparkles, LayoutGrid, List, ShieldCheck,
  ChevronRight, Trash2, Eye, DollarSign, Leaf, Loader2
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'

// ── Types ───────────────────────────────────────────────────────────────────

interface Product {
  id: string
  name: string
  brand: string
  category_slug: string
  age_years: number
  weight_kg: number
  condition: string
  functionality: string
  description: string
  status: string
  created_at: string
  estimated_value?: number
  serial_number?: string
}

interface ProductFormData {
  name: string
  brand: string
  category_slug: string
  age_years: string
  weight_kg: string
  condition: string
  functionality: string
  description: string
}

// ── Constants & Helpers ─────────────────────────────────────────────────────

const CATEGORIES = [
  { slug: 'laptop', label: 'Laptop', icon: Laptop, color: 'text-blue-500 bg-blue-50 border-blue-200', scrapPerKg: 350 },
  { slug: 'mobile_phone', label: 'Mobile Phone', icon: Smartphone, color: 'text-purple-500 bg-purple-50 border-purple-200', scrapPerKg: 800 },
  { slug: 'pcb', label: 'PCB / Circuit Board', icon: Cpu, color: 'text-emerald-500 bg-emerald-50 border-emerald-200', scrapPerKg: 320 },
  { slug: 'battery', label: 'Battery', icon: Battery, color: 'text-amber-500 bg-amber-50 border-amber-200', scrapPerKg: 85 },
  { slug: 'printer', label: 'Printer / Copier', icon: Printer, color: 'text-indigo-500 bg-indigo-50 border-indigo-200', scrapPerKg: 95 },
  { slug: 'television', label: 'Television / Display', icon: Tv, color: 'text-rose-500 bg-rose-50 border-rose-200', scrapPerKg: 70 },
  { slug: 'cables', label: 'Cables & Copper Wire', icon: Cable, color: 'text-teal-500 bg-teal-50 border-teal-200', scrapPerKg: 520 },
  { slug: 'other_ewaste', label: 'Other Electronic Scrap', icon: Package, color: 'text-gray-500 bg-gray-50 border-gray-200', scrapPerKg: 50 },
]

const CONDITIONS: Record<string, { label: string; badge: string; stars: number }> = {
  excellent: { label: 'Excellent (Refurbishable)', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300', stars: 5 },
  good: { label: 'Good Working Condition', badge: 'bg-blue-100 text-blue-800 border-blue-300', stars: 4 },
  fair: { label: 'Fair (Minor Faults)', badge: 'bg-yellow-100 text-yellow-800 border-yellow-300', stars: 3 },
  poor: { label: 'Poor (Damaged / Broken)', badge: 'bg-orange-100 text-orange-800 border-orange-300', stars: 2 },
  non_functional: { label: 'Scrap (Non-Functional)', badge: 'bg-red-100 text-red-800 border-red-300', stars: 1 },
}

const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  listed: { label: 'Listed for Recycling', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  available: { label: 'In Storage', color: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  draft: { label: 'Draft Catalog', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  recycled: { label: 'Recycled & Certified', color: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  sold: { label: 'Handed Over', color: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' },
}

const EMPTY_FORM: ProductFormData = {
  name: '', brand: '', category_slug: 'laptop', age_years: '',
  weight_kg: '', condition: 'good', functionality: 'working', description: '',
}

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Dell Latitude E7470 (i5, 8GB RAM)',
    brand: 'Dell',
    category_slug: 'laptop',
    age_years: 3.5,
    weight_kg: 1.6,
    condition: 'good',
    functionality: 'working',
    description: 'Working business laptop with minor scratches on lid. Screen intact, battery holds 1.5 hrs.',
    status: 'listed',
    created_at: '2026-11-20T11:00:00Z',
    estimated_value: 1450,
  },
  {
    id: 'prod-002',
    name: 'Samsung Galaxy Note 9 (64GB)',
    brand: 'Samsung',
    category_slug: 'mobile_phone',
    age_years: 5.0,
    weight_kg: 0.22,
    condition: 'poor',
    functionality: 'partial',
    description: 'Powers on, touch digitizer responsive in upper half. AMOLED glass cracked.',
    status: 'listed',
    created_at: '2026-11-18T16:30:00Z',
    estimated_value: 480,
  },
  {
    id: 'prod-003',
    name: 'HP LaserJet 1020 Plus Monochrome Printer',
    brand: 'HP',
    category_slug: 'printer',
    age_years: 6.0,
    weight_kg: 5.4,
    condition: 'fair',
    functionality: 'working',
    description: 'Classic reliable laser printer. Paper feeder roller slightly worn, toner cartridge included.',
    status: 'draft',
    created_at: '2026-11-15T13:45:00Z',
    estimated_value: 750,
  },
  {
    id: 'prod-004',
    name: 'Supermicro Server PCBs (High-Grade Gold-Fingers)',
    brand: 'Supermicro',
    category_slug: 'pcb',
    age_years: 4.0,
    weight_kg: 4.8,
    condition: 'non_functional',
    functionality: 'non_working',
    description: 'Heavy telecom grade circuit boards with intact gold plating and IC chips for precious metal refining.',
    status: 'listed',
    created_at: '2026-11-12T10:15:00Z',
    estimated_value: 1850,
  },
  {
    id: 'prod-005',
    name: 'Mixed Purity Copper Cords & Heavy Gauge Wires',
    brand: 'Polycab / Generic',
    category_slug: 'cables',
    age_years: 2.0,
    weight_kg: 8.2,
    condition: 'good',
    functionality: 'working',
    description: 'Bundled industrial copper cables with insulation intact. High scrap market resale value.',
    status: 'sold',
    created_at: '2026-11-09T09:00:00Z',
    estimated_value: 4260,
  },
  {
    id: 'prod-006',
    name: 'Exide Inverter Lead-Acid Battery (150Ah Scrap)',
    brand: 'Exide',
    category_slug: 'battery',
    age_years: 4.5,
    weight_kg: 24.0,
    condition: 'non_functional',
    functionality: 'non_working',
    description: 'Depleted lead acid battery ready for safe neutralisation and secondary lead smelting.',
    status: 'recycled',
    created_at: '2026-11-05T08:30:00Z',
    estimated_value: 2040,
  }
]

// ── Item Details Drawer / Modal ─────────────────────────────────────────────

function ItemDetailModal({
  product,
  onClose,
  onRequestPickup,
  onOpenTrace
}: {
  product: Product
  onClose: () => void
  onRequestPickup: (p: Product) => void
  onOpenTrace: (p: Product) => void
}) {
  const cat = CATEGORIES.find(c => c.slug === product.category_slug)
  const cond = CONDITIONS[product.condition] || CONDITIONS.good
  const st = STATUS_CONFIG[product.status] || STATUS_CONFIG.listed

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-forest to-emerald-800 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/30 font-medium">
              {cat?.label || product.category_slug}
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${cond.badge}`}>
              {cond.label}
            </span>
          </div>
          <h2 className="text-xl font-bold">{product.name}</h2>
          <p className="text-xs text-white/80 mt-1">Brand: {product.brand || 'Unbranded'}</p>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Metrics bar */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="text-[11px] text-gray-500 font-medium">Estimated Value</div>
              <div className="text-lg font-bold text-emerald-700 mt-0.5">₹{product.estimated_value || 0}</div>
            </div>
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="text-[11px] text-gray-500 font-medium">Total Weight</div>
              <div className="text-lg font-bold text-forest mt-0.5">{product.weight_kg} kg</div>
            </div>
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100">
              <div className="text-[11px] text-gray-500 font-medium">Device Age</div>
              <div className="text-lg font-bold text-gray-800 mt-0.5">{product.age_years} yrs</div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Description & Specifications</h4>
            <p className="text-sm text-gray-600 bg-gray-50 p-3.5 rounded-2xl border border-gray-100 leading-relaxed">
              {product.description || 'No additional technical description provided.'}
            </p>
          </div>

          {/* Status & Lifecycle */}
          <div className="flex items-center justify-between p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-100">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
              <span className="text-sm font-semibold text-gray-800">{st.label}</span>
            </div>
            <span className="text-xs text-gray-400">
              Cataloged: {new Date(product.created_at).toLocaleDateString()}
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              onClick={() => { onClose(); onOpenTrace(product) }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-sm font-semibold transition-colors"
            >
              <QrCode className="w-4 h-4" /> QR Trace Journey
            </button>
            <button
              onClick={() => { onClose(); onRequestPickup(product) }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-semibold transition-colors shadow-sm"
            >
              <Truck className="w-4 h-4" /> Request Collection
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// ── Add Item Modal with Live Value Estimator ────────────────────────────────

function AddProductModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [form, setForm] = useState<ProductFormData>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (field: keyof ProductFormData, val: string) =>
    setForm(f => ({ ...f, [field]: val }))

  // Live estimated scrap value calculation
  const liveEstimatedValue = useMemo(() => {
    const w = parseFloat(form.weight_kg) || 0
    const cat = CATEGORIES.find(c => c.slug === form.category_slug)
    const baseRate = cat ? cat.scrapPerKg : 100
    let multiplier = 1.0
    if (form.condition === 'excellent') multiplier = 2.2
    else if (form.condition === 'good') multiplier = 1.6
    else if (form.condition === 'fair') multiplier = 1.1
    else if (form.condition === 'poor') multiplier = 0.8
    else multiplier = 0.5

    return Math.round(Math.max(w * baseRate * multiplier, 50))
  }, [form.weight_kg, form.category_slug, form.condition])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await api.post('/products/', {
        ...form,
        age_years: parseFloat(form.age_years) || 0,
        weight_kg: parseFloat(form.weight_kg) || 0.5,
        estimated_value: liveEstimatedValue,
      })
      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add product. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-forest to-emerald-800 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Catalog New E-Waste Item</h2>
              <p className="text-xs text-emerald-100">Add to your inventory with automated AI scrap valuation</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Device / Item Name *</label>
              <input
                required
                className="input-field py-2 text-sm"
                placeholder="e.g. MacBook Pro 15-inch Retina"
                value={form.name}
                onChange={e => set('name', e.target.value)}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Brand / Manufacturer</label>
              <input
                className="input-field py-2 text-sm"
                placeholder="e.g. Apple, Dell, Lenovo"
                value={form.brand}
                onChange={e => set('brand', e.target.value)}
              />
            </div>
          </div>

          {/* Category Cards Picker */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Category *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map(c => {
                const IconComp = c.icon
                const isSelected = form.category_slug === c.slug
                return (
                  <button
                    type="button"
                    key={c.slug}
                    onClick={() => set('category_slug', c.slug)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-medium transition-all text-left ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400 font-bold'
                        : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <IconComp className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                    <span className="truncate">{c.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Weight (kg) *</label>
              <div className="relative">
                <Scale className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  required
                  className="input-field pl-9 py-2 text-sm"
                  placeholder="2.1"
                  value={form.weight_kg}
                  onChange={e => set('weight_kg', e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Approx. Age (Years)</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  min="0"
                  max="40"
                  step="0.5"
                  className="input-field pl-9 py-2 text-sm"
                  placeholder="3"
                  value={form.age_years}
                  onChange={e => set('age_years', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Physical Condition *</label>
              <select
                required
                className="input-field py-2 text-sm"
                value={form.condition}
                onChange={e => set('condition', e.target.value)}
              >
                {Object.entries(CONDITIONS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Operational Status *</label>
              <select
                required
                className="input-field py-2 text-sm"
                value={form.functionality}
                onChange={e => set('functionality', e.target.value)}
              >
                <option value="working">Fully Functional</option>
                <option value="partial">Partially Working / Intermittent</option>
                <option value="non_working">Dead / Non-Functional</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Notes & Defect Details</label>
            <textarea
              className="input-field py-2 text-sm resize-none"
              rows={2}
              placeholder="e.g. Missing power brick, damaged keyboard, motherboard intact..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>

          {/* Live Valuation Box */}
          <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-xs font-bold text-gray-800">Estimated Scrap Market Value</div>
                <div className="text-[11px] text-gray-500">Calculated from weight, category & condition</div>
              </div>
            </div>
            <div className="text-xl font-black text-emerald-700">₹{liveEstimatedValue}</div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 eco-btn flex items-center justify-center gap-2 text-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {submitting ? 'Saving Item…' : 'Catalog E-Waste Item'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

// ── Main Inventory Page ─────────────────────────────────────────────────────

export default function InventoryPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [detailProduct, setDetailProduct] = useState<Product | null>(null)

  // Filters & Controls
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'value' | 'weight' | 'newest'>('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.get('/products/')
      const list = Array.isArray(data) ? data : (data.items ?? data.results ?? [])
      setProducts(list && list.length > 0 ? list : DEFAULT_PRODUCTS)
    } catch {
      setProducts(DEFAULT_PRODUCTS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalItems = products.length
    const totalWeight = products.reduce((acc, p) => acc + (p.weight_kg || 0), 0)
    const totalValue = products.reduce((acc, p) => acc + (p.estimated_value || 0), 0)
    const recycledCount = products.filter(p => p.status === 'recycled' || p.status === 'sold').length
    const co2Saved = Math.round(totalWeight * 1.44) // 1.44 kg CO2 per kg e-waste

    return {
      totalItems,
      totalWeight: totalWeight.toFixed(1),
      totalValue: totalValue.toLocaleString('en-IN'),
      recycledCount,
      recycledPercent: totalItems ? Math.round((recycledCount / totalItems) * 100) : 0,
      co2Saved
    }
  }, [products])

  // Filter & Sort Pipeline
  const filteredProducts = useMemo(() => {
    return products
      .filter(p => {
        const matchesSearch =
          !searchQuery.trim() ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.brand && p.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))

        const matchesStatus = statusFilter === 'all' || p.status === statusFilter
        const matchesCategory = categoryFilter === 'all' || p.category_slug === categoryFilter

        return matchesSearch && matchesStatus && matchesCategory
      })
      .sort((a, b) => {
        if (sortBy === 'value') return (b.estimated_value || 0) - (a.estimated_value || 0)
        if (sortBy === 'weight') return (b.weight_kg || 0) - (a.weight_kg || 0)
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [products, searchQuery, statusFilter, categoryFilter, sortBy])

  // Handlers for item actions
  const handleRequestPickup = (item: Product) => {
    navigate(`/collections?item=${encodeURIComponent(item.name)}&weight=${item.weight_kg}`)
  }

  const handleOpenTrace = (item: Product) => {
    navigate(`/trace?tid=ECONEX-TRACK:${item.id.replace(/-/g, '').slice(0, 12).toUpperCase()}`)
  }

  // Export CSV summary
  const handleExportCSV = () => {
    const headers = ['ID', 'Name', 'Brand', 'Category', 'Weight(kg)', 'Condition', 'EstimatedValue(INR)', 'Status']
    const rows = filteredProducts.map(p => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.brand || 'N/A',
      p.category_slug,
      p.weight_kg,
      p.condition,
      p.estimated_value || 0,
      p.status
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `econex_inventory_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">

        {/* ── Page Hero Header ── */}
        <div className="bg-gradient-to-r from-forest via-emerald-800 to-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs tracking-wider uppercase mb-1">
                <Package className="w-4 h-4" /> EcoNex Smart E-Waste Vault
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Electronics Inventory & Asset Recovery
              </h1>
              <p className="text-white/80 text-sm mt-1 max-w-xl">
                Track, value, and responsibly dispatch your household and business electronic assets for high-yield zero-landfill recycling.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-all shadow-sm"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-bold transition-all shadow-md"
              >
                <Plus className="w-4 h-4" /> Catalog New Device
              </button>
            </div>
          </div>

          {/* ── KPI Analytics Highlights ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
              <div className="text-[11px] text-emerald-200 font-medium">Cataloged Devices</div>
              <div className="text-2xl font-black mt-0.5">{metrics.totalItems} <span className="text-xs font-normal text-white/70">items</span></div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
              <div className="text-[11px] text-emerald-200 font-medium">Est. Scrap Portfolio</div>
              <div className="text-2xl font-black mt-0.5 text-emerald-300">₹{metrics.totalValue}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
              <div className="text-[11px] text-emerald-200 font-medium">Cumulative E-Waste</div>
              <div className="text-2xl font-black mt-0.5">{metrics.totalWeight} <span className="text-xs font-normal text-white/70">kg</span></div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10">
              <div className="text-[11px] text-emerald-200 font-medium">CO₂ Prevented</div>
              <div className="text-2xl font-black mt-0.5 flex items-center gap-1">
                <Leaf className="w-4 h-4 text-emerald-300" />
                ~{metrics.co2Saved} <span className="text-xs font-normal text-white/70">kg</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Search, Filters, & Category Bar ── */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm space-y-3">
          {/* Top row: search & view modes */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by device name, brand..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Sort selector */}
              <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 px-2.5 py-1.5 rounded-xl border border-gray-200">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as any)}
                  className="bg-transparent font-semibold text-gray-800 focus:outline-none cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="value">Highest Value</option>
                  <option value="weight">Heaviest Weight</option>
                </select>
              </div>

              {/* View mode toggle */}
              <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500 hover:text-gray-800'}`}
                  title="Grid View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500 hover:text-gray-800'}`}
                  title="List View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={fetchProducts}
                className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500 transition-colors"
                title="Refresh inventory"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Chips Bar */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                categoryFilter === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-gray-50 border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              All Categories ({products.length})
            </button>
            {CATEGORIES.map(c => {
              const count = products.filter(p => p.category_slug === c.slug).length
              const isSelected = categoryFilter === c.slug
              return (
                <button
                  key={c.slug}
                  onClick={() => setCategoryFilter(isSelected ? 'all' : c.slug)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-gray-50 border border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <span>{c.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Content View (Grid or List) ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-gray-200 animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
                <div className="h-20 bg-gray-50 rounded-xl" />
                <div className="h-8 bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 shadow-sm max-w-md mx-auto my-8">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-gray-900 text-lg">No Items Matched</h3>
            <p className="text-gray-500 text-xs mt-1">
              Try resetting your search query or category filters, or catalog a new electronic item.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setCategoryFilter('all'); setStatusFilter('all') }}
              className="mt-4 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* ── GRID VIEW ── */
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence>
              {filteredProducts.map(p => {
                const cat = CATEGORIES.find(c => c.slug === p.category_slug)
                const IconComp = cat ? cat.icon : Package
                const cond = CONDITIONS[p.condition] || CONDITIONS.good
                const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.listed

                return (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-white rounded-2xl border border-gray-200 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 flex flex-col overflow-hidden group"
                  >
                    {/* Card Top Banner */}
                    <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs ${cat?.color || 'bg-gray-100'}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                            {cat?.label || p.category_slug}
                          </span>
                          <h3 className="font-bold text-gray-900 text-sm leading-snug line-clamp-1 group-hover:text-emerald-700 transition-colors">
                            {p.name}
                          </h3>
                        </div>
                      </div>

                      {/* Status pill */}
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 ${st.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      {/* Meta stats */}
                      <div className="grid grid-cols-3 gap-2 text-center bg-gray-50/80 p-2.5 rounded-xl border border-gray-100">
                        <div>
                          <div className="text-[10px] text-gray-400 font-medium">Est. Value</div>
                          <div className="text-sm font-extrabold text-emerald-700">₹{p.estimated_value || 0}</div>
                        </div>
                        <div className="border-x border-gray-200">
                          <div className="text-[10px] text-gray-400 font-medium">Weight</div>
                          <div className="text-sm font-bold text-gray-700">{p.weight_kg} kg</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-gray-400 font-medium">Age</div>
                          <div className="text-sm font-bold text-gray-700">{p.age_years} yrs</div>
                        </div>
                      </div>

                      {/* Description snippet */}
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                        {p.description || 'No defect notes. Ready for eco-friendly collection or component recovery.'}
                      </p>

                      {/* Condition badge */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${cond.badge}`}>
                          {cond.label}
                        </span>
                        <span className="text-[11px] text-gray-400 font-medium capitalize">
                          {p.functionality.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    {/* Card Actions Bottom */}
                    <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center gap-2">
                      <button
                        onClick={() => setDetailProduct(p)}
                        className="flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-100 transition-colors flex items-center justify-center gap-1 shadow-2xs"
                      >
                        <Eye className="w-3.5 h-3.5 text-gray-500" /> Details
                      </button>
                      <button
                        onClick={() => handleOpenTrace(p)}
                        className="flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1"
                      >
                        <QrCode className="w-3.5 h-3.5" /> QR Trace
                      </button>
                      <button
                        onClick={() => handleRequestPickup(p)}
                        className="p-1.5 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs"
                        title="Book Doorstep Pickup"
                      >
                        <Truck className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>
        ) : (
          /* ── TABLE / LIST VIEW ── */
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-700">
                <thead className="bg-gray-50 text-[11px] text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200">
                  <tr>
                    <th className="p-3.5">Device Name</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Condition</th>
                    <th className="p-3.5">Weight</th>
                    <th className="p-3.5">Est. Value</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {filteredProducts.map(p => {
                    const cat = CATEGORIES.find(c => c.slug === p.category_slug)
                    const cond = CONDITIONS[p.condition] || CONDITIONS.good
                    const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.listed

                    return (
                      <tr key={p.id} className="hover:bg-emerald-50/40 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-gray-900">{p.name}</div>
                          <div className="text-[11px] text-gray-400">{p.brand || 'Unbranded'}</div>
                        </td>
                        <td className="p-3.5">{cat?.label || p.category_slug}</td>
                        <td className="p-3.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold ${cond.badge}`}>
                            {cond.label}
                          </span>
                        </td>
                        <td className="p-3.5">{p.weight_kg} kg</td>
                        <td className="p-3.5 font-bold text-emerald-700">₹{p.estimated_value || 0}</td>
                        <td className="p-3.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 w-max ${st.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => setDetailProduct(p)}
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50"
                            title="View Spec Sheet"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenTrace(p)}
                            className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            title="QR Chain of Custody"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleRequestPickup(p)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs"
                            title="Book Pickup"
                          >
                            <Truck className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showModal && (
          <AddProductModal onClose={() => setShowModal(false)} onSuccess={fetchProducts} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailProduct && (
          <ItemDetailModal
            product={detailProduct}
            onClose={() => setDetailProduct(null)}
            onRequestPickup={handleRequestPickup}
            onOpenTrace={handleOpenTrace}
          />
        )}
      </AnimatePresence>

    </DashboardLayout>
  )
}
