"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { motion, AnimatePresence, useInView } from "framer-motion";
import {
  Brain,
  Activity,
  Video,
  AlertCircle,
  Pill,
  BarChart3,
  ClipboardList,
  Cpu,
  FileText,
  Stethoscope,
  RefreshCw,
  ShieldCheck,
  Wifi,
  CloudUpload,
  Smartphone,
  Heart,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  Star,
  TrendingUp,
  Zap,
  Lock,
  Globe,
} from "lucide-react";

// ─── Palette ─────────────────────────────────────────────────────────────────
const P = "#613AF5"; // brand purple
const PD = "#4924C4"; // purple dark
const PL = "#EEE8FF"; // purple tint (bg fills)
const PLM = "#D6C9FF"; // purple mid tint

// ─── Data ────────────────────────────────────────────────────────────────────
const HERO_SLIDES = [
  {
    url: "https://patimes.org/wp-content/uploads/2022/01/gathering-.png",
    tag: "AI-Powered Diagnosis",
    headline: "Smart Rural Healthcare System",
    sub: "Bringing clinical intelligence to every village in India",
  },
  {
    url: "https://images.thequint.com/thequint/2022-11/b29b0093-3b06-4a5e-8540-2f516405c01f/AS0_7209.jpg?auto=format%2Ccompress&fmt=webp&width=720",
    tag: "IoT Vitals Monitoring",
    headline: "Real-Time Health Data at Your Fingertips",
    sub: "Continuous monitoring with medical-grade IoT sensors",
  },
  {
    url: "https://images.openai.com/static-rsc-4/Hwq4z6oS4feYG6rewRwrmMr_wlhICot1kksGCWv_b-QMDbQkbyn9GgRX0eCeYkSuScSNY49Pw-OKY-M5kExdfmTL4DgZWxDzyaNzfBVYOiRy4H0wQQWm9tTogu9VRabAFNmTIyz2OMzuBC49kQWGuiQ6rYFfLP1WQbNoHl5tUCNYd1ydkbnvjv0Z7eOtyEFH?purpose=fullsize",
    tag: "Telemedicine",
    headline: "Doctor Consultation Without Boundaries",
    sub: "Certified specialists available 24/7 via secure video call",
  },
  {
    url: "https://samvadaworld.com/wp-content/uploads/2021/05/26961702527_cecbe9beb3_b.jpg",
    tag: "Emergency Response",
    headline: "Automated Emergency Alert System",
    sub: "Detects high-risk cases and dispatches help within minutes",
  },
];

const STATS = [
  { value: "10,000+", label: "Patients Served", Icon: Users },
  { value: "95%", label: "Diagnostic Accuracy", Icon: Brain },
  { value: "300+", label: "Villages Covered", Icon: MapPin },
  { value: "5-8 min", label: "Avg. Response Time", Icon: Clock },
];

const FEATURES = [
  {
    Icon: Brain,
    title: "AI-Based Diagnosis",
    tag: "Core AI",
    desc: "ML models trained on 2M+ clinical cases analyze symptom patterns, vitals, and patient history. Differential diagnoses generated with confidence scores in under 60 seconds.",
  },
  {
    Icon: Activity,
    title: "Real-Time Vitals Monitoring",
    tag: "IoT",
    desc: "IoT-enabled wearable sensors continuously stream SpO2, heart rate, temperature, and blood pressure data to our HIPAA-compliant cloud platform for live clinical assessment.",
  },
  {
    Icon: Video,
    title: "Doctor Tele-Consultation",
    tag: "Telemedicine",
    desc: "Secure HD video consultations connect rural patients with certified specialists. Encrypted records, e-prescriptions, and automated follow-up scheduling included.",
  },
  {
    Icon: AlertCircle,
    title: "Emergency Auto-Detection",
    tag: "Emergency",
    desc: "Predictive algorithms detect deteriorating health indicators up to 6 hours before critical events, triggering automated alerts to operators and emergency services.",
  },
  {
    Icon: Pill,
    title: "Smart Medicine Recommendations",
    tag: "Pharmacy AI",
    desc: "Context-aware prescription suggestions validated against drug interaction databases, local medicine availability, and patient allergy profiles.",
  },
  {
    Icon: BarChart3,
    title: "Population Health Analytics",
    tag: "Analytics",
    desc: "District-level dashboards reveal disease trends, seasonal outbreak risks, and resource allocation insights for public health authorities.",
  },
];

