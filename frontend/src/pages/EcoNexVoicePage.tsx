import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate, NavigateFunction } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, MicOff, Square, Trash2, Send, Volume2, VolumeX,
  Loader2, Globe, Sparkles, Compass, ShieldCheck, ArrowRight,
  HelpCircle, MessageSquare
} from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'

// ── Types ──────────────────────────────────────────────────────────────────
type Lang = 'en-US' | 'hi-IN' | 'pa-IN'
type MicState = 'idle' | 'listening' | 'processing' | 'speaking'

interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  timestamp: Date
  category?: string
  intentCategory?: string
  actionUrl?: string
  actionLabel?: string
}

// ── Multi-lingual Knowledge Engine ─────────────────────────────────────────

interface KnowledgeResponse {
  en: string
  hi: string
  pa: string
  navigateUrl?: string
  actionLabelEn?: string
  actionLabelHi?: string
  actionLabelPa?: string
  category: string
}

const KNOWLEDGE_BASE: {
  patterns: RegExp[]
  response: KnowledgeResponse
}[] = [
  // 1. Greetings & Identity
  {
    patterns: [
      /hello|hi|hey|greetings|who are you|what can you do|about you|help/i,
      /नमस्ते|प्रणाम|तुम कौन हो|क्या कर सकते हो|मदद|हाय|हेलो/,
      /ਸਤ ਸ੍ਰੀ ਅਕਾਲ|ਤੁਸੀਂ ਕੌਣ ਹੋ|ਕੀ ਕਰ ਸਕਦੇ ਹੋ|ਮਦਦ/
    ],
    response: {
      category: 'General',
      en: "Hello! I am EcoNex Voice, your smart e-waste assistant. I can help you check scrap prices, book doorstep pickups, find certified recyclers near you, trace e-waste journeys with QR codes, and safely wipe device data. What would you like to know today?",
      hi: "नमस्ते! मैं EcoNex वॉइस हूँ, आपका स्मार्ट ई-वेस्ट असिस्टेंट। मैं आपको पुराने गैजेट्स की स्क्रैप कीमत बताने, घर से पिकअप बुक करने, नजदीकी रीसाइक्लर खोजने और QR कोड से ई-कचरे को ट्रैक करने में मदद कर सकता हूँ। आप क्या जानना चाहते हैं?",
      pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ EcoNex ਵਾਇਸ ਹਾਂ, ਤੁਹਾਡਾ ਸਮਾਰਟ ਈ-ਕੂੜਾ ਸਹਾਇਕ। ਮੈਂ ਤੁਹਾਨੂੰ ਕਬਾੜ ਦੇ ਭਾਅ ਦੱਸਣ, ਘਰੋਂ ਪਿਕਅੱਪ ਬੁੱਕ ਕਰਨ, ਨਜ਼ਦੀਕੀ ਰੀਸਾਈਕਲਰ ਲੱਭਣ ਅਤੇ QR ਕੋਡ ਨਾਲ ਟ੍ਰੈਕ ਕਰਨ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। ਤੁਸੀਂ ਕੀ ਜਾਣਨਾ ਚਾਹੁੰਦੇ ਹੋ?",
    }
  },

  // 2. Scrap Prices & Rates (Detailed)
  {
    patterns: [
      /price|rate|worth|scrap value|how much|money|payment|per kg|copper price|laptop price|mobile price/i,
      /कीमत|मूल्य|दाम|स्क्रैप भाव|रेट|कितने पैसे|तांबा|कॉपर|लैपटॉप की कीमत|मोबाइल का रेट/,
      /ਕੀਮਤ|ਭਾਅ|ਮੁੱਲ|ਸਕ੍ਰੈਪ ਰੇਟ|ਕਿੰਨੇ ਪੈਸੇ|ਤਾਂਬਾ|ਲੈਪਟਾਪ ਦੀ ਕੀਮਤ/
    ],
    response: {
      category: 'Valuation & Pricing',
      en: "Current average e-waste scrap rates in India: Laptops ₹800 - ₹2,500/piece (depending on motherboard & RAM); Smartphones ₹150 - ₹900/piece; High-grade PCBs ₹180 - ₹350/kg; Pure Copper Cables ₹480 - ₹550/kg; Lithium Batteries ₹60 - ₹95/kg; Mixed Scrap ₹35 - ₹55/kg. You can get an instant AI valuation in our valuation tool!",
      hi: "भारत में वर्तमान ई-कचरे के अनुमानित स्क्रैप रेट्स: पुराना लैपटॉप ₹800 से ₹2,500 प्रति पीस; स्मार्टफोन ₹150 से ₹900 प्रति पीस; हाई-ग्रेड पीसीबी (सर्किट बोर्ड) ₹180 से ₹350 प्रति किलो; शुद्ध तांबे की तार ₹480 से ₹550 प्रति किलो; और लिथियम बैटरी ₹60 से ₹95 प्रति किलो है। सटीक मूल्यांकन के लिए आप हमारे वैल्यूएशन टूल का उपयोग कर सकते हैं।",
      pa: "ਭਾਰਤ ਵਿੱਚ ਈ-ਕੂੜੇ ਦੇ ਮੌਜੂਦਾ ਸਕ੍ਰੈਪ ਰੇਟ: ਪੁਰਾਣਾ ਲੈਪਟਾਪ ₹800 ਤੋਂ ₹2,500 ਪ੍ਰਤੀ ਪੀਸ; ਸਮਾਰਟਫੋਨ ₹150 ਤੋਂ ₹900; ਪੀਸੀਬੀ ਸਰਕਟ ਬੋਰਡ ₹180 ਤੋਂ ₹350 ਪ੍ਰਤੀ ਕਿਲੋ; ਤਾਂਬੇ ਦੀ ਤਾਰ ₹480 ਤੋਂ ₹550 ਪ੍ਰਤੀ ਕਿਲੋ। ਤੁਸੀਂ ਸਾਡੇ ਵੈਲਯੂਏਸ਼ਨ ਟੂਲ ਵਿੱਚ ਸਹੀ ਮੁੱਲ ਦੇਖ ਸਕਦੇ ਹੋ!",
      navigateUrl: '/valuation',
      actionLabelEn: 'Open Scrap Valuation Calculator',
      actionLabelHi: 'स्क्रैप वैल्यू कैलकुलेटर खोलें',
      actionLabelPa: 'ਸਕ੍ਰੈਪ ਕੈਲਕੁਲੇਟਰ ਖੋਲ੍ਹੋ'
    }
  },

  // 3. AI Scanner & Device Identification
  {
    patterns: [
      /identify|scan|camera|detect|recognize|what is this|take photo|model/i,
      /पहचान|स्कैन|कैमरा|फोटो|यह क्या है|डिवाइस पहचानो|जांच/,
      /ਪਛਾਣ|ਸਕੈਨ|ਕੈਮਰਾ|ਇਹ ਕੀ ਹੈ|ਜਾਂਚ/
    ],
    response: {
      category: 'AI Detection',
      en: "EcoNex uses deep-learning EfficientNet & YOLO models to classify 12 e-waste categories instantly from a photo. I am opening the AI Scanner Studio where you can upload an image or turn on your camera to detect your item, assess its condition, and estimate its recyclable yield.",
      hi: "EcoNex डीप लर्निंग और AI विज़न का उपयोग करके 12 प्रकार के ई-कचरे की तुरंत पहचान करता है। मैं आपके लिए AI स्कैनर स्टूडियो खोल रहा हूँ जहाँ आप कैमरे से फोटो खींचकर या इमेज अपलोड करके डिवाइस का प्रकार, स्थिति और स्क्रैप वैल्यू देख सकते हैं।",
      pa: "EcoNex AI ਵਿਜ਼ਨ ਨਾਲ 12 ਤਰ੍ਹਾਂ ਦੇ ਈ-ਕੂੜੇ ਦੀ ਤੁਰੰਤ ਪਛਾਣ ਕਰਦਾ ਹੈ। ਮੈਂ ਤੁਹਾਡੇ ਲਈ AI ਸਕੈਨਰ ਸਟੂਡੀਓ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ ਜਿੱਥੇ ਤੁਸੀਂ ਕੈਮਰੇ ਨਾਲ ਫੋਟੋ ਲੈ ਕੇ ਜਾਂ ਅੱਪਲੋਡ ਕਰਕੇ ਜਾਂਚ ਕਰ ਸਕਦੇ ਹੋ।",
      navigateUrl: '/ai-studio',
      actionLabelEn: 'Launch AI Scanner Studio',
      actionLabelHi: 'AI स्कैनर शुरू करें',
      actionLabelPa: 'AI ਸਕੈਨਰ ਖੋਲ੍ਹੋ'
    }
  },

  // 4. Nearby Recyclers & Kabadiwala Discovery (GPS)
  {
    patterns: [
      /recycler|nearby|facility|kabadiwala|center|drop off|closest|near me|map/i,
      /रीसाइकलर|कबाड़ी|कबाड़ीवाला|नजदीकी|दुकान|कहाँ बेचें|सेंटर|मैप/,
      /ਰੀਸਾਈਕਲਰ|ਕਬਾੜੀਆ|ਨੇੜੇ|ਦੁਕਾਨ|ਕਿੱਥੇ ਵੇਚੀਏ|ਸੈਂਟਰ/
    ],
    response: {
      category: 'Recycler Discovery',
      en: "EcoNex GPS Discovery searches certified R2 recyclers in our verified network as well as live OpenStreetMap recycling facilities within your area (5km to 100km radius). Opening the interactive Recycler Marketplace map with straight-line distance and Google Maps navigation!",
      hi: "EcoNex GPS डिस्कवरी आपके क्षेत्र में 5 से 100 किमी के दायरे में वेरिफाइड ई-कचरा रीसाइकलर्स और ओपनस्ट्रीटमैप सुविधाओं को खोजता है। मैं रीसाइक्लर मार्केटप्लेस मैप खोल रहा हूँ जहाँ आप सीधी दूरी और गूगल मैप्स नेविगेशन देख सकते हैं।",
      pa: "EcoNex GPS ਡਿਸਕਵਰੀ ਤੁਹਾਡੇ 5 ਤੋਂ 100 ਕਿਮੀ ਦੇ ਘੇਰੇ ਵਿੱਚ ਪ੍ਰਮਾਣਿਤ ਰੀਸਾਈਕਲਰ ਲੱਭਦੀ ਹੈ। ਮੈਂ ਰੀਸਾਈਕਲਰ ਮਾਰਕਿਟਪਲੇਸ ਮੈਪ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ ਜਿੱਥੇ ਤੁਸੀਂ ਦੂਰੀ ਅਤੇ ਗੂਗਲ ਮੈਪਸ ਡਾਇਰੈਕਸ਼ਨ ਦੇਖ ਸਕਦੇ ਹੋ।",
      navigateUrl: '/marketplace',
      actionLabelEn: 'Find Nearby Recyclers Map',
      actionLabelHi: 'नजदीकी रीसाइक्लर मैप देखें',
      actionLabelPa: 'ਨੇੜਲੇ ਰੀਸਾਈਕਲਰ ਲੱਭੋ'
    }
  },

  // 5. Doorstep Pickup & Collections
  {
    patterns: [
      /pickup|collection|schedule|home pickup|doorstep|collect|book pickup|when will you come/i,
      /पिकअप|घर से उठाओ|कलेक्शन|बुक|समय|घर बैठे|उठाव/,
      /ਪਿਕਅੱਪ|ਘਰੋਂ ਚੁੱਕੋ|ਕੁਲੈਕਸ਼ਨ|ਬੁੱਕ|ਸਮਾਂ/
    ],
    response: {
      category: 'Collections',
      en: "You can schedule a free or incentivized doorstep pickup in a few clicks! Choose your preferred date, provide your address, and our verified collector will arrive with calibrated digital weighing scales and provide a secure digital handover OTP. Opening your Collections Management dashboard now.",
      hi: "आप आसानी से घर बैठे ई-कचरा पिकअप शेड्यूल कर सकते हैं! अपनी पसंदीदा तारीख और पता चुनें, और हमारा अधिकृत कलेक्टर डिजिटल वेइंग स्केल और सुरक्षित हैंडओवर OTP के साथ आपके घर आएगा। मैं आपका कलेक्शन डैशबोर्ड खोल रहा हूँ।",
      pa: "ਤੁਸੀਂ ਆਸਾਨੀ ਨਾਲ ਘਰੋਂ ਈ-ਕੂੜਾ ਪਿਕਅੱਪ ਬੁੱਕ ਕਰ ਸਕਦੇ ਹੋ! ਆਪਣੀ ਮਨਪਸੰਦ ਤਾਰੀਖ ਅਤੇ ਪਤਾ ਦੱਸੋ, ਅਤੇ ਸਾਡਾ ਕਲੈਕਟਰ ਡਿਜੀਟਲ ਵਜ਼ਨ ਮਸ਼ੀਨ ਅਤੇ ਸੁਰੱਖਿਅਤ OTP ਨਾਲ ਆਵੇਗਾ। ਮੈਂ ਤੁਹਾਡਾ ਕੁਲੈਕਸ਼ਨ ਪੇਜ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।",
      navigateUrl: '/collections',
      actionLabelEn: 'Go to Collection Requests',
      actionLabelHi: 'कलेक्शन अनुरोध देखें',
      actionLabelPa: 'ਕੁਲੈਕਸ਼ਨ ਦੇਖੋ'
    }
  },

  // 6. QR Code Lifecycle Tracking & Chain of Custody
  {
    patterns: [
      /qr|track|trace|chain of custody|journey|where is my|certificate|status of item/i,
      /क्यूआर|ट्रैक|ट्रेस|सर्टिफिकेट|सामान कहाँ पहुँचा|स्टेटस/,
      /ਕਿਊਆਰ|ਟਰੈਕ|ਟਰੇਸ|ਸਰਟੀਫਿਕੇਟ|ਸਟੇਟਸ/
    ],
    response: {
      category: 'QR Trace',
      en: "Every e-waste item in EcoNex receives a cryptographically unique QR tracking tag. It tracks 8 lifecycle stages from registration to pickup, inspection, precious metal recovery, and zero-landfill processing certificate. Opening EcoNex Trace where you can scan or enter a tracking ID!",
      hi: "EcoNex में हर ई-कचरा आइटम को एक यूनिक QR ट्रैकिंग कोड मिलता है। यह आइटम रजिस्ट्रेशन से लेकर पिकअप, इंस्पेक्शन, मेटल रिकवरी और जीरो-लैंडफिल रीसाइक्लिंग सर्टिफिकेट तक के 8 स्टेज को लाइव ट्रैक करता है। मैं EcoNex ट्रेस पेज खोल रहा हूँ।",
      pa: "EcoNex ਵਿੱਚ ਹਰੇਕ ਆਈਟਮ ਨੂੰ ਵਿਲੱਖਣ QR ਕੋਡ ਮਿਲਦਾ ਹੈ। ਇਹ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੋਂ ਲੈ ਕੇ ਪਿਕਅੱਪ, ਜਾਂਚ ਅਤੇ ਜ਼ੀਰੋ-ਲੈਂਡਫਿਲ ਪ੍ਰੋਸੈਸਿੰਗ ਸਰਟੀਫਿਕੇਟ ਤੱਕ ਦੇ 8 ਪੜਾਵਾਂ ਨੂੰ ਟਰੈਕ ਕਰਦਾ ਹੈ। ਮੈਂ EcoNex ਟਰੇਸ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।",
      navigateUrl: '/trace',
      actionLabelEn: 'Open EcoNex Trace',
      actionLabelHi: 'EcoNex ट्रेस खोलें',
      actionLabelPa: 'EcoNex ਟਰੇਸ ਖੋਲ੍ਹੋ'
    }
  },

  // 7. Data Privacy, Wiping & Security
  {
    patterns: [
      /data|wipe|delete|privacy|safe|format|personal information|security|hard disk/i,
      /डेटा|प्राइवेसी|सुरक्षा|डिलीट|फॉर्मेट|पर्सनल डेटा|हार्ड डिस्क/,
      /ਡੇਟਾ|ਸੁਰੱਖਿਆ|ਡਿਲੀਟ|ਫਾਰਮੈਟ|ਹਾਰਡ ਡਿਸਕ/
    ],
    response: {
      category: 'Data Security',
      en: "Before handing over any smartphone or laptop: 1) Back up your personal files; 2) Sign out of Google/Apple/iCloud accounts; 3) Remove SIM and microSD cards; 4) Perform an encrypted Factory Reset. Certified EcoNex recyclers follow NIST 800-88 storage sanitization guidelines and issue data destruction certificates upon request.",
      hi: "फोन या लैपटॉप रीसायकल करने से पहले हमेशा ये 4 काम करें: 1) अपना पर्सनल डेटा बैकअप लें; 2) Google, Apple और सोशल मीडिया अकाउंट्स से लॉग आउट करें; 3) सिम कार्ड और मेमोरी कार्ड निकालें; 4) फोन को एन्क्रिप्टेड फ़ैक्टरी रीसेट करें। EcoNex के सर्टिफाइड रीसाइकलर्स डेटा सुरक्षा के अंतरराष्ट्रीय नियमों का पालन करते हैं।",
      pa: "ਕੋਈ ਵੀ ਫੋਨ ਜਾਂ ਲੈਪਟਾਪ ਦੇਣ ਤੋਂ ਪਹਿਲਾਂ: 1) ਆਪਣਾ ਡੇਟਾ ਬੈਕਅੱਪ ਕਰੋ; 2) Google ਅਤੇ Apple ਖਾਤਿਆਂ ਤੋਂ ਲੌਗਆਉਟ ਕਰੋ; 3) ਸਿਮ ਅਤੇ ਮੈਮਰੀ ਕਾਰਡ ਕੱਢ ਲਓ; 4) ਫੈਕਟਰੀ ਰੀਸੈੱਟ ਕਰੋ। EcoNex ਦੇ ਪ੍ਰਮਾਣਿਤ ਰੀਸਾਈਕਲਰ ਡੇਟਾ ਸੁਰੱਖਿਆ ਦੇ ਸਖ਼ਤ ਨਿਯਮਾਂ ਦੀ ਪਾਲਣਾ ਕਰਦੇ ਹਨ।"
    }
  },

  // 8. Hazardous Materials & Battery Safety
  {
    patterns: [
      /hazard|toxic|battery|lithium|acid|mercury|lead|dangerous|fire|explode/i,
      /खतरा|जहरीला|बैटरी|लिथियम|तेजाब|पारा|लेड|आग|विस्फोट/,
      /ਖ਼ਤਰਾ|ਜ਼ਹਿਰੀਲਾ|ਬੈਟਰੀ|ਲਿਥੀਅਮ|ਤੇਜ਼ਾਬ|ਅੱਗ/
    ],
    response: {
      category: 'Hazard Safety',
      en: "E-waste contains hazardous heavy metals like Lead (damages nervous system), Mercury (in old displays), Cadmium (kidney toxins), and Brominated Flame Retardants. Swollen lithium-ion batteries pose serious fire hazards—never crush, puncture, or throw them in ordinary garbage! Always dispose of them through authorized e-waste collectors.",
      hi: "ई-कचरे में सीसा (लेड), पारा (मरकरी) और कैडमियम जैसे बेहद जहरीले तत्व होते हैं जो भूजल और मिट्टी को दूषित करते हैं। फूली हुई लिथियम-आयन बैटरी में आग लगने का खतरा होता है—इन्हें कभी भी सामान्य कचरे में न फेंकें और न ही जलाएं। इन्हें हमेशा अधिकृत EcoNex रीसाइकलर को ही सौंपें।",
      pa: "ਈ-ਕੂੜੇ ਵਿੱਚ ਲੀਡ, ਪਾਰਾ ਅਤੇ ਕੈਡਮੀਅਮ ਵਰਗੇ ਜ਼ਹਿਰੀਲੇ ਤੱਤ ਹੁੰਦੇ ਹਨ ਜੋ ਧਰਤੀ ਅਤੇ ਪਾਣੀ ਨੂੰ ਖਰਾਬ ਕਰਦੇ ਹਨ। ਖਰਾਬ ਲਿਥੀਅਮ ਬੈਟਰੀਆਂ ਨੂੰ ਕਦੇ ਵੀ ਸਾਧਾਰਨ ਕੂੜੇ ਵਿੱਚ ਨਾ ਸੁੱਟੋ ਅਤੇ ਨਾ ਹੀ ਅੱਗ ਲਗਾਓ। ਇਹਨਾਂ ਨੂੰ ਸਿਰਫ ਪ੍ਰਮਾਣਿਤ ਰੀਸਾਈਕਲਰਾਂ ਨੂੰ ਹੀ ਦਿਓ।"
    }
  },

  // 9. Environmental Impact & Carbon Savings
  {
    patterns: [
      /environment|carbon|co2|climate|green|trees|pollution|landfill|recycle benefit/i,
      /पर्यावरण|कार्बन|प्रदूषण|पेड़|फायदा|धरती|ग्रीन|ग्लोबल वार्मिंग/,
      /ਵਾਤਾਵਰਣ|ਕਾਰਬਨ|ਪ੍ਰਦੂਸ਼ਣ|ਰੁੱਖ|ਫਾਇਦਾ|ਧਰਤੀ/
    ],
    response: {
      category: 'Environmental Impact',
      en: "Recycling just 1 metric ton of PC scrap prevents approximately 1.44 metric tons of CO2 emissions, conserves up to 80% energy compared to mining raw virgin ores, and prevents heavy metals from polluting groundwater. Check out the Environmental Impact dashboard to see our community savings!",
      hi: "केवल 1 टन ई-कचरे को रीसायकल करने से लगभग 1.44 टन कार्बन डाइऑक्साइड (CO2) उत्सर्जन रुकता है और नए खनिज खोदने की तुलना में 80% ऊर्जा बचती है। यह मिट्टी और पीने के पानी में जहर घुलने से रोकता है। आप हमारे पर्यावरण प्रभाव पेज पर लाइव आंकड़े देख सकते हैं!",
      pa: "1 ਟਨ ਈ-ਕੂੜਾ ਰੀਸਾਈਕਲ ਕਰਨ ਨਾਲ ਲਗਭਗ 1.44 ਟਨ ਕਾਰਬਨ ਡਾਈਆਕਸਾਈਡ ਬਚਦੀ ਹੈ ਅਤੇ 80% ਊਰਜਾ ਦੀ ਬਚਤ ਹੁੰਦੀ ਹੈ। ਤੁਸੀਂ ਸਾਡੇ ਇੰਪੈਕਟ ਪੇਜ 'ਤੇ ਪੂਰੀ ਰਿਪੋਰਟ ਦੇਖ ਸਕਦੇ ਹੋ!",
      navigateUrl: '/impact',
      actionLabelEn: 'View Environmental Impact Dashboard',
      actionLabelHi: 'पर्यावरण प्रभाव डैशबोर्ड देखें',
      actionLabelPa: 'ਵਾਤਾਵਰਣ ਰਿਪੋਰਟ ਦੇਖੋ'
    }
  },

  // 10. Recycler Trust Score & Verification
  {
    patterns: [
      /trust score|verification|reliable|rating|audit|license|cpcb|r2/i,
      /ट्रस्ट स्कोर|भरोसा|वेरिफिकेशन|लाइसेंस|प्रमाणित|सर्टिफाइड|रेटिंग/,
      /ਟਰੱਸਟ ਸਕੋਰ|ਭਰੋਸੇਯੋਗ|ਵੈਰੀਫਿਕੇਸ਼ਨ|ਰੇਟਿੰਗ/
    ],
    response: {
      category: 'Trust & Safety',
      en: "EcoNex implements a transparent 100-point Trust & Verification algorithm. It scores recyclers on 5 pillars: Legal CPCB/SPCB Compliance (30 pts), Customer Reviews & Ratings (25 pts), Transaction Fulfillment Rate (25 pts), Pickup Punctuality (15 pts), and Profile Transparency (5 pts). Look for the green EcoNex Verified badge!",
      hi: "EcoNex का 100-पॉइंट ट्रस्ट स्कोर एल्गोरिदम रीसाइकलर्स की विश्वसनीयता को 5 मापदंडों पर आंकता है: CPCB सरकारी लाइसेंस (30 अंक), ग्राहकों की रेटिंग (25 अंक), सफल लेनदेन (25 अंक), समय की पाबंदी (15 अंक) और प्रोफाइल पारदर्शिता (5 अंक)। केवल ग्रीन वेरिफाइड बैज वाले रीसाइकलर्स पर ही भरोसा करें।",
      pa: "EcoNex 100-ਪੁਆਇੰਟ ਟਰੱਸਟ ਸਕੋਰ ਨਾਲ ਰੀਸਾਈਕਲਰਾਂ ਦੀ ਜਾਂਚ ਕਰਦਾ ਹੈ: ਸਰਕਾਰੀ ਲਾਇਸੈਂਸ (30 ਅੰਕ), ਗਾਹਕਾਂ ਦੀ ਰੇਟਿੰਗ (25 ਅੰਕ), ਸਫਲ ਸੌਦੇ (25 ਅੰਕ) ਅਤੇ ਸਮੇਂ ਦੀ ਪਾਬੰਦੀ (15 ਅੰਕ)। ਹਮੇਸ਼ਾ ਗ੍ਰੀਨ ਵੈਰੀਫਾਈਡ ਬੈਜ ਦੇਖੋ।"
    }
  },

  // 11. Inventory Management
  {
    patterns: [
      /inventory|register|my items|add item|list|catalog/i,
      /इन्वेंटरी|सामान जोड़ो|रजिस्टर|मेरा सामान|आइटम लिस्ट/,
      /ਇਨਵੈਂਟਰੀ|ਸਾਮਾਨ ਸ਼ਾਮਲ ਕਰੋ|ਰਜਿਸਟਰ|ਮੇਰਾ ਸਾਮਾਨ/
    ],
    response: {
      category: 'Inventory',
      en: "In your EcoNex Inventory, you can register all your unused electronics, track total weight and estimated portfolio value, generate QR trace codes, and request single-click pickups. Opening your enhanced Inventory page now!",
      hi: "आप अपनी EcoNex इन्वेंटरी में सभी अप्रयुक्त इलेक्ट्रॉनिक उपकरणों को रजिस्टर कर सकते हैं, कुल वजन और अनुमानित मूल्य देख सकते हैं, और सीधे एक क्लिक में पिकअप का अनुरोध कर सकते हैं। मैं आपकी इन्वेंटरी खोल रहा हूँ।",
      pa: "ਤੁਸੀਂ ਆਪਣੀ EcoNex ਇਨਵੈਂਟਰੀ ਵਿੱਚ ਸਾਰੇ ਪੁਰਾਣੇ ਇਲੈਕਟ੍ਰਾਨਿਕ ਸਾਮਾਨ ਨੂੰ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ, ਕੁੱਲ ਵਜ਼ਨ ਅਤੇ ਮੁੱਲ ਦੇਖ ਸਕਦੇ ਹੋ, ਅਤੇ ਇੱਕ ਕਲਿੱਕ ਵਿੱਚ ਪਿਕਅੱਪ ਬੁੱਕ ਕਰ ਸਕਦੇ ਹੋ। ਮੈਂ ਇਨਵੈਂਟਰੀ ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।",
      navigateUrl: '/inventory',
      actionLabelEn: 'Open Inventory Manager',
      actionLabelHi: 'इन्वेंटरी मैनेजर खोलें',
      actionLabelPa: 'ਇਨਵੈਂਟਰੀ ਖੋਲ੍ਹੋ'
    }
  },

  // 12. Precious Metals & Gold in E-Waste
  {
    patterns: [
      /gold|silver|precious metal|copper|motherboard|extract/i,
      /सोना|चांदी|गोल्ड|कीमती धातु|तांबा|मदरबोर्ड से सोना/,
      /ਸੋਨਾ|ਚਾਂਦੀ|ਕੀਮਤੀ ਧਾਤ|ਤਾਂਬਾ/
    ],
    response: {
      category: 'Precious Metals',
      en: "Did you know? One metric ton of circuit boards contains 40 to 800 times more gold and 30 to 40 times more copper than one ton of natural ore mined from the earth! Certified recyclers use hydrometallurgical and pyrometallurgical methods to recover gold, silver, palladium, and copper with zero toxic fumes.",
      hi: "क्या आप जानते हैं? एक टन कंप्यूटर सर्किट बोर्ड में प्राकृतिक खदानों से 40 से 800 गुना अधिक सोना और 30 से 40 गुना अधिक तांबा होता है! आधुनिक रीसाइक्लिंग तकनीक से मदरबोर्ड से 99% शुद्ध सोना, चांदी और तांबा सुरक्षित रूप से बिना पर्यावरण को नुकसान पहुँचाए निकाला जाता है।",
      pa: "ਕੀ ਤੁਸੀਂ ਜਾਣਦੇ ਹੋ? ਇੱਕ ਟਨ ਕੰਪਿਊਟਰ ਸਰਕਟ ਬੋਰਡ ਵਿੱਚ ਕੁਦਰਤੀ ਖਾਣਾਂ ਨਾਲੋਂ 40 ਤੋਂ 800 ਗੁਣਾ ਵੱਧ ਸੋਨਾ ਹੁੰਦਾ ਹੈ! ਆਧੁਨਿਕ ਰੀਸਾਈਕਲਿੰਗ ਰਾਹੀਂ ਸੋਨਾ, ਚਾਂਦੀ ਅਤੇ ਤਾਂਬਾ ਬਿਨਾਂ ਨੁਕਸਾਨ ਦੇ ਸੁਰੱਖਿਅਤ ਢੰਗ ਨਾਲ ਕੱਢਿਆ ਜਾਂਦਾ ਹੈ।"
    }
  },

  // 13. Gratitude & Politeness
  {
    patterns: [
      /thank|thanks|great|awesome|good job|dhanyawad|shukriya/i,
      /धन्यवाद|शुक्रिया|बहुत अच्छा|बढ़िया|थैंक यू/,
      /ਧੰਨਵਾਦ|ਸ਼ੁਕਰੀਆ|ਬਹੁਤ ਵਧੀਆ/
    ],
    response: {
      category: 'Conversational',
      en: "You're very welcome! Together we can divert tons of hazardous e-waste from landfills and make India greener. Do you have any other questions about recycling or scrap value?",
      hi: "आपका बहुत-बहुत धन्यवाद! साथ मिलकर हम ई-कचरे को लैंडफिल में जाने से रोक सकते हैं और पर्यावरण को स्वच्छ बना सकते हैं। क्या आप कुछ और जानना चाहते हैं?",
      pa: "ਤੁਹਾਡਾ ਬਹੁਤ-ਬਹੁਤ ਧੰਨਵਾਦ! ਆਓ ਰਲ ਕੇ ਧਰਤੀ ਨੂੰ ਸਾਫ਼ ਅਤੇ ਹਰਾ-ਭਰਾ ਬਣਾਈਏ। ਕੀ ਤੁਸੀਂ ਕੁਝ ਹੋਰ ਪੁੱਛਣਾ ਚਾਹੁੰਦੇ ਹੋ?"
    }
  }
]

