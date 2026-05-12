const BASE_URL = "http://localhost:3000/api";
const AI_URL = "http://localhost:5000";

const ApiTestCase = {
  auth: [
    {
      name: "Admin Login",
      method: "POST",
      url: `${BASE_URL}/auth/login`,
      headers: { "Content-Type": "application/json" },
      body: {
        email: "admin@gramayu.com",
        password: "admin123",
      },
      description: "Login as ADMIN to obtain JWT token",
    },
    {
      name: "Doctor Login",
      method: "POST",
      url: `${BASE_URL}/auth/login`,
      headers: { "Content-Type": "application/json" },
      body: {
        email: "dr.smith@gramayu.com",
        password: "doctor123",
      },
      description: "Login as DOCTOR to obtain JWT token",
    },
    {
      name: "Operator Login",
      method: "POST",
      url: `${BASE_URL}/auth/login`,
      headers: { "Content-Type": "application/json" },
      body: {
        email: "operator@gramayu.com",
        password: "operator123",
      },
      description: "Login as OPERATOR to obtain JWT token",
    },
  ],

  admin: [
    {
      name: "Create Doctor",
      method: "POST",
      url: `${BASE_URL}/admin/create-doctor`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{admin_token}}",
      },
      body: {
        name: "Dr. Smith",
        email: "dr.smith@gramayu.com",
        password: "doctor123",
        specialization: "General Medicine",
      },
      description: "Admin creates a doctor account",
    },
    {
      name: "Create Operator",
      method: "POST",
      url: `${BASE_URL}/admin/create-operator`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{admin_token}}",
      },
      body: {
        name: "Medical Operator",
        email: "operator@gramayu.com",
        password: "operator123",
      },
      description: "Admin creates an operator account",
    },
    {
      name: "Create Patient",
      method: "POST",
      url: `${BASE_URL}/patient/add-patient`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{operator_token}}",
      },
      body: {
        name: "John Doe",
        age: 35,
        gender: "Male",
        phone: "+91-9876543210",
        village: "Mumbai, India",
        symptoms: ["fever", "headache", "fatigue"],
        duration: "2 days",
        severity: "moderate",
        assignedDoctor: "{{doctor_id}}",
      },
      description: "Operator creates patient record and assigns a doctor",
    },
    {
      name: "List All Patients",
      method: "GET",
      url: `${BASE_URL}/admin/patients`,
      headers: { Authorization: "Bearer {{admin_token}}" },
      description: "Admin lists all patients",
    },
  ],

  operator: [
    {
      name: "Assign Doctor to Patient",
      method: "PUT",
      url: `${BASE_URL}/patient/assign-doctor/{{patient_id}}`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{operator_token}}",
      },
      body: {
        doctorId: "{{doctor_id}}",
      },
      description: "Operator assigns a doctor to a patient",
    },
    {
      name: "Get My Patients",
      method: "GET",
      url: `${BASE_URL}/patient/my`,
      headers: { Authorization: "Bearer {{operator_token}}" },
      description: "Operator views patients created by the operator",
    },
    {
      name: "Add Visit with Hardware Vitals",
      method: "POST",
      url: `${BASE_URL}/patient/add-visit/{{patient_id}}`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{operator_token}}",
      },
      body: {
        symptoms: ["fever", "headache", "breathlessness"],
        vitals: {
          temperature: 38.5,
          spo2: 92,
          heartRate: 105,
          bp: "140/90",
          glucose: 110,
        },
      },
      description:
        "Operator adds a patient visit and triggers ML+LLM report generation",
    },
  ],

  doctor: [
    {
      name: "Get Assigned Patients",
      method: "GET",
      url: `${BASE_URL}/doctor/patients`,
      headers: { Authorization: "Bearer {{doctor_token}}" },
      description: "Doctor views patients assigned to them",
    },
    {
      name: "Get Patient Details",
      method: "GET",
      url: `${BASE_URL}/doctor/patient/{{patient_id}}`,
      headers: { Authorization: "Bearer {{doctor_token}}" },
      description: "Doctor fetches a specific patient record and history",
    },
    {
      name: "Update Patient Symptoms and Doctor Note",
      method: "PUT",
      url: `${BASE_URL}/doctor/patient/{{patient_id}}`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{doctor_token}}",
      },
      body: {
        symptoms: ["fever", "headache", "nausea"],
        doctorNotes:
          "Patient should take rest and monitor temperature every 4 hours.",
        advice: ["Drink warm fluids", "Avoid cold drafts"],
        medicines: ["Paracetamol 500mg twice daily"],
        status: "IN_PROGRESS",
      },
      description:
        "Doctor edits symptoms, adds a note, and updates treatment advice",
    },
  ],

  patient: [
    {
      name: "Patient history endpoint",
      description:
        "If patient user accounts are added later, this endpoint would return medical history",
    },
  ],

  ai: [
    {
      name: "Predict Symptoms from Vitals",
      method: "POST",
      url: `${AI_URL}/predict-symptoms`,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": "gramayu_backend_secret_2026",
      },
      body: {
        vitals: {
          temperature: 38.5,
          spo2: 90,
          heartRate: 110,
          bpSystolic: 140,
          bpDiastolic: 90,
        },
      },
      description: "ML microservice predicts symptoms from hardware vitals",
    },
    {
      name: "Predict Disease from Symptoms",
      method: "POST",
      url: `${AI_URL}/predict`,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": "gramayu_backend_secret_2026",
      },
      body: {
        symptoms: ["fever", "headache", "fatigue"],
      },
      description: "ML microservice predicts disease from symptoms",
    },
    {
      name: "Doctor Generate Patient Report",
      method: "POST",
      url: `${BASE_URL}/ai/patient-report`,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer {{doctor_token}}",
      },
      body: {
        patientId: "{{patient_id}}",
        symptoms: ["fever", "headache", "nausea"],
        vitals: {
          temperature: 38.5,
          spo2: 92,
          heartRate: 105,
          bp: "140/90",
          glucose: 110,
        },
      },
      description:
        "Doctor triggers ML+LLM report generation for an assigned patient",
    },
  ],

  workflow: [
    "Admin login",
    "Doctor login",
    "Operator login",
    "Create doctor account",
    "Create operator account",
    "Create patient record",
    "Assign doctor to patient",
    "Send hardware vitals / add visit",
    "Doctor reviews assigned patient",
    "Doctor edits symptoms and adds notes",
    "Doctor generates patient report",
    "Validate patient history",
  ],
};

module.exports = ApiTestCase;