const STEPS = [
  {
    num: "01",
    Icon: ClipboardList,
    appIcon: ClipboardList,
    app: "Registration Module",
    title: "Patient Registration",
    desc: "Local health operator registers patient using Aadhaar-linked profile. Demographics, chronic conditions, and family history are securely recorded into the system.",
  },
  {
    num: "02",
    Icon: Cpu,
    appIcon: Activity,
    app: "VitalScan Pro",
    title: "IoT Vitals Collection",
    desc: "Compact multi-parameter device captures SpO2, BP, heart rate, temperature, and ECG within 3 minutes. Data wirelessly synced to cloud via BLE 5.0.",
  },
  {
    num: "03",
    Icon: Brain,
    appIcon: Brain,
    app: "DiagAI Engine",
    title: "AI Symptom Analysis",
    desc: "Natural language symptom input combined with vital data processed by our LLM + ML pipeline. Diagnoses generated with confidence scores and severity levels.",
  },
  {
    num: "04",
    Icon: FileText,
    appIcon: FileText,
    app: "ReportGen",
    title: "Report Generation",
    desc: "Structured clinical report with diagnosis, severity level, recommended tests, and preliminary prescription generated automatically in the patient's local language.",
  },
  {
    num: "05",
    Icon: Stethoscope,
    appIcon: Video,
    app: "TeleDoc Platform",
    title: "Doctor Review & Consult",
    desc: "Board-certified doctors review AI findings, approve prescriptions, and conduct live video consultations for complex or flagged cases.",
  },
  {
    num: "06",
    Icon: RefreshCw,
    appIcon: Heart,
    app: "CareTrack",
    title: "Follow-up & Monitoring",
    desc: "Automated follow-up reminders, medicine refill alerts, and continuous vitals tracking ensure patient recovery is actively monitored over time.",
  },
];

const TECH_PILLARS = [
  {
    Icon: Brain,
    title: "AI/ML Engine",
    items: [
      { Icon: Zap, text: "GPT-4 Turbo LLM integration" },
      { Icon: Brain, text: "Custom neural net (98M params)" },
      { Icon: Lock, text: "Federated learning for privacy" },
      { Icon: CheckCircle2, text: "SNOMED-CT medical coding" },
    ],
  },
  {
    Icon: Wifi,
    title: "IoT Hardware",
    items: [
      { Icon: Activity, text: "BLE 5.0 multi-parameter sensor" },
      { Icon: Heart, text: "SpO2 + ECG + Temp + BP module" },
      { Icon: Cpu, text: "Offline-first edge processing" },
      { Icon: ShieldCheck, text: "IP54 dust & splash resistant" },
    ],
  },
  {
    Icon: CloudUpload,
    title: "Cloud Platform",
    items: [
      { Icon: Lock, text: "HIPAA + DISHA compliant" },
      { Icon: ShieldCheck, text: "AES-256 data encryption" },
      { Icon: Globe, text: "99.99% uptime SLA" },
      { Icon: Smartphone, text: "Works on 2G/3G networks" },
    ],
  },
];

const DISEASES = [
  "Diabetes",
  "Hypertension",
  "Malaria",
  "TB Detection",
  "Anemia",
  "Respiratory Issues",
  "Cardiac Monitoring",
  "Maternal Health",
  "Child Nutrition",
  "Mental Health Screening",
  "Dengue",
  "Typhoid",
];