// ── Smart Fallback Response Generator ──────────────────────────────────────

function generateSmartFallback(input: string, lang: Lang): { text: string; url?: string } {
  const isHindi = lang === 'hi-IN' || /[\u0900-\u097F]/.test(input)
  const isPunjabi = lang === 'pa-IN' || /[\u0A00-\u0A7F]/.test(input)

  if (isHindi) {
    return {
      text: `मैंने आपके प्रश्न ("${input}") को नोट कर लिया है। EcoNex पर आप किसी भी पुराने लैपटॉप, मोबाइल, बैटरी या इलेक्ट्रॉनिक कचरे की स्क्रैप वैल्यू चेक कर सकते हैं, नजदीकी अधिकृत रीसाइक्लर ढूंढ सकते हैं, और मुफ़्त पिकअप शेड्यूल कर सकते हैं। आप स्क्रैप रेट्स, पिकअप या QR ट्रैकिंग के बारे में पूछ सकते हैं!`,
      url: '/marketplace'
    }
  }
  if (isPunjabi) {
    return {
      text: `ਮੈਂ ਤੁਹਾਡੇ ਸਵਾਲ ("${input}") ਨੂੰ ਸਮਝਣ ਦੀ ਕੋਸ਼ਿਸ਼ ਕੀਤੀ ਹੈ। EcoNex 'ਤੇ ਤੁਸੀਂ ਲੈਪਟਾਪ, ਮੋਬਾਈਲ, ਬੈਟਰੀਆਂ ਦੇ ਸਕ੍ਰੈਪ ਰੇਟ ਪਤਾ ਕਰ ਸਕਦੇ ਹੋ ਅਤੇ ਘਰੋਂ ਪਿਕਅੱਪ ਬੁੱਕ ਕਰ ਸਕਦੇ ਹੋ। ਤੁਸੀਂ ਰੇਟਾਂ ਜਾਂ ਪਿਕਅੱਪ ਬਾਰੇ ਹੋਰ ਪੁੱਛ ਸਕਦੇ ਹੋ!`,
      url: '/marketplace'
    }
  }
  return {
    text: `I received your query: "${input}". EcoNex is your complete e-waste hub where you can get instant AI valuations on old electronics, discover certified nearby recyclers with GPS, schedule doorstep pickups, and track chain-of-custody via QR code. Try asking: "What is laptop scrap price?", "Find recyclers near me", or "How to book a pickup?"`,
    url: '/marketplace'
  }
}

