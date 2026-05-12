"use client";

import { motion } from "framer-motion";
import Digital from "../assets/digital.png";
import NEGD from "../assets/negd.png";
import logo from "../assets/logo.png";
// ─── Types ────────────────────────────────────────────────────────────────────
interface FooterLink {
  label: string;
  href: string;
}

interface FooterCategory {
  title: string;
  links: FooterLink[];
}

interface SocialLink {
  name: string;
  href: string;
  icon: React.ReactNode;
}

// ─── Static Data ─────────────────────────────────────────────────────────────
const FOOTER_CATEGORIES: FooterCategory[] = [
  {
    title: "About Us",
    links: [
      { label: "Who We Are", href: "#" },
      { label: "Vision & Mission", href: "#" },
      { label: "Leadership Team", href: "#" },
      { label: "Achievements", href: "#" },
      { label: "Annual Reports", href: "#" },
    ],
  },
  {
    title: "Programs",
    links: [
      { label: "Digital Infrastructure", href: "#" },
      { label: "e-Governance", href: "#" },
      { label: "Digital Empowerment", href: "#" },
      { label: "Cyber Security", href: "#" },
      { label: "Innovation & R&D", href: "#" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Press Releases", href: "#" },
      { label: "Publications", href: "#" },
      { label: "Tenders", href: "#" },
      { label: "Circulars & Orders", href: "#" },
      { label: "Media Gallery", href: "#" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact Us", href: "#" },
      { label: "Feedback", href: "#" },
      { label: "Grievance Redressal", href: "#" },
      { label: "RTI", href: "#" },
      { label: "Sitemap", href: "#" },
    ],
  },
];

const SOCIAL_LINKS: SocialLink[] = [
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/negddigitalindia",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/DigitalIndia",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/digitalindiaofficial",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
      </svg>
    ),
  },
  {
    name: "Twitter",
    href: "https://twitter.com/GoI_MeitY",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.742l7.733-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
];

const BOTTOM_LINKS: FooterLink[] = [
  { label: "Terms & Conditions", href: "#" },
  { label: "Privacy Policy", href: "#" },
  { label: "Accessibility Statement", href: "#" },
  { label: "Disclaimer", href: "#" },
];

// ─── Animation Variants ───────────────────────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const linkHover = {
  initial: { x: 0, color: "#374151" },
  hover: { x: 4, color: "#4f46e5", transition: { duration: 0.2 } },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full font-[family-name:var(--font-geist-sans,_'Segoe_UI',sans-serif)] bg-white border-t border-gray-200">
      {/* ══════════════════ MAIN FOOTER BODY ══════════════════ */}
      <motion.div
        className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-60px" }}
      >
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr_1fr_1fr_1fr_220px] gap-x-8 gap-y-10">
          {/* ── Col 1: Brand ── */}
          <motion.div variants={itemVariants} className="flex flex-col gap-4">
            {/* Real NeGD Logo from official source */}
            <a
              href="http://localhost:5173"
              rel="noopener noreferrer"
              className="flex items-center gap-2 w-fit"
            >
              {/* Fallback SVG text logo */}
              <span className="flex  gap-2 justify-center items-center text-center text-xl font-bold text-gray-900 tracking-tight">
                <img
                  src={logo}
                  alt="NeGD Logo"
                  className="h-10 w-auto object-contain"
                  onError={(e) => {
                    // Fallback to text logo if image fails
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                GramAyu
              </span>
            </a>

            <p className="text-sm text-gray-500 leading-relaxed max-w-[220px]">
              National e-Governance Division — accelerating Digital India
              through policy, technology and capacity building.
            </p>

            {/* Social icons — 2 rows of 4 */}
            <div className="flex flex-col gap-2 mt-1">
              <div className="flex gap-2">
                {SOCIAL_LINKS.slice(0, 4).map((s) => (
                  <motion.a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    whileHover={{
                      scale: 1.12,
                      backgroundColor: "#4f46e5",
                      color: "#ffffff",
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="w-8 h-8 rounded-full border border-gray-300 bg-white text-gray-500 flex items-center justify-center transition-colors duration-200 shadow-sm"
                  >
                    {s.icon}
                  </motion.a>
                ))}
              </div>
              <div className="flex gap-2">
                {SOCIAL_LINKS.slice(4).map((s) => (
                  <motion.a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    whileHover={{
                      scale: 1.12,
                      backgroundColor: "#4f46e5",
                      color: "#ffffff",
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="w-8 h-8 rounded-full border border-gray-300 bg-white text-gray-500 flex items-center justify-center transition-colors duration-200 shadow-sm"
                  >
                    {s.icon}
                  </motion.a>
                ))}
              </div>
            </div>
          </motion.div>

          {/* ── Cols 2–5: Nav Categories ── */}
          {FOOTER_CATEGORIES.map((cat) => (
            <motion.div
              key={cat.title}
              variants={itemVariants}
              className="flex flex-col gap-4"
            >
              <h3 className="text-sm font-bold text-gray-900 tracking-wide uppercase border-b border-gray-200 pb-2">
                {cat.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {cat.links.map((link) => (
                  <li key={link.label}>
                    <motion.a
                      href={link.href}
                      className="text-sm text-gray-600 hover:text-indigo-600 inline-flex items-center gap-1 group"
                      whileHover="hover"
                      initial="initial"
                      variants={linkHover}
                    >
                      <motion.span className="w-0 h-px bg-indigo-500 group-hover:w-3 transition-all duration-200" />
                      {link.label}
                    </motion.a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}

          {/* ── Col 6: NeGD / Digital India Logos ── */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col gap-5 items-start"
          >
            {/* NeGD Official Logo */}
            <div className="flex flex-col gap-1">
              <img
                src={NEGD}
                alt="NeGD"
                className="h-12 w-auto object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).replaceWith(
                    Object.assign(document.createElement("div"), {
                      className: "flex items-center gap-2",
                      innerHTML: `<div style="background:#4f46e5;border-radius:8px;width:40px;height:40px;display:flex;align-items:center;justify-content:center"><span style="color:white;font-weight:800;font-size:13px">NeGD</span></div>`,
                    }),
                  );
                }}
              />
              <p className="text-xs text-gray-600 font-semibold leading-tight mt-1">
                Digital India Corporation
              </p>
              <p className="text-xs text-gray-500 leading-tight">
                Ministry of Electronics & IT
                <br />
                (MeitY), Government of India
              </p>
            </div>

            {/* Divider */}
            <div className="flex w-full h-px bg-gray-200" />

            {/* Powered by Digital India */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">
                Powered by
              </span>
              <img
                src={Digital}
                alt="Digital India"
                className="h-8 w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://upload.wikimedia.org/wikipedia/en/c/c3/Digital_India_logo.png";
                }}
              />
              <span className="text-xs text-gray-500 font-medium">
                Developed by
              </span>
              <img
                src="https://negd.gov.in/wp-content/uploads/2024/12/ux4g-logo-about.png"
                alt="UX4G Logo"
                className="h-5 w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* ══════════════════ BOTTOM BAR ══════════════════ */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="bg-indigo-700 text-white"
      >
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Copyright text */}
          <p className="text-xs text-indigo-200 text-center sm:text-left leading-relaxed">
            © {currentYear} Copyright UX4G. All rights reserved. Powered by NeGD
            | MeitY Government of India®{currentYear} UX4G
          </p>

          {/* Bottom nav links */}
          <div className="flex items-center gap-1 flex-wrap justify-center">
            {BOTTOM_LINKS.map((link, idx) => (
              <span key={link.label} className="flex items-center">
                <motion.a
                  href={link.href}
                  whileHover={{ color: "#ffffff" }}
                  className="text-xs text-indigo-200 hover:text-white transition-colors duration-150 px-1"
                >
                  {link.label}
                </motion.a>
                {idx < BOTTOM_LINKS.length - 1 && (
                  <span className="text-indigo-400 text-xs">|</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </footer>
  );
}
