# GramAyu Frontend - React + TypeScript + Tailwind CSS

Production-ready React frontend for the GramAyu rural healthcare system with role-based dashboards (ADMIN, OPERATOR, DOCTOR).

## 📋 Overview

**Architecture:**
- **Framework:** React 18+ with Vite bundler
- **Language:** TypeScript with full type safety
- **Styling:** Tailwind CSS (government portal aesthetic - minimal, clean)
- **State Management:** Zustand (auth) + React Query (server data)
- **HTTP Client:** Axios with JWT authentication
- **Routing:** React Router with role-based protection

**Design Philosophy:**
- Simple, minimal government website style
- No fancy animations or complex UI
- Focus on functionality and rural healthcare worker accessibility
- Responsive design for desktop and tablet

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env.local` and update:
```bash
VITE_API_URL=http://localhost:3000/api
```

### 3. Run Development Server
```bash
npm run dev
```

The app will open at `http://localhost:5173`

### 4. Backend Requirements
Ensure these services are running:
- **Node.js Backend:** `http://localhost:3000` (handles auth, patient management, AI reports)
- **Python ML Service:** `http://localhost:5000` (disease prediction model)

## 📁 Project Structure

```
src/
├── api/                    # API service modules
│   ├── auth.ts            # Login, register, profile
│   ├── patient.ts         # Patient CRUD, visits, history
│   ├── vitals.ts          # Real-time vitals endpoints
│   ├── doctor.ts          # Doctor-specific operations
│   └── admin.ts           # Admin management endpoints
├── components/            # Reusable UI components
│   ├── Button.tsx         # Button (4 variants: primary/secondary/danger/ghost)
│   ├── Input.tsx          # Input with label, error state
│   ├── Card.tsx           # Card container, VitalCard
│   ├── Navbar.tsx         # Top navigation
│   ├── Sidebar.tsx        # Role-based menu
│   └── Footer.tsx         # Footer with links
├── features/              # Feature modules
│   ├── auth/              # Login, Register pages
│   ├── operator/          # Operator dashboard and features
│   ├── doctor/            # Doctor dashboard and features
│   ├── admin/             # Admin dashboard and features
│   ├── vitals/            # VitalsPanel component
│   └── ai/                # AIReportCard component
├── hooks/                 # Custom React hooks
│   └── useApi.ts          # React Query hooks for data fetching
├── layouts/               # Page layouts
│   ├── MainLayout.tsx     # Dashboard layout (Navbar+Sidebar+content+Footer)
│   └── AuthLayout.tsx     # Auth pages layout
├── pages/                 # Page components
│   ├── LoginPage.tsx
│   └── RegisterPage.tsx
├── router/                # React Router configuration
│   ├── router.ts          # Route definitions
│   └── ProtectedRoute.tsx # Role-based route protection
├── store/                 # Zustand stores
│   ├── authStore.ts       # Auth state with localStorage persistence
│   ├── patientStore.ts    # Patient list management
│   └── vitalsStore.ts     # Real-time vitals cache
├── types/                 # TypeScript interfaces
│   └── index.ts           # 100+ lines of type definitions
└── utils/                 # Utility functions
    └── formatting.ts      # Data formatting, status colors, date formatting
```

## 🔐 Authentication Flow

1. User enters credentials on `/login`
2. Backend validates and returns JWT token
3. Token stored in localStorage via Zustand
4. Axios interceptor adds `Authorization: Bearer <token>` to all requests
5. User redirected to role-specific dashboard
6. Protected routes check authentication and role before rendering

## 🎯 Role-Based Dashboards

### OPERATOR Dashboard (`/operator`)
- Add new patients (name, age, gender, phone, village, symptoms, severity)
- Search existing patients
- View patient details with full history
- Add visits with symptoms and vitals
- View AI-generated medical reports
- Real-time vitals monitoring (3-second polling)

### DOCTOR Dashboard (`/doctor`)
- View assigned patients
- View patient medical history
- Access AI diagnosis reports
- Create treatment plans (medicines, diet, advice, follow-up)
- Track treatment status

### ADMIN Dashboard (`/admin`)
- System statistics (total patients, active cases, doctors, operators)
- User management (CRUD operations)
- Assign doctors to patients
- View all patients and cases
- System activity monitoring

## 🔄 Real-Time Features

### Vitals Polling (3-second interval)
- `useVitalsPolling` hook automatically refreshes vitals data
- Displays live indicator and timestamp
- Status-based color coding:
  - **Critical** (Red): Temp >39.5°C, SpO2 <85%, HR >120, Glucose >300
  - **Warning** (Yellow): Temp 38-39.5°C, SpO2 85-90%, HR 100-120, Glucose 200-300
  - **Normal** (Green): All other values