// ── Process Input with Full Multilingual Matching ──────────────────────────

function evaluateInput(
  rawInput: string,
  currentLang: Lang,
  navigate: NavigateFunction
): {
  replyText: string
  actionUrl?: string
  actionLabel?: string
  category?: string
} {
  const text = rawInput.trim()
  const hasDevanagari = /[\u0900-\u097F]/.test(text)
  const hasGurmukhi = /[\u0A00-\u0A7F]/.test(text)

  // Resolve target language
  let effectiveLang: Lang = currentLang
  if (hasDevanagari) effectiveLang = 'hi-IN'
  else if (hasGurmukhi) effectiveLang = 'pa-IN'

  // Match against knowledge base
  for (const entry of KNOWLEDGE_BASE) {
    const isMatch = entry.patterns.some(p => p.test(text))
    if (isMatch) {
      if (entry.response.navigateUrl) {
        setTimeout(() => navigate(entry.response.navigateUrl!), 2200)
      }

      let reply = entry.response.en
      let actionLabel = entry.response.actionLabelEn

      if (effectiveLang === 'hi-IN') {
        reply = entry.response.hi
        actionLabel = entry.response.actionLabelHi
      } else if (effectiveLang === 'pa-IN') {
        reply = entry.response.pa
        actionLabel = entry.response.actionLabelPa
      }

      return {
        replyText: reply,
        actionUrl: entry.response.navigateUrl,
        actionLabel,
        category: entry.response.category
      }
    }
  }

  // Fallback
  const fallback = generateSmartFallback(text, effectiveLang)
  return {
    replyText: fallback.text,
    actionUrl: fallback.url,
    actionLabel: effectiveLang === 'hi-IN' ? 'मार्केटप्लेस देखें' : effectiveLang === 'pa-IN' ? 'ਮਾਰਕਿਟਪਲੇਸ ਦੇਖੋ' : 'Explore Marketplace',
    category: 'Assistance'
  }
}

