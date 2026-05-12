import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink, PersonStanding, LogOut } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { showToast } from "../utils/toastConfig";
import NationalEmblem from "../assets/emblem.png";
import flag from "../assets/flag.png";
import logo from "../assets/logo.png";

type NavItem = {
  label: string;
  href: string;
  hasDropdown?: boolean;
};

const navItems: NavItem[] = [
  { label: "about", href: "/about" },
  { label: "citizenCorner", href: "/citizen-corner" },
  { label: "gallery", href: "/gallery" },
  { label: "opportunities", href: "/opportunities" },
  { label: "resources", href: "/resources" },
];

// Role → human-readable badge label
const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  OPERATOR: "Operator",
  DOCTOR: "Medical Officer",
};

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  // Pull directly from the store — no props needed
  const { user, isAuthenticated, logout } = useAuthStore();

  const avatarLetter = useMemo(
    () => user?.name?.trim()?.charAt(0)?.toUpperCase() ?? "U",
    [user],
  );

  const handleLogout = () => {
    logout(); // clears localStorage via zustand-persist
    showToast.success("You have been logged out successfully");
    setTimeout(() => {
      navigate("/login");
    }, 500);
  };

  return (
    <header className="w-full bg-white shadow-sm">
      {/* ── Top utility bar ── */}
      <div className="bg-gradient-to-r from-[#5f38f5] to-[#6d3df2] text-white">
        <div className="mx-auto flex h-10 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={flag}
              alt="India Flag"
              className="h-5 w-8 rounded-sm object-cover"
            />
            <a
              href="https://nhm.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium hover:opacity-90 inline-flex items-center gap-1"
            >
              <span className="hidden sm:inline">
                {i18n.t("navbar.visitNHM")}
              </span>
              Official Portal
              <ExternalLink size={14} />
            </a>
          </div>

          <div className="hidden items-center gap-4 text-sm md:flex">
            <a href="#main-content" className="hover:opacity-90">
              {i18n.t("navbar.skipToMain")}
            </a>
            <span className="h-5 w-px bg-white/40" />
            <button className="rounded px-2 py-1 hover:bg-white/10">A-</button>
            <button className="rounded bg-white/15 px-2 py-1 font-semibold hover:bg-white/20">
              A
            </button>
            <button className="rounded px-2 py-1 hover:bg-white/10">A+</button>
            <span className="h-5 w-px bg-white/40" />
            <button className="rounded px-2 py-1 hover:bg-white/10">◐</button>
            <span className="h-5 w-px bg-white/40" />
            {/* Language selector */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => i18n.changeLanguage("en")}
                className={`rounded px-2 py-1 text-xs font-medium transition ${
                  i18n.language === "en"
                    ? "bg-white/25 hover:bg-white/30"
                    : "hover:bg-white/10"
                }`}
                title="English"
              >
                EN
              </button>
              <button
                onClick={() => i18n.changeLanguage("hi")}
                className={`rounded px-2 py-1 text-xs font-medium transition ${
                  i18n.language === "hi"
                    ? "bg-white/25 hover:bg-white/30"
                    : "hover:bg-white/10"
                }`}
                title="हिंदी"
              >
                हि
              </button>
              <button
                onClick={() => i18n.changeLanguage("kn")}
                className={`rounded px-2 py-1 text-xs font-medium transition ${
                  i18n.language === "kn"
                    ? "bg-white/25 hover:bg-white/30"
                    : "hover:bg-white/10"
                }`}
                title="ಕನ್ನಡ"
              >
                ಕ
              </button>
            </div>
            <span className="h-5 w-px bg-white/40" />
            <button className="flex items-center gap-1 rounded px-2 py-1 hover:bg-white/10">
              <PersonStanding size={20} />
              {i18n.t("common.actions")}
            </button>
          </div>
        </div>
      </div>

      {/* ── Main navbar ── */}
      <div className="border-b border-gray-200">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <img
              src={NationalEmblem}
              alt="Emblem of India"
              className="h-10 w-10 object-contain"
            />

            <img
              src={logo}
              alt="GramAyu Logo"
              className="h-10 w-10 object-contain"
            />
            <span className="text-xl font-bold text-gray-900">GramAyu</span>
          </div>

          {/* Desktop nav links */}
          <nav className="hidden items-center gap-8 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-1 text-[15px] font-medium text-gray-800 transition hover:text-[#5f38f5]"
              >
                {item.label}
                {item.hasDropdown && <span className="text-xs">⌄</span>}
              </a>
            ))}
          </nav>

          {/* Auth section */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              /* ── Logged-in state ── */
              <div className="hidden items-center gap-3 md:flex">
                {/* Avatar pill */}
                <div className="flex items-center gap-2.5 rounded-full border border-gray-200 bg-gray-50 pl-1 pr-3 py-1 shadow-sm">
                  {/* Photo or initial */}
                  {user.profilePic ? (
                    <img
                      src={user.profilePic}
                      alt={user.name}
                      className="h-8 w-8 rounded-full object-cover ring-2 ring-[#5f38f5]/20"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5f38f5] text-sm font-bold text-white">
                      {avatarLetter}
                    </div>
                  )}

                  {/* Name + role */}
                  <div className="flex flex-col leading-tight">
                    <span className="max-w-[140px] truncate text-[13px] font-semibold text-gray-800">
                      {user.name}
                    </span>
                    <span className="text-[11px] font-medium text-[#5f38f5]">
                      {ROLE_LABELS[user.role] ?? user.role}
                    </span>
                  </div>
                </div>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-[13px] font-medium text-red-500 transition hover:bg-red-50 hover:border-red-400"
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            ) : (
              /* ── Logged-out state ── */
              <div className="hidden items-center gap-3 md:flex">
                <button
                  onClick={() => navigate("/login")}
                  className="rounded-lg border border-[#5f38f5] px-5 py-2 text-sm font-medium text-[#5f38f5] transition hover:bg-[#f3efff] cursor-pointer"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="rounded-lg bg-[#5f38f5] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#4d2fd9] cursor-pointer"
                >
                  Signup
                </button>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen((s) => !s)}
              className="rounded-lg border border-gray-200 p-2 lg:hidden"
              aria-label="Toggle menu"
            >
              <span className="block h-0.5 w-5 bg-gray-700 mb-1" />
              <span className="block h-0.5 w-5 bg-gray-700 mb-1" />
              <span className="block h-0.5 w-5 bg-gray-700" />
            </button>
          </div>
        </div>

        {/* ── Mobile menu ── */}
        {mobileOpen && (
          <div className="border-t border-gray-200 bg-white lg:hidden">
            <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6">
              <nav className="flex flex-col gap-3">
                {navItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="rounded-md px-2 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
                  >
                    {item.label} {item.hasDropdown ? "⌄" : ""}
                  </a>
                ))}
              </nav>

              <div className="mt-4 flex flex-col gap-3">
                {isAuthenticated && user ? (
                  <>
                    {/* Mobile user card */}
                    <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                      {user.profilePic ? (
                        <img
                          src={user.profilePic}
                          alt={user.name}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5f38f5] text-sm font-bold text-white">
                          {avatarLetter}
                        </div>
                      )}
                      <div className="flex flex-col leading-tight">
                        <span className="text-sm font-semibold text-gray-800">
                          {user.name}
                        </span>
                        <span className="text-xs text-[#5f38f5]">
                          {ROLE_LABELS[user.role] ?? user.role}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-500 hover:bg-red-50"
                    >
                      <LogOut size={14} />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => navigate("/login")}
                      className="rounded-lg border border-[#5f38f5] px-4 py-2 text-sm font-medium text-[#5f38f5]"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => navigate("/login")}
                      className="rounded-lg bg-[#5f38f5] px-4 py-2 text-sm font-medium text-white"
                    >
                      Signup
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