### AI Report Generation
- Backend triggers Python ML service for diagnosis
- Sarvam LLM validates and generates medical recommendations
- Report includes: disease, confidence, risk level, medicines, diet, advice, follow-up questions

## 🛠️ Key Components

### Button Component
```tsx
<Button variant="primary" size="md" onClick={handleClick}>
  Click me
</Button>
```
Variants: `primary` | `secondary` | `danger` | `ghost`
Sizes: `sm` | `md` | `lg`

### Input Component
```tsx
<Input 
  label="Patient Name"
  type="text"
  value={name}
  onChange={(e) => setName(e.target.value)}
  error={errors.name}
/>
```

### Card Component
```tsx
<Card title="Patient Info" headerAction={<Button>Edit</Button>}>
  <p>Content goes here</p>
</Card>
```

### VitalsPanel Component
```tsx
<VitalsPanel patientId={patientId} enabled={true} />
```
Automatically polls and displays temperature, SpO2, heart rate, glucose with status indicators.

## 📊 State Management

### Zustand Stores

**authStore:**
```tsx
const { login, logout, getRole, isAuthenticated, user, token } = useAuthStore();
```

**patientStore:**
```tsx
const { selectedPatient, setSelectedPatient, patients, addPatient } = usePatientStore();
```

**vitalsStore:**
```tsx
const { vitals, updateVitals, getVitalStatus, getStatusColor } = useVitalsStore();
```

### React Query Hooks

```tsx
// Polling vitals every 3 seconds
const { data: vitals } = useVitalsPolling(patientId, enabled);

// Fetch patient data
const { data: patient } = usePatient(patientId);

// Search patients
const { data: results } = useSearchPatient(query);

// Add visit and generate AI report
const { mutate: addVisit } = useAddVisit();
```

## 🎨 Styling Guide

**Color Palette (Government Style):**
- Primary Blue: `#2563EB`
- Text Gray: `#1F2937`
- Light Gray: `#F3F4F6`
- Success Green: `#10B981`
- Alert Red: `#EF4444`
- Warning Yellow: `#F59E0B`

**Responsive Breakpoints:**
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

## 🧪 Testing

To test the frontend with backend:

1. **Login Page:**
   - Email: `admin@gramayu.com` / Password: `password123` (Admin)
   - Email: `operator@gramayu.com` / Password: `password123` (Operator)
   - Email: `doctor@gramayu.com` / Password: `password123` (Doctor)

2. **Add Patient:**
   - Navigate to Operator Dashboard → "Add New Patient"
   - Fill form and submit
   - System triggers ML model and LLM for AI diagnosis

3. **View AI Report:**
   - After adding visit, see AI-generated report
   - Includes disease, confidence, risk level, medicines, diet, advice

4. **Real-Time Vitals:**
   - Vitals panel updates every 3 seconds
   - Color changes based on thresholds

## 📦 Build & Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

Build output in `dist/` folder, ready for deployment.

## 🔧 Configuration

**Environment Variables (.env.local):**
```
VITE_API_URL=http://localhost:3000/api
VITE_VITALS_POLLING_INTERVAL=3000
```

**API Configuration (api/client.ts):**
- Base URL: from `VITE_API_URL` environment variable
- Timeout: 30 seconds
- Default headers: `Content-Type: application/json`
- Auth: JWT Bearer token in Authorization header

## 🚨 Error Handling

- **401 Unauthorized:** Automatically redirects to `/login`
- **403 Forbidden:** Redirects to `/unauthorized`
- **API Errors:** Displayed in error messages on pages
- **Form Errors:** Validated and shown inline with input fields

## 📝 Type Safety

All code is fully typed with TypeScript. Key types in `src/types/index.ts`:
- `User` - Authentication user with role
- `Patient` - Patient entity with demographics and history
- `Visit` - Patient visit with symptoms, vitals, AI analysis
- `Vitals` - Real-time vital signs
- `AIReport` - AI diagnosis and recommendations
- `UserRole` - `'ADMIN' | 'OPERATOR' | 'DOCTOR'`

## 🤝 API Integration

All API calls through service modules in `src/api/`:

```tsx
// Authentication
await authAPI.login(email, password);
await authAPI.register(name, email, password, role);

// Patient Management
await patientAPI.addPatient(patientData);
await patientAPI.getMyPatients();
await patientAPI.addVisit(patientId, visitData);

// Doctor Operations
await doctorAPI.updateTreatment(patientId, treatmentData);

// Admin Operations
await adminAPI.getAllUsers();
await adminAPI.getStats();
```

## 📞 Support

For issues, check:
1. Backend is running on `http://localhost:3000`
2. Python service is running on `http://localhost:5000`
3. `.env.local` has correct `VITE_API_URL`
4. Browser console for error messages
5. Network tab in DevTools for API calls

---

**GramAyu Frontend v1.0** - Production-Ready Healthcare System for Rural Communities