// ── Suggested Prompts per Language ─────────────────────────────────────────

const PROMPTS_BY_LANG: Record<Lang, { label: string; text: string; icon: string }[]> = {
  'en-US': [
    { label: 'Check Scrap Prices', text: 'What is the scrap price of laptop and copper?', icon: '💰' },
    { label: 'Find Nearby Recyclers', text: 'Find certified recyclers near me', icon: '📍' },
    { label: 'How Pickup Works', text: 'How does doorstep e-waste pickup work?', icon: '🚚' },
    { label: 'QR Code Tracking', text: 'How does QR lifecycle tracking work?', icon: '🔍' },
    { label: 'Data Wiping Safety', text: 'How do I safely wipe data from my phone before recycling?', icon: '🔒' },
    { label: 'Precious Metals Yield', text: 'How much gold and copper is in electronic scrap?', icon: '✨' },
  ],
  'hi-IN': [
    { label: 'स्क्रैप रेट्स जानें', text: 'पुराने लैपटॉप और कॉपर की स्क्रैप कीमत क्या है?', icon: '💰' },
    { label: 'नजदीकी रीसाइक्लर खोजें', text: 'मेरे पास अधिकृत रीसाइक्लर कहाँ हैं?', icon: '📍' },
    { label: 'पिकअप कैसे बुक करें', text: 'घर से ई-कचरा पिकअप कैसे शेड्यूल करें?', icon: '🚚' },
    { label: 'डेटा डिलीट और सुरक्षा', text: 'फोन देने से पहले अपना पर्सनल डेटा कैसे सुरक्षित मिटाएं?', icon: '🔒' },
    { label: 'QR ट्रैकिंग कैसे काम करती है', text: 'QR कोड ट्रैकिंग क्या है और सर्टिफिकेट कैसे मिलता है?', icon: '🔍' },
    { label: 'बैटरी के खतरे', text: 'खराब लिथियम बैटरी का सुरक्षित निपटान कैसे करें?', icon: '⚠️' },
  ],
  'pa-IN': [
    { label: 'ਕਬਾੜ ਦੇ ਭਾਅ ਜਾਣੋ', text: 'ਪੁਰਾਣੇ ਲੈਪਟਾਪ ਅਤੇ ਮੋਬਾਈਲ ਦਾ ਸਕ੍ਰੈਪ ਰੇਟ ਕੀ ਹੈ?', icon: '💰' },
    { label: 'ਨੇੜਲਾ ਰੀਸਾਈਕਲਰ ਲੱਭੋ', text: 'ਮੇਰੇ ਨੇੜੇ ਪ੍ਰਮਾਣਿਤ ਰੀਸਾਈਕਲਰ ਕਿੱਥੇ ਹੈ?', icon: '📍' },
    { label: 'ਘਰੋਂ ਪਿਕਅੱਪ ਬੁੱਕ ਕਰੋ', text: 'ਘਰੋਂ ਈ-ਕੂੜਾ ਚੁੱਕਣ ਦਾ ਕੀ ਤਰੀਕਾ ਹੈ?', icon: '🚚' },
    { label: 'ਡੇਟਾ ਸੁਰੱਖਿਆ', text: 'ਫੋਨ ਵੇਚਣ ਤੋਂ ਪਹਿਲਾਂ ਡੇਟਾ ਕਿਵੇਂ ਡਿਲੀਟ ਕਰੀਏ?', icon: '🔒' },
  ]
}

