import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "../components/Input";
import { useAuthStore } from "../store/authStore";
import { authAPI } from "../api/auth";
import { motion, AnimatePresence } from "framer-motion";
import { usePreventAuthRedirect } from "../hooks/useAuthProtection";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { showToast } from "../utils/toastConfig";
import {
  uploadImageToCloudinary,
  validateImageFile,
} from "../utils/cloudinary";
import { Loader } from "../components/Loader";
import { Upload, X } from "lucide-react";

type AuthMode = "login" | "register";

const ROLES = [
  { value: "ADMIN", label: "Administrator" },
  { value: "OPERATOR", label: "Operator" },
  { value: "DOCTOR", label: "Medical Officer (Doctor)" },
];

const ROLE_REDIRECT: Record<string, string> = {
  ADMIN: "/admin",
  OPERATOR: "/operator",
  DOCTOR: "/doctor",
};

/* ─── tiny reusable select ─────────────────────────────────────── */
const SelectInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
}> = ({ label, value, onChange, options, required }) => (
  <div className="flex flex-col gap-1">
    <label
      style={{
        fontSize: "0.85rem",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: "#4a5568",
        fontFamily: "'EB Garamond', serif",
      }}
    >
      {label}
    </label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      style={{
        border: "1.5px solid #cbd5e0",
        borderRadius: "4px",
        padding: "0.7rem 0.75rem",
        fontSize: "1rem",
        color: value ? "#1a202c" : "#a0aec0",
        background: "#f9fafb",
        fontFamily: "'EB Garamond', serif",
        outline: "none",
        cursor: "pointer",
        appearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%234a5568' d='M1 1l5 5 5-5'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 0.75rem center",
        paddingRight: "2.25rem",
      }}
    >
      <option value="">-- Select Designation --</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </div>
);

