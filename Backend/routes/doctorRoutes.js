const router = require("express").Router();
const Patient = require("../models/Patient");
const { auth, authorize } = require("../middleware/auth");

// GET assigned patients
router.get("/patients", auth, authorize("DOCTOR"), async (req, res) => {
  try {
    const patients = await Patient.find({
      assignedDoctor: req.user.id,
    }).populate("createdBy");
    res.json({ success: true, patients });
  } catch (err) {
    console.error("DOCTOR PATIENTS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update the doctor patient detail route
router.get("/patient/:id", auth, authorize("DOCTOR"), async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate(
      "createdBy assignedDoctor",
    );
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    // Convert both to string for comparison
    const assignedDoctorId =
      patient.assignedDoctor?._id?.toString() ||
      patient.assignedDoctor?.toString();
    const doctorId = req.user.id;

    console.log("Doctor access check:", {
      assignedDoctorId,
      doctorId,
      matches: assignedDoctorId === doctorId,
    });

    if (assignedDoctorId !== doctorId) {
      return res
        .status(403)
        .json({ error: "Not allowed - Patient not assigned to you" });
    }

    res.json({ success: true, patient });
  } catch (err) {
    console.error("DOCTOR PATIENT DETAIL ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.put("/patient/:id", auth, authorize("DOCTOR"), async (req, res) => {
  try {
    const { symptoms, doctorNotes, advice, medicines, status } = req.body;
    const patient = await Patient.findById(req.params.id);

    if (!patient) return res.status(404).json({ error: "Patient not found" });
    if (patient.assignedDoctor?.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not allowed" });
    }

    if (Array.isArray(symptoms) && symptoms.length > 0) {
      patient.symptoms = symptoms;
    }

    if (doctorNotes) {
      patient.doctorNotes = doctorNotes;
    }

    if (advice) {
      patient.recommendations.advice = advice;
    }

    if (Array.isArray(medicines)) {
      patient.recommendations.medicines = medicines;
    }

    if (status) {
      patient.status = status;
    }

    await patient.save();
    res.json({ success: true, patient });
  } catch (err) {
    console.error("DOCTOR UPDATE ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