const LANG_CONFIG: Record<Lang, { name: string; nativeName: string; flag: string; welcome: string }> = {
  'en-US': {
    name: 'English',
    nativeName: 'English (India)',
    flag: '🇮🇳',
    welcome: "Hi! I'm EcoNex Voice Assistant. Tap the microphone to speak, or select a suggested topic below. I speak Hindi, Punjabi, and English fluently!"
  },
  'hi-IN': {
    name: 'Hindi',
    nativeName: 'हिन्दी (Hindi)',
    flag: '🇮🇳',
    welcome: "नमस्ते! मैं EcoNex वॉइस असिस्टेंट हूँ। माइक बटन दबाकर बोलें या नीचे दिए गए किसी विषय पर टैप करें। मैं हिन्दी में आपके हर सवाल का जवाब देने के लिए तैयार हूँ!"
  },
  'pa-IN': {
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ (Punjabi)',
    flag: '🇮🇳',
    welcome: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ EcoNex ਵਾਇਸ ਅਸਿਸਟੈਂਟ ਹਾਂ। ਮਾਈਕ ਦਬਾ ਕੇ ਬੋਲੋ ਜਾਂ ਹੇਠਾਂ ਕਿਸੇ ਵੀ ਵਿਸ਼ੇ 'ਤੇ ਕਲਿੱਕ ਕਰੋ। ਮੈਂ ਪੰਜਾਬੀ ਵਿੱਚ ਤੁਹਾਡੀ ਪੂਰੀ ਮਦਦ ਕਰਾਂਗਾ!"
  }
}

