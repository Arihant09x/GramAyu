# GramAyu Frontend Defense Documentation

## 1. Overview

The frontend is a React-based web application that provides:

- **User roles**: Patient, Doctor, Admin, Operator
- **Real-time vitals dashboard** displaying IoT sensor data
- **Symptom input interface** for disease prediction
- **AI-generated medical advice** display
- **Doctor consultation booking** and video call integration
- **Multi-language support** (English, Hindi, Kannada)

**Why it exists**: Enables non-technical rural operators to access healthcare predictions without complex backend knowledge.

---

## 2. Technology Used

### React + JavaScript

**Why**:

- Component-based architecture for reusability
- Large ecosystem and community support
- Easy to train team members

**Advantages**:

- Hot module replacement for faster development
- Virtual DOM for performance
- Strong typing with TypeScript

**Why not Angular?**

- Angular is overkill for this project (too heavy, steep learning curve)
- React has simpler state management
- Smaller bundle size

---

### Tailwind CSS

**Why**:

- Utility-first CSS speeds up UI development
- Consistent design system across app
- Small bundle size with PurgeCSS

**Advantages**:

- No CSS file management needed
- Responsive design built-in
- Dark mode support out-of-the-box

**Why not Bootstrap?**

- Bootstrap requires too much customization
- Tailwind gives more design flexibility
- Tailwind generates smaller CSS (only used classes)

---

### Vite

**Why**:

- 10x faster build compared to Create React App
- Native ES modules for instant HMR (Hot Module Replacement)
- Smaller bundle size

**Advantages**:

- Development server starts in <100ms
- Lightning-fast build for production

**Why not Create React App (CRA)?**

- CRA is slower (uses Webpack)
- CRA has unnecessary configurations
- Vite is the modern standard now

---

### Framer Motion

**Why**:

- Smooth animations for better UX
- Reduced cognitive load on operators
- Microinteractions for engagement

**Advantages**:

- Simple API for complex animations
- GPU-accelerated
- Gesture support

---

## 3. Common Viva Questions + Answers

### Q1: Why did you choose React over Vue or Svelte?

**A**: React has the largest ecosystem and most developers know it, making team scaling easier. Vue is simpler but has smaller community. Svelte has better performance but less library support.

### Q2: What is the role-based routing and why is it needed?

**A**: Different users (Patient/Doctor/Admin) see different pages. It prevents unauthorized access and personalizes each user's experience. We check JWT token and user role before rendering pages.

### Q3: How does real-time vitals dashboard work?

**A**: IoT device sends sensor data to backend every 10 seconds. Frontend polls the API endpoint every 10 seconds using React Query and updates the UI. We use React Query for automatic caching and refetching.

### Q4: Why use React Query instead of manual fetch()?

**A**: React Query handles caching, deduplication, background refetching, and error handling automatically. Reduces boilerplate code by 70%.

### Q5: How are symptoms collected from user?

**A**: Multi-select checkbox component lets operator select symptoms. When submitted, we send symptoms + vitals to backend's ML microservice API.

### Q6: How is multi-language support implemented?

**A**: We use i18n (internationalization) library. Locale files stored in `public/locales/{language}/`. When language changes, entire UI re-renders with new text.

### Q7: Why is TypeScript used?

**A**: Catches type errors at development time (not runtime). Improves code documentation and makes refactoring safer. Critical for healthcare data integrity.

### Q8: How are doctor-patient consultations managed in UI?

**A**: We display available doctors, let patient book slots. Once booked, we embed Jitsi video iframe. Both doctor and patient can see real-time vitals and AI recommendations during call.

### Q9: What does the Sidebar component contain?

**A**: Navigation menu with role-specific routes. It shows current user info, last vital reading, and quick links to important pages.

### Q10: How is form validation done?

**A**: Client-side validation (React) checks required fields. Server-side validation (Express) double-checks data before processing. Never trust client data.

### Q11: Why is loading state management important?

**A**: Shows user that request is processing. Prevents duplicate submissions and improves perceived performance. We use loading spinners from Framer Motion.

### Q12: How are errors handled and shown to users?

**A**: API errors are caught in React Query. We show user-friendly error messages in toast notifications. Sensitive errors are logged, non-sensitive shown to user.

### Q13: What is the component structure?

**A**: We follow atomic design: atoms (Button, Input) → molecules (FormField) → organisms (LoginForm) → pages (LoginPage) → templates (UserLayout).

### Q14: Why use CSS-in-JS over separate CSS files?

**A**: We use Tailwind (utility classes) instead of CSS-in-JS. Easier scoping, better performance, no naming conflicts. All styles are inline or in Tailwind config.

### Q15: How is authentication token stored?

**A**: JWT token stored in localStorage on login. Sent in `Authorization: Bearer <token>` header for protected API calls. Auto-refreshed before expiry using token refresh endpoint.

### Q16: What happens when JWT expires?

**A**: Middleware intercepts 401 error → calls refresh token endpoint → updates token → retries original request. If refresh fails, redirect to login.

### Q17: How does the app handle offline scenarios?

**A**: Not fully implemented yet (future scope). Would use service workers + IndexedDB to cache vital readings and symptom history for offline access.

### Q18: Why is state management not complex (no Redux)?

**A**: For this project, React Context + React Query is enough. Redux would be overkill. Global state needed only for auth + language.

### Q19: How does pagination work for patient history?

