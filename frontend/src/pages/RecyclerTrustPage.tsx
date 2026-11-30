import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Star, Shield, Loader2, AlertCircle,
  CheckCircle, TrendingUp, Truck, User, MessageSquare,
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

// ─── Types ───────────────────────────────────────────────────────────────────

interface TrustBreakdown {
  verification: number
  reviews: number
  transactions: number
  pickup_performance: number
  profile_completeness: number
}

interface TrustScore {
  score: number
  classification: string
  breakdown: TrustBreakdown
  review_count: number
  tx_count: number
  avg_rating: number
  recycler_name?: string
}

interface Review {
  id: number
  rating: number
  review_text: string
  created_at: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 75) return 'text-green-600'
  if (score >= 50) return 'text-yellow-500'
  if (score >= 40) return 'text-orange-500'
  return 'text-red-500'
}

function scoreBg(score: number): string {
  if (score >= 75) return 'bg-green-50 border-green-200'
  if (score >= 50) return 'bg-yellow-50 border-yellow-200'
  if (score >= 40) return 'bg-orange-50 border-orange-200'
  return 'bg-red-50 border-red-200'
}

function scoreRing(score: number): string {
  if (score >= 75) return '#16a34a'
  if (score >= 50) return '#eab308'
  if (score >= 40) return '#f97316'
  return '#dc2626'
}

function classificationColor(cls: string): string {
  const map: Record<string, string> = {
    'Excellent': 'bg-green-100 text-green-800 border-green-200',
    'Highly Reliable': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Good': 'bg-blue-100 text-blue-800 border-blue-200',
    'Developing': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Needs Improvement': 'bg-orange-100 text-orange-800 border-orange-200',
    'Insufficient History': 'bg-gray-100 text-gray-600 border-gray-200',
  }
  return map[cls] ?? 'bg-gray-100 text-gray-600 border-gray-200'
}

function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5'
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`${cls} ${i <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}`}
        />
      ))}
    </div>
  )
}

function ProgressBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (score / max) * 100) : 0
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm text-gray-700 font-medium">{label}</span>
        <span className="text-sm font-semibold text-emerald-700">{score}<span className="text-gray-400 font-normal">/{max}</span></span>
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-emerald-500 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

// ─── Star Selector ───────────────────────────────────────────────────────────