// ── Component ──────────────────────────────────────────────────────────────

export default function EcoNexVoicePage() {
  const navigate = useNavigate()

  const SpeechRecognitionAPI =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  const speechSupported = !!SpeechRecognitionAPI

  const [lang, setLang] = useState<Lang>('en-US')
  const [micState, setMicState] = useState<MicState>('idle')
  const [interimText, setInterimText] = useState<string>('')
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const [speechMuted, setSpeechMuted] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: LANG_CONFIG['en-US'].welcome,
      timestamp: new Date(),
      category: 'Welcome'
    },
  ])
  const [textInput, setTextInput] = useState<string>('')

  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Load available speech synthesis voices
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const v = window.speechSynthesis.getVoices()
        setAvailableVoices(v)
      }
    }
    updateVoices()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices
    }
  }, [])

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, interimText])

  // Change language dynamically and add localized welcome note
  const handleLangChange = (newLang: Lang) => {
    setLang(newLang)
    window.speechSynthesis?.cancel()
    setMicState('idle')
    const welcomeMsg: Message = {
      id: `lang-change-${Date.now()}`,
      role: 'assistant',
      text: LANG_CONFIG[newLang].welcome,
      timestamp: new Date(),
      category: 'Language Switched'
    }
    setMessages(prev => [...prev, welcomeMsg])
    if (!speechMuted) {
      speak(LANG_CONFIG[newLang].welcome, newLang)
    }
  }

  // ── Speech Synthesis with Exact Voice Selection ──────────────────────────
  const speak = useCallback(
    (textToSpeak: string, forcedLang?: Lang) => {
      if (speechMuted) return
      if (!('speechSynthesis' in window)) return

      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(textToSpeak)
      const targetLang = forcedLang || lang
      utterance.lang = targetLang
      utterance.rate = targetLang === 'hi-IN' ? 0.92 : 0.95
      utterance.pitch = 1.0

      // Match genuine native voice
      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices()
      let matchedVoice: SpeechSynthesisVoice | null = null

      if (targetLang === 'hi-IN') {
        matchedVoice =
          voices.find(v => v.lang === 'hi-IN' || v.lang.startsWith('hi')) ||
          voices.find(v => v.name.toLowerCase().includes('hindi')) ||
          voices.find(v => v.name.toLowerCase().includes('kalpana') || v.name.toLowerCase().includes('swara') || v.name.toLowerCase().includes('madhur')) ||
          null
      } else if (targetLang === 'pa-IN') {
        matchedVoice =
          voices.find(v => v.lang === 'pa-IN' || v.lang.startsWith('pa')) ||
          voices.find(v => v.name.toLowerCase().includes('punjabi')) ||
          null
      } else {
        matchedVoice =
          voices.find(v => v.lang === 'en-IN') ||
          voices.find(v => v.lang.startsWith('en')) ||
          null
      }

      if (matchedVoice) {
        utterance.voice = matchedVoice
      }

      synthRef.current = utterance
      setMicState('speaking')
      utterance.onend = () => setMicState('idle')
      utterance.onerror = () => setMicState('idle')
      window.speechSynthesis.speak(utterance)
    },
    [lang, availableVoices, speechMuted]
  )

  // ── Handle incoming query (voice or text) ─────────────────────────────────
  const handleQuery = useCallback(
    (inputText: string) => {
      if (!inputText.trim()) return

      // Stop any running speech
      window.speechSynthesis?.cancel()
      setMicState('processing')
      setInterimText('')

      const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        text: inputText.trim(),
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, userMsg])

      // Realistic AI thinking delay
      setTimeout(() => {
        const result = evaluateInput(inputText, lang, navigate)
        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: result.replyText,
          timestamp: new Date(),
          category: result.category,
          actionUrl: result.actionUrl,
          actionLabel: result.actionLabel
        }
        setMessages(prev => [...prev, assistantMsg])
        speak(result.replyText)
      }, 500)
    },
    [lang, navigate, speak]
  )

  // ── Speech Recognition Controls ──────────────────────────────────────────
  const startListening = useCallback(() => {
    if (!speechSupported) return
    window.speechSynthesis?.cancel()

    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = lang
      recognition.continuous = false
      recognition.interimResults = true

      recognition.onstart = () => {
        setMicState('listening')
        setInterimText('')
      }

      recognition.onresult = (event: any) => {
        let interim = ''
        let final = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i]
          if (item.isFinal) {
            final += item[0].transcript
          } else {
            interim += item[0].transcript
          }
        }
        if (interim) setInterimText(interim)
        if (final) {
          recognition.stop()
          handleQuery(final)
        }
      }

      recognition.onerror = (e: any) => {
        console.warn('Speech recognition event:', e.error)
        setMicState('idle')
        setInterimText('')
      }

      recognition.onend = () => {
        if (micState === 'listening') {
          setMicState('idle')
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      console.error('Speech recognition start failed:', err)
      setMicState('idle')
    }
  }, [lang, speechSupported, micState, handleQuery])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setMicState('idle')
    setInterimText('')
  }, [])

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel()
    setMicState('idle')
  }, [])

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!textInput.trim()) return
    const text = textInput
    setTextInput('')
    handleQuery(text)
  }

  const clearChat = () => {
    window.speechSynthesis?.cancel()
    setMessages([
      {
        id: 'reset',
        role: 'assistant',
        text: LANG_CONFIG[lang].welcome,
        timestamp: new Date(),
        category: 'Welcome'
      }
    ])
    setMicState('idle')
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-5rem)] max-w-5xl mx-auto space-y-4">

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-emerald-800 via-forest to-teal-800 text-white rounded-2xl p-5 shadow-lg flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 bg-emerald-400/20 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full border border-emerald-400/30 font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 text-emerald-300" /> Multi-Lingual AI Intelligence
                </span>
                <span className="text-xs text-white/60">English • हिन्दी • ਪੰਜਾਬੀ</span>
              </div>
              <h1 className="text-2xl font-black mt-1 flex items-center gap-2">
                EcoNex Voice Assistant
              </h1>
              <p className="text-emerald-100/80 text-xs mt-0.5">
                Speak or type in your preferred language to check scrap prices, book collections, and trace e-waste.
              </p>
            </div>

            {/* Language switcher & controls */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="bg-black/20 p-1 rounded-xl flex items-center gap-1 border border-white/10">
                {(['en-US', 'hi-IN', 'pa-IN'] as Lang[]).map(l => (
                  <button
                    key={l}
                    onClick={() => handleLangChange(l)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      lang === l
                        ? 'bg-white text-forest shadow-md'
                        : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{LANG_CONFIG[l].flag}</span>
                    <span>{LANG_CONFIG[l].name}</span>
                  </button>
                ))}
              </div>

              {/* Mute button */}
              <button
                onClick={() => {
                  setSpeechMuted(!speechMuted)
                  if (!speechMuted) window.speechSynthesis?.cancel()
                }}
                className={`p-2 rounded-xl border transition-colors ${
                  speechMuted
                    ? 'bg-red-500/20 border-red-400 text-red-200'
                    : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                }`}
                title={speechMuted ? 'Voice Muted (Click to unmute)' : 'Voice Enabled (Click to mute)'}
              >
                {speechMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                onClick={clearChat}
                className="p-2 rounded-xl bg-white/10 border border-white/20 text-white/80 hover:text-white hover:bg-white/20 transition-colors"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Suggested Questions Carousel / Grid ── */}
        <div className="flex-shrink-0 bg-white rounded-2xl p-3 border border-gray-200 shadow-sm">
          <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
            {lang === 'hi-IN' ? 'अक्सर पूछे जाने वाले सवाल (क्लिक करें):' : lang === 'pa-IN' ? 'ਅਕਸਰ ਪੁੱਛੇ ਜਾਂਦੇ ਸਵਾਲ:' : 'Suggested topics to ask:'}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {PROMPTS_BY_LANG[lang].map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleQuery(p.text)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 transition-all whitespace-nowrap shadow-xs"
              >
                <span>{p.icon}</span>
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Chat Messages Container ── */}
        <div className="flex-1 overflow-y-auto bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-4 shadow-inner">
          {messages.map(msg => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-br-none'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                }`}
              >
                {/* Assistant Category Tag */}
                {msg.role === 'assistant' && msg.category && (
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {msg.category}
                    </span>
                    <button
                      onClick={() => speak(msg.text)}
                      className="text-gray-400 hover:text-emerald-600 p-1 rounded-md transition-colors"
                      title="Replay Voice"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                {/* Direct Action Link if available */}
                {msg.actionUrl && msg.actionLabel && (
                  <button
                    onClick={() => navigate(msg.actionUrl!)}
                    className="mt-3 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                  >
                    <span>{msg.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className={`text-[10px] mt-2 ${msg.role === 'user' ? 'text-emerald-100 text-right' : 'text-gray-400'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </motion.div>
          ))}

          {/* Interim speech recognition preview */}
          {interimText && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl p-3 bg-emerald-100 text-emerald-900 border border-emerald-300 italic text-sm">
                🎙️ {interimText}…
              </div>
            </motion.div>
          )}

          {/* Processing Indicator */}
          {micState === 'processing' && (
            <div className="flex justify-start">
              <div className="rounded-2xl p-3 bg-white border border-gray-200 text-gray-500 text-xs flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>{lang === 'hi-IN' ? 'EcoNex AI सोच रहा है…' : lang === 'pa-IN' ? 'EcoNex AI ਸੋਚ ਰਿਹਾ ਹੈ…' : 'EcoNex AI is thinking…'}</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* ── Interactive Microphone & Input Bar ── */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-md flex-shrink-0">
          <div className="flex flex-col sm:flex-row items-center gap-4">

            {/* Central Animated Mic Button */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={
                  micState === 'listening'
                    ? stopListening
                    : micState === 'speaking'
                    ? stopSpeaking
                    : startListening
                }
                className={`relative w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-md ${
                  micState === 'listening'
                    ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-200 scale-105'
                    : micState === 'speaking'
                    ? 'bg-blue-600 text-white ring-4 ring-blue-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:scale-105'
                }`}
                title={
                  micState === 'listening'
                    ? 'Listening... Click to stop'
                    : micState === 'speaking'
                    ? 'Speaking... Click to silence'
                    : 'Click and speak'
                }
              >
                {micState === 'listening' ? (
                  <Square className="w-6 h-6 fill-current" />
                ) : micState === 'speaking' ? (
                  <Volume2 className="w-6 h-6 animate-bounce" />
                ) : (
                  <Mic className="w-6 h-6" />
                )}
              </button>

              <div className="hidden sm:block">
                <div className="text-xs font-bold text-gray-800">
                  {micState === 'listening'
                    ? (lang === 'hi-IN' ? 'सुन रहा हूँ… बोलिए' : lang === 'pa-IN' ? 'ਸੁਣ ਰਿਹਾ ਹਾਂ… ਬੋਲੋ' : 'Listening… Speak now')
                    : micState === 'speaking'
                    ? (lang === 'hi-IN' ? 'बोल रहा हूँ…' : lang === 'pa-IN' ? 'ਬੋਲ ਰਿਹਾ ਹਾਂ…' : 'Speaking response…')
                    : (lang === 'hi-IN' ? 'माइक दबाकर बोलें' : lang === 'pa-IN' ? 'ਮਾਈਕ ਦਬਾ ਕੇ ਬੋਲੋ' : 'Tap mic to speak')}
                </div>
                <div className="text-[11px] text-gray-400">
                  {LANG_CONFIG[lang].nativeName}
                </div>
              </div>
            </div>

            {/* Text Fallback Form */}
            <form onSubmit={handleTextSubmit} className="flex-1 flex gap-2 w-full">
              <input
                type="text"
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                placeholder={
                  lang === 'hi-IN'
                    ? 'यहाँ हिन्दी या अंग्रेजी में लिखें (उदा. पुराने फोन की कीमत क्या है?)...'
                    : lang === 'pa-IN'
                    ? 'ਇੱਥੇ ਪੰਜਾਬੀ ਜਾਂ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਲਿਖੋ (ਉਦਾ: ਸਕ੍ਰੈਪ ਰੇਟ ਕੀ ਹੈ?)...'
                    : 'Type any question in English, Hindi, or Punjabi...'
                }
                className="flex-1 bg-gray-50 border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-gray-800"
              />
              <button
                type="submit"
                disabled={!textInput.trim() || micState === 'processing'}
                className="px-5 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>

      </div>
    </DashboardLayout>
  )
}