**A**: Backend sends paginated results (e.g., 10 records per page). Frontend has "Next/Previous" buttons. React Query caches each page separately for fast navigation.

### Q20: How are permissions checked for accessing patient data?

**A**: Frontend checks user role in context. Backend verifies JWT and checks if user has permission to access that specific patient's data. Both layers validate for security.

---

## 4. Real-World Challenges

| Challenge                      | How Project Handles                                             |
| ------------------------------ | --------------------------------------------------------------- |
| **Slow Internet**              | Caching vitals locally, pagination for data, image optimization |
| **Large vitals history**       | Pagination + lazy loading, only fetch last 30 days              |
| **Sensor disconnection**       | Show "Last reading X minutes ago", error alert to operator      |
| **UI freezing on slow device** | Code-splitting with React.lazy(), optimize bundle size          |
| **Operators not tech-savvy**   | Simple, intuitive UI with icons, step-by-step guidance          |
| **Device not responsive**      | Tailwind's mobile-first responsive design, tested on mobile     |

---

## 5. Production-Level Improvements

- **PWA (Progressive Web App)**: Offline access, install on home screen
- **WebSockets**: Real-time vitals push instead of polling (reduces API calls)
- **Image optimization**: Use next-gen formats (WebP), lazy load images
- **Service Workers**: Cache static assets, enable offline mode
- **Error Boundary**: Catch component crashes, show fallback UI
- **Analytics**: Track user behavior, identify bottlenecks
- **CDN**: Serve static assets from geographically close servers
- **Compression**: Gzip responses, minify JavaScript

---

## 6. Architecture Explanation

### Frontend Data Flow

```
User Input (Symptoms)
    ↓
Form Validation (Client)
    ↓
API Call (React Query)
    ↓
Backend Processing
    ↓
ML Prediction + LLM Validation
    ↓
Response with Diagnosis
    ↓
Display in UI (Framer Motion animations)
    ↓
Save to MongoDB
```

### Real-Time Vitals Flow

```
IoT Device sends data every 10s
    ↓
Backend stores in MongoDB
    ↓
Frontend polls `/api/vitals/latest` every 10s
    ↓
React Query caches response
    ↓
Charts updated with Framer Motion
```

---

## 7. Performance Metrics

| Metric                      | Expected Value    |
| --------------------------- | ----------------- |
| **Page Load Time**          | 2–3 seconds       |
| **API Response Time**       | 200–500ms         |
| **Real-time vitals update** | Every 10 seconds  |
| **Bundle Size (gzipped)**   | ~150–200KB        |
| **Time to Interactive**     | 2.5 seconds       |
| **Lighthouse Score**        | 85+ (Performance) |

---

## 8. Important Definitions

**Component**: Reusable UI building block (Button, Card, Form).

**Hook**: Function to use React features (useState, useEffect, useContext). E.g., `useAuth()` to access current user.

**JSX**: JavaScript + XML syntax. Makes UI code readable as components, not function calls.

**Virtual DOM**: React's in-memory representation of UI. Changes are calculated, then applied to real DOM efficiently.

**React Query**: Manages server state (API data), caching, synchronization.

**Context API**: Share global state (auth, language) without prop drilling.

**TypeScript**: Superset of JavaScript with static typing. Catches errors before runtime.

**Vite**: Modern build tool using native ES modules. Faster dev server and builds than Webpack.

**Tailwind CSS**: Utility-first CSS framework. Classes like `p-4 bg-blue-500` instead of writing CSS.

**Framer Motion**: Animation library for React. Declarative animations with gesture support.

---

## 9. Frontend Components Breakdown

| Component          | Purpose                                       |
| ------------------ | --------------------------------------------- |
| **Sidebar**        | Navigation menu, quick stats                  |
| **VitalsChart**    | Display heart rate, SpO2, temp in line charts |
| **SymptomForm**    | Multi-select symptoms, submit for prediction  |
| **DiagnosisCard**  | Show AI diagnosis, medicines, diet advice     |
| **DoctorConsult**  | Book doctor, show available time slots        |
| **VideoCall**      | Jitsi embedded for doctor consultation        |
| **PatientHistory** | Paginated list of past predictions            |
| **AdminDashboard** | System stats, user management                 |

---

## 10. Project Advantages

- **Low barrier to entry**: Simple UI, even non-tech operators can use
- **Multi-language**: Reaches patients who don't speak English
- **Real-time monitoring**: Operator sees vitals instantly
- **Responsive design**: Works on mobile, tablet, desktop
- **Fast performance**: Vite + React Query + code-splitting
- **Type-safe**: TypeScript prevents data bugs
- **Scalable**: Component architecture allows growth

---

## 11. Key Design Decisions

**Single Page Application (SPA)**: Faster navigation after initial load. No full page refresh needed.

**Client-side routing**: React Router handles navigation without backend roundtrips.

**Polling over WebSockets**: Simpler implementation, works in villages with network interruptions. WebSockets need persistent connection.

**Local storage for auth**: JWT token persisted so user stays logged in after browser refresh.

**Mobile-first design**: Operators primarily use phones in rural areas. Design starts for small screens, scales up to desktop.

---

## 12. Security at Frontend

- **HTTPS only**: Never send tokens over HTTP
- **Token rotation**: Refresh token before expiry
- **No sensitive data in localStorage**: Only auth token stored
- **CORS properly configured**: Only allow requests from trusted domains
- **Input validation**: Sanitize user input on client
- **XSS protection**: React auto-escapes values in JSX
