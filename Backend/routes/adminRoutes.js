const router = require("express").Router();
const bcrypt = require("bcrypt");
const Patient = require("../models/Patient");
const User = require("../models/user");
const { auth, authorize } = require("../middleware/auth");

// 👥 CREATE DOCTOR
router.post("/create-doctor", auth, authorize("ADMIN"), async (req, res) => {
  try {
    const { name, email, password, specialization } = req.body;
    if (!name || !email || !password || !specialization) {
      return res.status(400).json({ error: "Missing required doctor details" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const doctor = await User.create({
      name,
      email,
      password: hashed,
      role: "DOCTOR",
    });

    res.status(201).json({ success: true, doctor });
  } catch (err) {
    console.error("CREATE DOCTOR ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// 👥 CREATE OPERATOR
router.post("/create-operator", auth, authorize("ADMIN"), async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Missing required operator details" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const operator = await User.create({
      name,
      email,
      password: hashed,
      role: "OPERATOR",
    });

    res.status(201).json({ success: true, operator });
  } catch (err) {
    console.error("CREATE OPERATOR ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// 👥 GET ALL USERS
router.get("/users", auth, authorize("ADMIN"), async (req, res) => {
  const users = await User.find();
  res.json(users);
});

// 🧾 GET ALL PATIENTS
router.get("/patients", auth, authorize("ADMIN"), async (req, res) => {
  const patients = await Patient.find().populate("createdBy assignedDoctor");
  res.json(patients);
});

// 🔗 ASSIGN DOCTOR
router.put(
  "/assign-doctor/:patientId",
  auth,
  authorize("OPERATOR", "ADMIN"),
  async (req, res) => {
    const { doctorId } = req.body;

    const patient = await Patient.findById(req.params.patientId);
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    if (req.user.role === "OPERATOR" && patient.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not allowed" });
    }

    patient.assignedDoctor = doctorId;
    patient.status = "IN_PROGRESS";
    await patient.save();

    res.json({ message: "Doctor assigned", patient });
  },
);

// ❌ DELETE PATIENT
router.delete("/patient/:id", auth, authorize("ADMIN"), async (req, res) => {
  await Patient.findByIdAndDelete(req.params.id);
  res.json({ message: "Patient deleted" });
});

// ❌ DELETE USER
router.delete("/user/:id", auth, authorize("ADMIN"), async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: "User deleted" });
});

router.get("/operator-patients", auth, authorize("ADMIN"), async (req, res) => {
  const data = await Patient.aggregate([
    {
      $lookup: {
        from: "users",
        localField: "createdBy",
        foreignField: "_id",
        as: "operator",
      },
    },
    {
      $group: {
        _id: "$createdBy",
        patients: { $push: "$$ROOT" },
      },
    },
  ]);

  res.json(data);
});

module.exports = router;