function StarSelector({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          className="focus:outline-none"
        >
          <Star
            className={`w-7 h-7 transition-colors ${
              i <= (hover || value) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RecyclerTrustPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [trustData, setTrustData] = useState<TrustScore | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [loadingTrust, setLoadingTrust] = useState(true)
  const [loadingReviews, setLoadingReviews] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Review form state
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewText, setReviewText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)

  const fetchTrust = useCallback(() => {
    if (!id) return
    setLoadingTrust(true)
    api.get(`/recyclers/${id}/trust-score`)
      .then(({ data }) => setTrustData(data))
      .catch(() => setError('Failed to load trust score data.'))
      .finally(() => setLoadingTrust(false))
  }, [id])

  const fetchReviews = useCallback(() => {
    if (!id) return
    setLoadingReviews(true)
    api.get(`/recyclers/${id}/reviews`)
      .then(({ data }) => {
        const list: Review[] = Array.isArray(data) ? data : (data.items ?? data.results ?? [])
        setReviews(list)
        // Check if current user already posted a review
        if (user && list.some((r: any) => r.user_id === user.id || r.reviewer_id === user.id)) {
          setAlreadyReviewed(true)
        }
      })
      .catch(() => {/* silently ignore reviews fetch error */})
      .finally(() => setLoadingReviews(false))
  }, [id, user])

  useEffect(() => {
    fetchTrust()
    fetchReviews()
  }, [fetchTrust, fetchReviews])

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || reviewRating === 0) {
      setSubmitError('Please select a star rating.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await api.post(`/recyclers/${id}/reviews`, { rating: reviewRating, review_text: reviewText })
      setSubmitSuccess(true)
      setAlreadyReviewed(true)
      setReviewRating(0)
      setReviewText('')
      fetchReviews()
      fetchTrust()
    } catch (err: any) {
      setSubmitError(err?.response?.data?.detail ?? 'Failed to submit review. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const isLoading = loadingTrust && loadingReviews

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 pb-10">
        {/* Back button */}
        <button
          onClick={() => navigate('/marketplace')}
          className="flex items-center gap-2 text-sm text-sage hover:text-forest transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Main content */}
        {!isLoading && trustData && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

            {/* ─── Header ───────────────────────────────────────────────── */}
            <div className="glass-card p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-forest flex items-center gap-2 mb-1">
                    <Shield className="w-5 h-5 text-emerald-600" />
                    {trustData.recycler_name ?? `Recycler #${id}`}
                  </h1>
                  <span
                    className={`inline-block text-xs font-semibold px-3 py-1 rounded-full border ${classificationColor(trustData.classification)}`}
                  >
                    {trustData.classification}
                  </span>
                </div>

                {/* Score circle */}
                <div className="flex-shrink-0">
                  <div className="relative w-24 h-24">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle cx="48" cy="48" r="40" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                      <circle
                        cx="48" cy="48" r="40"
                        fill="none"
                        stroke={scoreRing(trustData.score)}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${2 * Math.PI * 40 * (1 - trustData.score / 100)}`}
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-2xl font-bold ${scoreColor(trustData.score)}`}>
                        {trustData.score}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">/ 100</span>
                    </div>
                  </div>
                  <p className="text-center text-xs text-gray-500 mt-1 font-medium">Trust Score</p>
                </div>
              </div>
            </div>

            {/* ─── Score Breakdown ──────────────────────────────────────── */}
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-forest flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" /> Score Breakdown
              </h2>
              <ProgressBar label="Certified & Licensed" score={trustData.breakdown.verification ?? 0} max={30} />
              <ProgressBar label="Customer Ratings" score={trustData.breakdown.reviews ?? 0} max={25} />
              <ProgressBar label="Completed Transactions" score={trustData.breakdown.transactions ?? 0} max={25} />
              <ProgressBar label="Pickup Reliability" score={trustData.breakdown.pickup_performance ?? 0} max={15} />
              <ProgressBar label="Profile Quality" score={trustData.breakdown.profile_completeness ?? 0} max={5} />
            </div>

            {/* ─── Stats Row ────────────────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: <MessageSquare className="w-4 h-4 text-emerald-600" />, label: 'Reviews', value: trustData.review_count },
                { icon: <Truck className="w-4 h-4 text-emerald-600" />, label: 'Transactions', value: trustData.tx_count },
                {
                  icon: <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />,
                  label: 'Avg Rating',
                  value: trustData.avg_rating > 0 ? trustData.avg_rating.toFixed(1) : '—',
                },
              ].map(({ icon, label, value }) => (
                <div key={label} className="glass-card p-4 text-center">
                  <div className="flex justify-center mb-1">{icon}</div>
                  <p className="text-xl font-bold text-forest">{value}</p>
                  <p className="text-xs text-sage">{label}</p>
                </div>
              ))}
            </div>

            {/* ─── Reviews Section ──────────────────────────────────────── */}
            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-forest flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> Customer Reviews
              </h2>

              {loadingReviews ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                </div>
              ) : reviews.length === 0 ? (
                <p className="text-sage text-sm text-center py-6">No reviews yet. Be the first to leave one!</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map(review => (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-sage/20 rounded-xl p-4 bg-ivory"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <StarDisplay rating={review.rating} />
                        <span className="text-xs text-gray-400">
                          {new Date(review.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </span>
                      </div>
                      {review.review_text && (
                        <p className="text-sm text-gray-700 leading-relaxed">{review.review_text}</p>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* ─── Submit Review Form ───────────────────────────────────── */}
            {user && (
              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-forest flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 text-emerald-600" /> Leave a Review
                </h2>

                {alreadyReviewed || submitSuccess ? (
                  <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    {submitSuccess ? 'Your review has been submitted. Thank you!' : 'You have already reviewed this recycler.'}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-forest mb-2">Your Rating *</label>
                      <StarSelector value={reviewRating} onChange={setReviewRating} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-forest mb-1">Your Review</label>
                      <textarea
                        className="input-field w-full resize-none"
                        rows={3}
                        placeholder="Share your experience with this recycler…"
                        value={reviewText}
                        onChange={e => setReviewText(e.target.value)}
                        maxLength={500}
                      />
                      <p className="text-xs text-sage mt-1 text-right">{reviewText.length}/500</p>
                    </div>

                    <AnimatePresence>
                      {submitError && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-sm"
                        >
                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          {submitError}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="submit"
                      disabled={submitting || reviewRating === 0}
                      className="eco-btn w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
                      {submitting ? 'Submitting…' : 'Submit Review'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* ─── Back Button ──────────────────────────────────────────── */}
            <button
              onClick={() => navigate('/marketplace')}
              className="flex items-center gap-2 text-sm text-sage hover:text-forest transition-colors mt-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Marketplace
            </button>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  )
}