const TESTIMONIALS = [
  {
    name: "Ravi Kumar",
    role: "Health Operator",
    location: "Jharkhand",
    rating: 5,
    avatar: "RK",
    text: "Before this system, patients traveled 80 km to the nearest hospital. Now I handle 90% of cases right here in the village. The AI diagnosis accuracy is remarkable.",
  },
  {
    name: "Dr. Priya Sharma",
    role: "Telemedicine Doctor",
    location: "Delhi",
    rating: 5,
    avatar: "PS",
    text: "The quality of pre-processed patient data I receive is exceptional. I make confident diagnoses remotely because the vitals and AI analysis are so thorough.",
  },
  {
    name: "Meena Devi",
    role: "Patient",
    location: "Bihar",
    rating: 5,
    avatar: "MD",
    text: "My diabetes was detected early through this system. I never knew I was at risk. The doctor consultation was free and medicine delivery reached my doorstep.",
  },
  {
    name: "Suresh Patel",
    role: "District Health Officer",
    location: "Gujarat",
    rating: 5,
    avatar: "SP",
    text: "We reduced emergency hospitalizations by 34% in our district within 6 months. The population health analytics help us allocate resources perfectly.",
  },
  {
    name: "Anjali Singh",
    role: "ASHA Worker",
    location: "Uttar Pradesh",
    rating: 5,
    avatar: "AS",
    text: "The app is so simple even first-time users pick it up in an hour. Local-language reports have been a game changer for patient communication.",
  },
  {
    name: "Dr. Karthik Nair",
    role: "Cardiologist",
    location: "Chennai",
    rating: 5,
    avatar: "KN",
    text: "The ECG readings from the IoT device are surprisingly accurate. I've reviewed 200+ cases and the AI flagging for cardiac risk is genuinely impressive.",
  },
  {
    name: "Fatima Begum",
    role: "Patient",
    location: "West Bengal",
    rating: 5,
    avatar: "FB",
    text: "During my pregnancy the system monitored vitals weekly and flagged a BP issue early. The doctor was available within the hour for a video call. Incredible.",
  },
  {
    name: "Ramesh Yadav",
    role: "Health Operator",
    location: "Rajasthan",
    rating: 5,
    avatar: "RY",
    text: "We serve 4 villages with one kit. Offline mode means connectivity issues never stop us. Patient records sync automatically once we get signal.",
  },
  {
    name: "Dr. Sneha Joshi",
    role: "Pediatrician",
    location: "Maharashtra",
    rating: 5,
    avatar: "SJ",
    text: "Child nutrition tracking and growth monitoring tools are exactly what rural pediatric care needed. The AI alerts for malnutrition risk have saved lives.",
  },
  {
    name: "Mohan Lal",
    role: "Village Elder",
    location: "Madhya Pradesh",
    rating: 5,
    avatar: "ML",
    text: "Our village had no medical facility for 50 km. Now we have a health operator with this system. Three serious cases detected early this year alone.",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function SectionBadge({
  label,
  light = false,
}: {
  label: string;
  light?: boolean;
}) {
  return (
    <span
      className="inline-block text-xs font-bold tracking-[0.18em] uppercase px-4 py-1.5 rounded-full mb-4 border"
      style={
        light
          ? {
              color: PLM,
              background: "rgba(255,255,255,0.1)",
              borderColor: "rgba(255,255,255,0.2)",
            }
          : { color: P, background: PL, borderColor: PLM }
      }
    >
      {label}
    </span>
  );
}

function SectionHeading({
  label,
  title,
  sub,
  light = false,
}: {
  label: string;
  title: string;
  sub?: string;
  light?: boolean;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="text-center mb-16"
    >
      <SectionBadge label={label} light={light} />
      <h2
        className="text-3xl md:text-4xl font-black leading-tight"
        style={{ color: light ? "#fff" : "#0f0a1e" }}
      >
        {title}
      </h2>
      {sub && (
        <p
          className={`mt-4 max-w-2xl mx-auto text-base leading-relaxed ${light ? "text-white/55" : "text-gray-500"}`}
        >
          {sub}
        </p>
      )}
    </motion.div>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function HeroSection() {
  const [cur, setCur] = useState(0);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    const t = setInterval(() => {
      setDir(1);
      setCur((c) => (c + 1) % HERO_SLIDES.length);
    }, 4800);
    return () => clearInterval(t);
  }, []);

  const go = (i: number) => {
    setDir(i > cur ? 1 : -1);
    setCur(i);
  };

  const sv = {
    enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        duration: 0.9,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
    exit: (d: number) => ({
      x: d > 0 ? "-35%" : "35%",
      opacity: 0,
      transition: { duration: 0.5 },
    }),
  };

  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden">
      <div className="absolute inset-0">
        <AnimatePresence custom={dir} initial={false}>
          <motion.div
            key={cur}
            custom={dir}
            variants={sv}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0"
          >
            <img
              src={HERO_SLIDES[cur].url}
              alt=""
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 " />
          </motion.div>
        </AnimatePresence>
        <div
          className="absolute top-20 right-[8%] w-80 h-80 rounded-full pointer-events-none opacity-[0.08]"
          style={{
            background: "radial-gradient(circle, #fff 0%, transparent 70%)",
          }}
        />
      </div>

      <div className="relative z-10 flex-1 flex items-center max-w-7xl mx-auto px-6 w-full pt-28 pb-32">
        <div className="max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.span
              key={`tag-${cur}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase mb-5 px-4 py-1.5 rounded-full border border-white/25 text-white bg-white/10 backdrop-blur-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {HERO_SLIDES[cur].tag}
            </motion.span>
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.h1
              key={`h-${cur}`}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.03] tracking-tight"
            >
              {HERO_SLIDES[cur].headline}
            </motion.h1>
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.p
              key={`s-${cur}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-5 text-xl text-white/70 font-medium"
            >
              {HERO_SLIDES[cur].sub}
            </motion.p>
          </AnimatePresence>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-4 text-white/50 text-base leading-relaxed max-w-lg"
          >
            A technology-driven healthcare solution for rural communities — AI
            diagnosis, IoT vitals monitoring, and remote doctor consultation —
            delivered right in the village.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="mt-10 flex flex-wrap gap-4"
          >
            <motion.button
              whileHover={{
                scale: 1.04,
                boxShadow: "0 0 0 5px rgba(255,255,255,0.18)",
              }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-3.5 rounded-xl text-sm font-bold text-white shadow-xl border border-white/30 bg-white/12 backdrop-blur-sm hover:bg-white/20 transition"
            >
              Start Health Check →
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="px-8 py-3.5 rounded-xl text-sm font-bold shadow-md bg-white"
              style={{ color: P }}
            >
              Watch Demo
            </motion.button>
          </motion.div>
        </div>

        {/* Vitals card */}
        <motion.div
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1, duration: 0.7 }}
          className="hidden lg:block absolute right-8 bottom-28"
        >
          <div className="rounded-2xl p-5 w-60 border border-white/15 bg-white/10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-white/65 tracking-widest uppercase">
                Live Patient
              </span>
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="w-2 h-2 rounded-full bg-white"
              />
            </div>
            {[
              { label: "Heart Rate", value: "82 bpm", Icon: Heart },
              { label: "SpO2", value: "98%", Icon: Activity },
              { label: "Temperature", value: "36.8°C", Icon: Zap },
              { label: "Blood Pressure", value: "120/80", Icon: TrendingUp },
            ].map((v) => (
              <div
                key={v.label}
                className="flex items-center justify-between py-2 border-b border-white/10 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <v.Icon size={11} className="text-white/40" />
                  <span className="text-xs text-white/50">{v.label}</span>
                </div>
                <span className="text-xs font-bold text-white">{v.value}</span>
              </div>
            ))}
            <div className="mt-3 text-[10px] text-center font-bold text-white/70 tracking-wide bg-white/10 rounded-lg py-1.5">
              ✓ AI Status: NORMAL
            </div>
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 pb-10 flex justify-center gap-2.5">
        {HERO_SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => go(i)}
            className={`transition-all duration-300 rounded-full ${i === cur ? "w-8 h-2.5 bg-white" : "w-2.5 h-2.5 bg-white/30 hover:bg-white/55"}`}
          />
        ))}
      </div>

      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2.2 }}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10"
      >
        <div className="w-5 h-9 rounded-full border-2 border-white/25 flex justify-center pt-1.5">
          <div className="w-0.5 h-2 rounded-full bg-white/50" />
        </div>
      </motion.div>
    </section>
  );
}

