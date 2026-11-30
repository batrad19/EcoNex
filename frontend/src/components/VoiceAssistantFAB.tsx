import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mic, Sparkles } from 'lucide-react'

export default function VoiceAssistantFAB() {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end group">
      {/* Pill badge tooltip */}
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="mb-2 bg-forest/90 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-lg border border-emerald-500/30 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity"
      >
        <Sparkles className="w-3 h-3 text-emerald-400" />
        <span>EcoNex Voice</span>
      </motion.div>

      {/* Pulsing button */}
      <Link
        to="/voice"
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-forest via-emerald-700 to-emerald-500 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform active:scale-95 group-hover:scale-105"
        title="EcoNex Multilingual Voice AI Assistant"
      >
        {/* Pulsing radar waves */}
        <span className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping pointer-events-none" />
        <span className="absolute -inset-1 rounded-full bg-emerald-500/20 blur-sm pointer-events-none" />

        <Mic className="w-6 h-6 relative z-10 text-white" />
      </Link>
    </div>
  )
}