/* ─── Profile Picture Upload Component ────────────────────────── */
const ProfilePictureUpload: React.FC<{
  onUploadSuccess: (url: string) => void;
  isLoading?: boolean;
}> = ({ onUploadSuccess, isLoading }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!validateImageFile(file)) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to Cloudinary
    setIsUploading(true);
    const uploadToastId = showToast.loading("Uploading profile picture...");
    
    try {
      const uploadedUrl = await uploadImageToCloudinary(file);
      
      if (uploadedUrl) {
        console.log("Profile picture uploaded successfully:", uploadedUrl);
        showToast.update(uploadToastId, "Profile picture uploaded!", "success");
        // Call the callback with the uploaded URL
        onUploadSuccess(uploadedUrl);
      } else {
        setPreviewUrl(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        showToast.update(uploadToastId, "Upload failed. Please try again.", "error");
      }
    } catch (err) {
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      showToast.update(uploadToastId, "Upload error. Please try again.", "error");
      console.error("Upload error:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <label
        style={{
          fontSize: "0.85rem",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#4a5568",
          fontFamily: "'EB Garamond', serif",
        }}
      >
        Profile Picture
      </label>

      {previewUrl ? (
        <div className="relative w-full">
          <img
            src={previewUrl}
            alt="Preview"
            className="w-full h-32 object-cover rounded-md border border-green-300 bg-green-50"
          />
          <button
            type="button"
            onClick={handleClear}
            disabled={isUploading || isLoading}
            className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition"
          >
            <X size={16} />
          </button>
          {isUploading && (
            <div className="absolute inset-0 bg-black bg-opacity-30 rounded-md flex items-center justify-center">
              <div className="text-white text-center">
                <div
                  className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"
                  style={{ animation: "spin 0.8s linear infinite" }}
                />
                <p className="text-xs">Uploading...</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <label
          htmlFor="profile-pic-input"
          style={{
            border: "2px dashed #cbd5e0",
            borderRadius: "6px",
            padding: "1.5rem",
            textAlign: "center",
            cursor: isUploading || isLoading ? "not-allowed" : "pointer",
            background: "#f9fafb",
            transition: "all 0.2s",
            opacity: isUploading || isLoading ? 0.6 : 1,
          }}
          className="hover:border-green-400 hover:bg-green-50"
        >
          <Upload size={24} className="mx-auto mb-2 text-gray-400" />
          <p style={{ fontSize: "0.85rem", color: "#718096", fontWeight: 600 }}>
            Click to upload or drag & drop
          </p>
          <p
            style={{
              fontSize: "0.75rem",
              color: "#a0aec0",
              marginTop: "0.25rem",
            }}
          >
            JPG, PNG, GIF or WebP (Max 5MB)
          </p>
        </label>
      )}

      <input
        ref={fileInputRef}
        id="profile-pic-input"
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        disabled={isUploading || isLoading}
        style={{ display: "none" }}
      />
    </div>
  );
};

/* ─── main component ────────────────────────────────────────────── */
export const AuthPage: React.FC = () => {
  // Prevent logged-in users from accessing this page
  usePreventAuthRedirect();

  const [mode, setMode] = useState<AuthMode>("login");

  /* login state */
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  /* register state */
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState("");
  const [regProfilePic, setRegProfilePic] = useState<string | null>(null);

  /* shared */
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  /* ── login handler ── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!loginEmail || !loginPassword) {
      showToast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    const toastId = showToast.loading("Signing you in...");

    try {
      const response = await authAPI.login(loginEmail, loginPassword);
      const responseData = response.data as any;

      // Support both flat  { token, name, … }
      // and wrapped        { data: { token, name, … } }
      const payload = responseData?.data ?? responseData;

      const token: string | undefined = payload?.token;
      const role: string | undefined = payload?.role ?? payload?.user?.role;

      if (!token || !role) {
        showToast.update(toastId, "Invalid response from server", "error");
        return;
      }

      // Build a normalised UserProfile
      const user = {
        name: payload.name ?? payload.user?.name ?? "User",
        email: payload.email ?? payload.user?.email ?? "",
        profilePic:
          payload.profilePic ??
          payload.ptofilePic ??
          payload.user?.profilePic ??
          payload.user?.ptofilePic ??
          null,
        role,
      };

      // Saves token + user to localStorage via zustand-persist
      login(token, user);

      showToast.update(toastId, `Welcome back, ${user.name}!`, "success");
      navigate(ROLE_REDIRECT[role] ?? "/");
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ??
        "Login failed. Please check your credentials.";
      showToast.update(toastId, errorMsg, "error");
    } finally {
      setIsLoading(false);
    }
  };

  /* ── register handler ── */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!regName || !regEmail || !regPassword || !regRole) {
      showToast.error("Please fill in all required fields");
      return;
    }

    setIsLoading(true);
    const toastId = showToast.loading("Processing your registration...");

    try {
      // Log the profile picture URL for debugging
      console.log("Registering with profilePic:", regProfilePic);

      const registrationData = {
        name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
        ...(regProfilePic && { profilePic: regProfilePic }), // Only include if it exists
      };

      console.log("Registration data:", registrationData);

      await authAPI.register(registrationData);

      showToast.update(
        toastId,
        "Registration successful! Redirecting to login...",
        "success",
      );

      // Reset form
      setRegName("");
      setRegEmail("");
      setRegPassword("");
      setRegRole("");
      setRegProfilePic(null);

      setTimeout(() => {
        setMode("login");
      }, 1500);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error || "Registration failed. Please try again.";
      showToast.update(toastId, errorMsg, "error");
      console.error("Registration error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /* ── slide variants ── */
  const panelVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 32 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -32 }),
  };
  const direction = mode === "login" ? -1 : 1;

  return (
    <>
      {/* Google font import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Rajdhani:wght@500;600;700&display=swap');

        .auth-root {
          min-height: 100vh;
          display: flex;
          background: #eef1f5;
          font-family: 'EB Garamond', serif;
          font-size: 17px;
          position: relative;
          overflow: hidden;
        }

        /* decorative left panel */
        .auth-sidebar {
          width: 42%;
          background: linear-gradient(160deg, #3a1fa8 0%, #613AF5 55%, #2a1580 100%);
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 3rem 2.5rem;
          position: relative;
          overflow: hidden;
        }
        .auth-sidebar::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image: repeating-linear-gradient(
            0deg, transparent, transparent 39px, rgba(255,255,255,0.04) 40px
          ), repeating-linear-gradient(
            90deg, transparent, transparent 39px, rgba(255,255,255,0.04) 40px
          );
        }
        .auth-sidebar-circle {
          position: absolute;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.08);
        }

        .auth-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 2.5rem 2rem;
        }

        .auth-card {
          background: #fff;
          border: 1px solid #d1d9e6;
          border-radius: 6px;
          box-shadow: 0 4px 32px rgba(0,0,0,0.07);
          width: 100%;
          max-width: 420px;
          overflow: hidden;
        }

        .auth-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          border-bottom: 2px solid #e2e8f0;
        }
        .auth-tab {
          padding: 0.9rem;
          text-align: center;
          font-family: 'Rajdhani', sans-serif;
          font-weight: 700;
          font-size: 0.85rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          cursor: pointer;
          border: none;
          background: transparent;
          color: #718096;
          transition: all 0.2s;
        }
        .auth-tab.active {
          color: #613AF5;
          background: #f5f0ff;
          border-bottom: 2px solid #613AF5;
          margin-bottom: -2px;
        }

        .auth-form-wrap {
          padding: 2rem 2rem 1.75rem;
          max-height: 600px;
          overflow-y: auto;
        }

        .auth-divider {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin: 1.25rem 0;
          color: #a0aec0;
          font-size: 0.75rem;
          letter-spacing: 0.06em;
        }
        .auth-divider::before, .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: #e2e8f0;
        }

        .auth-btn-primary {
          width: 100%;
          padding: 0.8rem 1.5rem;
          background: #613AF5;
          color: #fff;
          border: none;
          border-radius: 5px;
          font-family: 'Rajdhani', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          cursor: pointer;
          transition: background 0.18s, transform 0.12s, box-shadow 0.18s;
          box-shadow: 0 4px 14px rgba(97,58,245,0.35);
          margin-top: 0.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }
        .auth-btn-primary:hover:not(:disabled) {
          background: #4f2de0;
          box-shadow: 0 6px 20px rgba(97,58,245,0.45);
          transform: translateY(-1px);
        }
        .auth-btn-primary:active:not(:disabled) {
          transform: translateY(0);
          background: #3d1fce;
        }
        .auth-btn-primary:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .auth-disclaimer {
          font-size: 0.85rem;
          color: #718096;
          text-align: center;
          line-height: 1.7;
          font-family: 'EB Garamond', serif;
        }

        .gov-badge {
          font-family: 'Rajdhani', sans-serif;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.5);
          margin-top: auto;
        }

        @media (max-width: 700px) {
          .auth-sidebar { display: none; }
          .auth-main { padding: 1.5rem 1rem; background: #fff; }
          .auth-card { box-shadow: none; border: none; }
          .auth-form-wrap { padding: 1.5rem 1rem; }
        }
           @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                              
      `}</style>
      <Navbar />
      <div className="auth-root">
        {/* ── Left decorative sidebar ── */}
        <div className="auth-sidebar">
          {/* decorative rings */}
          {[360, 260, 170].map((s, i) => (
            <div
              key={i}
              className="auth-sidebar-circle"
              style={{ width: s, height: s, opacity: 0.6 - i * 0.15 }}
            />
          ))}

          {/* Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              zIndex: 1,
            }}
          >
            {/* Ashoka-style wheel SVG placeholder */}
            <svg
              width="72"
              height="72"
              viewBox="0 0 72 72"
              fill="none"
              style={{ marginBottom: "1.25rem" }}
            >
              <circle
                cx="36"
                cy="36"
                r="34"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="2"
              />
              <circle
                cx="36"
                cy="36"
                r="22"
                stroke="rgba(255,255,255,0.6)"
                strokeWidth="1.5"
              />
              <circle cx="36" cy="36" r="5" fill="rgba(255,255,255,0.9)" />
              {Array.from({ length: 24 }).map((_, i) => {
                const a = (i / 24) * Math.PI * 2;
                const x1 = 36 + 8 * Math.cos(a),
                  y1 = 36 + 8 * Math.sin(a);
                const x2 = 36 + 21 * Math.cos(a),
                  y2 = 36 + 21 * Math.sin(a);
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="rgba(255,255,255,0.7)"
                    strokeWidth="1"
                  />
                );
              })}
            </svg>

            <div
              style={{
                fontFamily: "'Rajdhani', sans-serif",
                fontWeight: 700,
                fontSize: "1.75rem",
                color: "#fff",
                letterSpacing: "0.08em",
                textAlign: "center",
                lineHeight: 1.2,
              }}
            >
              GRAM<span style={{ color: "#c4b5fd" }}>AYU</span>
            </div>
            <div
              style={{
                fontFamily: "'EB Garamond', serif",
                fontSize: "1rem",
                color: "rgba(255,255,255,0.65)",
                marginTop: "0.4rem",
                letterSpacing: "0.04em",
                textAlign: "center",
              }}
            >
              National Rural Healthcare Portal
            </div>

            <div
              style={{
                width: 40,
                height: 1,
                background: "rgba(255,255,255,0.3)",
                margin: "1.5rem auto",
              }}
            />

            <div
              style={{
                fontSize: "0.95rem",
                color: "rgba(255,255,255,0.55)",
                textAlign: "center",
                lineHeight: 1.7,
                fontFamily: "'EB Garamond', serif",
                fontStyle: "italic",
                maxWidth: 220,
              }}
            >
              "Providing accessible, quality healthcare to every rural
              community"
            </div>

            <div
              style={{
                marginTop: "2rem",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: "4px",
                padding: "0.6rem 1.1rem",
                display: "flex",
                gap: "1.5rem",
              }}
            >
              {[
                ["Ministry of", "Health & Family Welfare"],
                ["Official", "Healthcare Portal"],
              ].map(([l1, l2], i) => (
                <div key={i} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontFamily: "'Rajdhani', sans-serif",
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      color: "rgba(255,255,255,0.4)",
                      textTransform: "uppercase",
                    }}
                  >
                    {l1}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Rajdhani', sans-serif",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      color: "rgba(255,255,255,0.7)",
                      textTransform: "uppercase",
                    }}
                  >
                    {l2}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <span className="gov-badge">Official Portal · Restricted Access</span>
        </div>

        {/* ── Right main panel ── */}
        <div className="auth-main">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            style={{ width: "100%", maxWidth: 420 }}
          >
            {/* top meta */}
            <div style={{ marginBottom: "1.25rem", textAlign: "center" }}>
              <div
                style={{
                  fontFamily: "'Rajdhani', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  letterSpacing: "0.2em",
                  color: "#718096",
                  textTransform: "uppercase",
                  marginBottom: "0.3rem",
                }}
              >
                Secure Portal Access
              </div>
              <div
                style={{
                  fontFamily: "'EB Garamond', serif",
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "#1a202c",
                }}
              >
                {mode === "login"
                  ? "Sign in to your account"
                  : "Request portal access"}
              </div>
            </div>

            <div className="auth-card">
              {/* tabs */}
              <div className="auth-tabs">
                <button
                  className={`auth-tab ${mode === "login" ? "active" : ""}`}
                  onClick={() => {
                    setMode("login");
                  }}
                  disabled={isLoading}
                >
                  Sign In
                </button>
                <button
                  className={`auth-tab ${mode === "register" ? "active" : ""}`}
                  onClick={() => {
                    setMode("register");
                  }}
                  disabled={isLoading}
                >
                  Register
                </button>
              </div>

              {/* animated form swap */}
              <div className="auth-form-wrap">
                <AnimatePresence mode="wait" custom={direction}>
                  {mode === "login" ? (
                    <motion.form
                      key="login"
                      custom={direction}
                      variants={panelVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                      onSubmit={handleLogin}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                      }}
                    >
                      <Input
                        label="Official Email ID"
                        type="email"
                        placeholder="name@gramayu.gov.in"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        required
                        disabled={isLoading}
                      />
                      <Input
                        label="Password"
                        type="password"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        disabled={isLoading}
                      />

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="auth-btn-primary"
                      >
                        {isLoading ? (
                          <>
                            <Loader size="small" text="Verifying" />
                          </>
                        ) : (
                          "Proceed to Portal"
                        )}
                      </button>

                      <div className="auth-divider">
                        Authorised Personnel Only
                      </div>

                      <div className="auth-disclaimer">
                        Unauthorised access to this system is prohibited and may
                        be subject to criminal prosecution under the IT Act,
                        2000.
                      </div>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="register"
                      custom={direction}
                      variants={panelVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                      onSubmit={handleRegister}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                      }}
                    >
                      <Input
                        label="Full Name"
                        type="text"
                        placeholder="As per official records"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required
                        disabled={isLoading}
                      />
                      <Input
                        label="Official Email ID"
                        type="email"
                        placeholder="name@gramayu.gov.in"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        required
                        disabled={isLoading}
                      />
                      <Input
                        label="Password"
                        type="password"
                        placeholder="Create a strong password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                        disabled={isLoading}
                      />

                      <ProfilePictureUpload
                        onUploadSuccess={setRegProfilePic}
                        isLoading={isLoading}
                      />

                      <SelectInput
                        label="Designation / Role"
                        value={regRole}
                        onChange={setRegRole}
                        options={ROLES}
                        required
                      />

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="auth-btn-primary"
                      >
                        {isLoading ? (
                          <>
                            <Loader size="small" text="Submitting…" />
                          </>
                        ) : (
                          "Submit Registration"
                        )}
                      </button>

                      <div className="auth-disclaimer">
                        Your registration will be verified against official
                        records before activation.
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* bottom watermark */}
            <div
              style={{
                marginTop: "1.25rem",
                textAlign: "center",
                fontFamily: "'Rajdhani', sans-serif",
                fontSize: "0.7rem",
                fontWeight: 600,
                letterSpacing: "0.14em",
                color: "#a0aec0",
                textTransform: "uppercase",
              }}
            >
              © {new Date().getFullYear()} GramAyu · Ministry of Health & Family
              Welfare · India
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AuthPage;