// ─── STATS ────────────────────────────────────────────────────────────────────
function StatsBar() {
  return (
    <section style={{ background: P }} className="py-14">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3">
                <s.Icon size={18} className="text-white" />
              </div>
              <motion.span
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, type: "spring", delay: i * 0.1 }}
                className="block text-4xl font-black text-white"
              >
                {s.value}
              </motion.span>
              <span className="text-sm text-white/55 font-medium mt-1 block">
                {s.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── ABOUT ────────────────────────────────────────────────────────────────────
function AboutSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const quickFacts = [
    { Icon: ShieldCheck, label: "HIPAA & DISHA Compliant" },
    { Icon: Globe, label: "Works on 2G/3G Networks" },
    { Icon: Smartphone, label: "Offline-First Architecture" },
    { Icon: Lock, label: "AES-256 Data Encryption" },
    { Icon: Users, label: "Regional Languages Supported" },
    { Icon: Zap, label: "Sub-60s Diagnosis Generation" },
  ];

  return (
    <section id="about" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6" ref={ref}>
        <div className="grid md:grid-cols-2 gap-16 items-center">
          {/* Left */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <SectionBadge label="About the System" />
            <h2
              className="text-3xl md:text-4xl font-black leading-tight"
              style={{ color: "#0f0a1e" }}
            >
              Healthcare Reimagined{" "}
              <span style={{ color: P }}>for Rural India</span>
            </h2>
            <p className="mt-5 text-gray-600 leading-relaxed">
              The Rural Healthcare Assistance System bridges the critical gap
              between healthcare accessibility and rural communities. By
              integrating IoT devices, machine learning models, and LLM-driven
              recommendations, we deliver primary diagnosis and clinical
              guidance without requiring patients to travel to distant
              hospitals.
            </p>
            <p className="mt-3 text-gray-600 leading-relaxed">
              Trained local health operators serve as the first point of contact
              — they collect patient data using our compact hardware devices,
              while the AI engine evaluates each patient's condition and
              generates actionable recommendations including medicines, diet
              plans, and specialist referrals.
            </p>

            {/* Progress bars */}
            {/* <div className="mt-8 space-y-4">
              {[
                { label: "Diagnostic Accuracy", pct: 94 },
                { label: "Patient Satisfaction", pct: 97 },
                { label: "Cost Reduction vs City Hospitals", pct: 78 },
                { label: "System Uptime (SLA)", pct: 99 },
              ].map((item, i) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-gray-600">{item.label}</span>
                    <span style={{ color: P }}>{item.pct}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={inView ? { width: `${item.pct}%` } : {}}
                      transition={{
                        duration: 1.3,
                        ease: "easeOut",
                        delay: 0.3 + i * 0.1,
                      }}
                      className="h-full rounded-full"
                      style={{
                        background: `linear-gradient(90deg, ${P}, ${PD})`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div> */}
          </motion.div>

          {/* Right */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{
              duration: 0.7,
              delay: 0.15,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col gap-6"
          >
            {/* Hero image with overlay card */}
            <div className="rounded-2xl overflow-hidden shadow-lg relative">
              <img
                src="https://images.unsplash.com/photo-1584515933487-779824d29309?w=700&q=80"
                alt="Rural healthcare"
                className="w-full h-60 object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4">
                <div className="rounded-xl p-3 flex items-center gap-3 backdrop-blur-md bg-white/15 border border-white/20">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: P }}
                  >
                    <Brain size={16} className="text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      AI Analysis Active
                    </div>
                    <div className="text-[10px] text-white/65">
                      Analyzing vitals in real-time...
                    </div>
                  </div>
                  <motion.div
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ repeat: Infinity, duration: 1.6 }}
                    className="ml-auto w-2 h-2 rounded-full bg-green-400 flex-shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* Quick facts grid — filled with real data */}
            <div className="grid grid-cols-2 gap-3">
              {quickFacts.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 14 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.4 + i * 0.07, duration: 0.5 }}
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-100 bg-gray-50"
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: PL }}
                  >
                    <f.Icon size={13} style={{ color: P }} />
                  </div>
                  <span className="text-xs font-semibold text-gray-700 leading-tight">
                    {f.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── FEATURES ─────────────────────────────────────────────────────────────────
function FeaturesSection() {
  return (
    <section id="features" className="py-24" style={{ background: "#f8f6ff" }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          label="Key Features"
          title="Everything Rural Healthcare Needs"
          sub="Six integrated pillars working together to deliver comprehensive primary healthcare to the most underserved communities."
        />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.08, duration: 0.55 }}
              whileHover={{
                y: -6,
                boxShadow: `0 20px 48px rgba(97,58,245,0.13)`,
              }}
              className="bg-white rounded-2xl p-7 border border-purple-100 cursor-default relative overflow-hidden group transition-all duration-300"
            >
              <div
                className="absolute top-0 left-0 right-0 h-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: `linear-gradient(90deg, ${P}, ${PD})` }}
              />
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                style={{ background: PL }}
              >
                <f.Icon size={20} style={{ color: P }} />
              </div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-sm font-bold text-gray-900">{f.title}</h3>
                <span
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0"
                  style={{ background: PL, color: P }}
                >
                  {f.tag}
                </span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── HOW IT WORKS ─────────────────────────────────────────────────────────────
function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          label="Workflow"
          title="How the System Works"
          sub="A seamless 6-step clinical workflow from patient arrival to recovery — designed for low-connectivity rural environments."
        />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {STEPS.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              className="relative rounded-2xl border border-gray-100 p-6 bg-white hover:border-purple-200 transition-colors group"
              style={{ boxShadow: "0 2px 16px rgba(97,58,245,0.04)" }}
            >
              {/* Step badge */}
              <div
                className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black text-white shadow-md"
                style={{ background: P }}
              >
                {step.num}
              </div>

              {/* App logo block */}
              <div
                className="flex items-center gap-3 mb-5 p-3 rounded-xl"
                style={{ background: PL }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
                  style={{ background: P }}
                >
                  <step.appIcon size={18} className="text-white" />
                </div>
                <div>
                  <div
                    className="text-[10px] font-bold uppercase tracking-widest"
                    style={{ color: PD }}
                  >
                    Powered by
                  </div>
                  <div className="text-sm font-black" style={{ color: P }}>
                    {step.app}
                  </div>
                </div>
                <motion.div
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 2, delay: i * 0.3 }}
                  className="ml-auto w-2 h-2 rounded-full flex-shrink-0 bg-green-500"
                />
              </div>

              <div className="flex items-center gap-2.5 mb-2">
                <step.Icon size={17} style={{ color: P }} />
                <h3 className="text-sm font-black text-gray-900">
                  {step.title}
                </h3>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                {step.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── TECHNOLOGY ───────────────────────────────────────────────────────────────
function TechnologySection() {
  return (
    <section id="technology" className="py-24" style={{ background: P }}>
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          label="Technology Stack"
          title="Built with Medical-Grade Technology"
          sub="Every component is validated against clinical standards for accuracy, reliability, and security."
          light
        />
        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {TECH_PILLARS.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.6 }}
              className="rounded-2xl p-7 border border-white/10"
              style={{ background: "rgba(255,255,255,0.07)" }}
            >
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 bg-white/15">
                <t.Icon size={20} className="text-white" />
              </div>
              <h3 className="font-bold text-white text-base mb-5">{t.title}</h3>
              <ul className="space-y-3">
                {t.items.map((item, j) => (
                  <li
                    key={j}
                    className="flex items-center gap-2.5 text-sm text-white/65"
                  >
                    <div className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center bg-white/20">
                      <item.Icon size={10} className="text-white" />
                    </div>
                    {item.text}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-6">
            Disease Coverage
          </p>
          <div className="flex flex-wrap gap-2.5 justify-center">
            {DISEASES.map((d, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className="text-xs font-semibold px-4 py-2 rounded-full border flex items-center gap-1.5"
                style={{
                  background: "rgba(255,255,255,0.09)",
                  borderColor: "rgba(255,255,255,0.2)",
                  color: "rgba(255,255,255,0.85)",
                }}
              >
                <CheckCircle2 size={10} /> {d}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── IMPACT ───────────────────────────────────────────────────────────────────
function ImpactSection() {
  return (
    <section id="impact" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          label="Real Impact"
          title="Changing Lives Across Rural India"
          sub="Measurable outcomes from 18 months of deployment across 6 states."
        />
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div className="space-y-5">
            {[
              { label: "Reduction in hospital travel", value: 73 },
              { label: "Faster disease detection vs baseline", value: 89 },
              { label: "Patient follow-up compliance", value: 81 },
              { label: "Operator training completion rate", value: 96 },
              { label: "Emergency case detection precision", value: 91 },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -28 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
              >
                <div className="flex justify-between text-sm font-semibold mb-2">
                  <span className="text-gray-700">{item.label}</span>
                  <span style={{ color: P }}>{item.value}%</span>
                </div>
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${item.value}%` }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 1.4,
                      ease: "easeOut",
                      delay: i * 0.1 + 0.3,
                    }}
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${P}, ${PD})`,
                    }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="rounded-2xl overflow-hidden shadow-lg border border-gray-100"
          >
            <img
              src="https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=700&q=80"
              alt="Rural health workers"
              className="w-full h-64 object-cover"
            />
            <div className="p-6 bg-gray-50">
              <div className="grid grid-cols-3 divide-x divide-gray-200 text-center">
                {[
                  { v: "6", l: "States" },
                  { v: "312", l: "Villages" },
                  { v: "48", l: "Operators" },
                ].map((s) => (
                  <div key={s.l} className="px-4">
                    <div className="text-2xl font-black" style={{ color: P }}>
                      {s.v}
                    </div>
                    <div className="text-xs text-gray-500 font-medium mt-0.5">
                      {s.l}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── TESTIMONIALS — MARQUEE ───────────────────────────────────────────────────
function TestimonialsSection() {
  const row1 = TESTIMONIALS.slice(0, 5);
  const row2 = TESTIMONIALS.slice(5);

  const Card = ({ t }: { t: (typeof TESTIMONIALS)[0] }) => (
    <div
      className="flex-shrink-0 w-80 rounded-2xl p-6 border border-purple-100 bg-white mx-3"
      style={{ boxShadow: "0 4px 24px rgba(97,58,245,0.07)" }}
    >
      <div className="flex gap-0.5 mb-3">
        {Array(t.rating)
          .fill(0)
          .map((_, i) => (
            <Star key={i} size={12} fill={P} color={P} />
          ))}
      </div>
      <p className="text-sm text-gray-600 leading-relaxed mb-5 italic">
        "{t.text}"
      </p>
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black text-white flex-shrink-0"
          style={{ background: `linear-gradient(135deg, ${P}, ${PD})` }}
        >
          {t.avatar}
        </div>
        <div>
          <div className="text-sm font-bold text-gray-800">{t.name}</div>
          <div className="text-xs text-gray-400">
            {t.role} · {t.location}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className="py-24 overflow-hidden"
      style={{ background: "#f8f6ff" }}
    >
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading
          label="Testimonials"
          title="Voices from the Field"
          sub="Real stories from health operators, doctors, and patients using the system every day."
        />
      </div>

      {/* Row 1 — left to right */}
      <div className="relative mb-5">
        <div
          className="flex"
          style={{
            animation: "rch-ltr 40s linear infinite",
            width: "max-content",
          }}
        >
          {[...row1, ...row1, ...row1, ...row1].map((t, i) => (
            <Card key={i} t={t} />
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-24 z-10"
          style={{
            background: "linear-gradient(to right, #f8f6ff, transparent)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-24 z-10"
          style={{
            background: "linear-gradient(to left, #f8f6ff, transparent)",
          }}
        />
      </div>

      {/* Row 2 — right to left */}
      <div className="relative">
        <div
          className="flex"
          style={{
            animation: "rch-rtl 44s linear infinite",
            width: "max-content",
          }}
        >
          {[...row2, ...row2, ...row2, ...row2].map((t, i) => (
            <Card key={i} t={t} />
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-24 z-10"
          style={{
            background: "linear-gradient(to right, #f8f6ff, transparent)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-24 z-10"
          style={{
            background: "linear-gradient(to left, #f8f6ff, transparent)",
          }}
        />
      </div>

      <style>{`
        @keyframes rch-ltr {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-25%); }
        }
        @keyframes rch-rtl {
          0%   { transform: translateX(-25%); }
          100% { transform: translateX(0); }
        }
      `}</style>
    </section>
  );
}

// ─── CTA ──────────────────────────────────────────────────────────────────────
function CTASection() {
  return (
    <section
      className="py-24 relative overflow-hidden"
      style={{ background: P }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full opacity-[0.06]"
          style={{
            background: "radial-gradient(circle, #fff 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-[0.07]"
          style={{
            background: "radial-gradient(circle, #fff 0%, transparent 70%)",
          }}
        />
      </div>
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <SectionBadge label="Get Started Today" light />
          <h2 className="text-4xl md:text-5xl font-black text-white leading-tight mt-2 mb-5">
            Bringing Healthcare
            <br />
            <span style={{ color: PLM }}>Closer to Villages</span>
          </h2>
          <p className="text-white/60 text-base mb-10 max-w-xl mx-auto">
            Join 300+ villages already using RuralCare AI. Setup takes less than
            a day. Full operator training and 24/7 support provided.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <motion.button
              whileHover={{
                scale: 1.05,
                boxShadow: "0 0 0 6px rgba(255,255,255,0.15)",
              }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 rounded-xl text-sm font-bold text-white border border-white/30 bg-white/12 hover:bg-white/20 transition"
            >
              Request a Demo →
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 rounded-xl text-sm font-bold shadow-md"
              style={{ background: "#fff", color: P }}
            >
              Partner with Us
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function Home() {
  return (
    <div className="bg-white text-gray-800 overflow-x-hidden">
      <Navbar />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        * { font-family: 'DM Sans', 'Segoe UI', sans-serif; box-sizing: border-box; }
        html { scroll-behavior: smooth; }
      `}</style>
      <HeroSection />
      <StatsBar />
      <AboutSection />
      <FeaturesSection />
      <HowItWorksSection />
      <TechnologySection />
      <ImpactSection />
      <TestimonialsSection />
      <CTASection />
      <Footer />
    </div>
  );
}
