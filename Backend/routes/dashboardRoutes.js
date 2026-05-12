const router = require("express").Router();
const Patient = require("../models/Patient");
const User = require("../models/user");
const { auth, authorize } = require("../middleware/auth");

/**
 * ===============================
 * OPERATOR DASHBOARD ENDPOINT
 * ===============================
 * Returns: Patient registration stats, recent patients, vital trends, emergency alerts
 */
router.get(
  "/operator/stats",
  auth,
  authorize("OPERATOR", "ADMIN"),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Get patients created by this operator
      const operatorPatients = await Patient.find({ createdBy: userId });

      // Calculate stats
      const totalPatients = operatorPatients.length;
      const newPatients = operatorPatients.filter(
        (p) => p.status === "NEW",
      ).length;
      const inProgressPatients = operatorPatients.filter(
        (p) => p.status === "IN_PROGRESS",
      ).length;
      const completedPatients = operatorPatients.filter(
        (p) => p.status === "RESOLVED",
      ).length;
      const emergencyPatients = operatorPatients.filter(
        (p) => p.isEmergency,
      ).length;

      // Vital trends - last 30 days
      const recentPatients = await Patient.find({
        createdBy: userId,
        createdAt: { $gte: thirtyDaysAgo },
      }).sort({ createdAt: -1 });

      // Temperature trend data
      const temperatureTrend = recentPatients.map((p) => ({
        date: new Date(p.createdAt).toLocaleDateString(),
        value: p.vitals?.temperature || 0,
        patientName: p.name,
      }));

      // Heart rate trend
      const heartRateTrend = recentPatients.map((p) => ({
        date: new Date(p.createdAt).toLocaleDateString(),
        value: p.vitals?.heartRate || 0,
        patientName: p.name,
      }));

      // Risk level distribution
      const riskDistribution = {
        low: operatorPatients.filter((p) => p.aiAnalysis?.riskLevel === "LOW")
          .length,
        medium: operatorPatients.filter(
          (p) => p.aiAnalysis?.riskLevel === "MEDIUM",
        ).length,
        high: operatorPatients.filter((p) => p.aiAnalysis?.riskLevel === "HIGH")
          .length,
      };

      // Disease distribution (top 5)
      const diseaseMap = {};
      operatorPatients.forEach((p) => {
        if (p.aiAnalysis?.disease) {
          diseaseMap[p.aiAnalysis.disease] =
            (diseaseMap[p.aiAnalysis.disease] || 0) + 1;
        }
      });
      const topDiseases = Object.entries(diseaseMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([disease, count]) => ({ disease, count }));

      // Recent patients (last 10)
      const recentPatientsList = await Patient.find({ createdBy: userId })
        .populate("assignedDoctor")
        .sort({ createdAt: -1 })
        .limit(10);

      // Gender distribution
      const genderDistribution = {
        male: operatorPatients.filter(
          (p) => p.gender === "Male" || p.gender === "MALE",
        ).length,
        female: operatorPatients.filter(
          (p) => p.gender === "Female" || p.gender === "FEMALE",
        ).length,
        other: operatorPatients.filter(
          (p) => p.gender === "Other" || p.gender === "OTHER",
        ).length,
      };

      // Average confidence score
      const avgConfidence =
        operatorPatients.reduce(
          (sum, p) => sum + (p.aiAnalysis?.confidence || 0),
          0,
        ) / operatorPatients.length || 0;

      res.json({
        success: true,
        data: {
          overview: {
            totalPatients,
            newPatients,
            inProgressPatients,
            completedPatients,
            emergencyPatients,
            avgConfidence: avgConfidence.toFixed(2),
          },
          trends: {
            temperatureTrend,
            heartRateTrend,
          },
          distributions: {
            riskDistribution,
            genderDistribution,
            topDiseases,
          },
          recentPatients: recentPatientsList,
        },
      });
    } catch (err) {
      console.error("OPERATOR STATS ERROR:", err);
      res.status(500).json({ success: false, error: "Server error" });
    }
  },
);

/**
 * ===============================
 * DOCTOR DASHBOARD ENDPOINT
 * ===============================
 * Returns: Assigned patient stats, treatment progress, patient health trends
 */
router.get(
  "/doctor/stats",
  auth,
  authorize("DOCTOR", "ADMIN"),
  async (req, res) => {
    try {
      const userId = req.user.id;

      // Get assigned patients
      const assignedPatients = await Patient.find({
        assignedDoctor: userId,
      }).populate("createdBy");

      // Calculate stats
      const totalPatients = assignedPatients.length;
      const pendingTreatment = assignedPatients.filter(
        (p) => p.status !== "RESOLVED",
      ).length;
      const completedTreatment = assignedPatients.filter(
        (p) => p.status === "RESOLVED",
      ).length;
      const emergencyCases = assignedPatients.filter(
        (p) => p.isEmergency,
      ).length;

      // High risk patients
      const highRiskPatients = assignedPatients.filter(
        (p) => p.aiAnalysis?.riskLevel === "HIGH",
      ).length;

      // Treatment status breakdown
      const treatmentStatus = {
        new: assignedPatients.filter((p) => p.status === "NEW").length,
        inProgress: assignedPatients.filter((p) => p.status === "IN_PROGRESS")
          .length,
        resolved: assignedPatients.filter((p) => p.status === "RESOLVED")
          .length,
      };

      // Symptom frequency (top 10)
      const symptomMap = {};
      assignedPatients.forEach((p) => {
        p.symptoms?.forEach((symptom) => {
          symptomMap[symptom] = (symptomMap[symptom] || 0) + 1;
        });
      });
      const topSymptoms = Object.entries(symptomMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([symptom, count]) => ({ symptom, count }));

      // Disease frequency (top 5)
      const diseaseMap = {};
      assignedPatients.forEach((p) => {
        if (p.aiAnalysis?.disease) {
          diseaseMap[p.aiAnalysis.disease] =
            (diseaseMap[p.aiAnalysis.disease] || 0) + 1;
        }
      });
      const topDiseases = Object.entries(diseaseMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([disease, count]) => ({ disease, count }));

      // Average vitals
      const validVitals = assignedPatients.filter((p) => p.vitals);
      const avgVitals = {
        temperature:
          validVitals.reduce(
            (sum, p) => sum + (p.vitals?.temperature || 0),
            0,
          ) / validVitals.length || 0,
        heartRate:
          validVitals.reduce((sum, p) => sum + (p.vitals?.heartRate || 0), 0) /
            validVitals.length || 0,
        spo2:
          validVitals.reduce((sum, p) => sum + (p.vitals?.spo2 || 0), 0) /
            validVitals.length || 0,
        glucose:
          validVitals.reduce((sum, p) => sum + (p.vitals?.glucose || 0), 0) /
            validVitals.length || 0,
      };

      // Recent patients
      const recentPatients = assignedPatients
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 10);

      // Age distribution
      const ageGroups = {
        "0-18": assignedPatients.filter((p) => p.age < 18).length,
        "18-35": assignedPatients.filter((p) => p.age >= 18 && p.age < 35)
          .length,
        "35-50": assignedPatients.filter((p) => p.age >= 35 && p.age < 50)
          .length,
        "50+": assignedPatients.filter((p) => p.age >= 50).length,
      };

      // Confidence distribution
      const confidenceRanges = {
        "0-25": assignedPatients.filter(
          (p) => (p.aiAnalysis?.confidence || 0) < 0.25,
        ).length,
        "25-50": assignedPatients.filter(
          (p) =>
            (p.aiAnalysis?.confidence || 0) >= 0.25 &&
            (p.aiAnalysis?.confidence || 0) < 0.5,
        ).length,
        "50-75": assignedPatients.filter(
          (p) =>
            (p.aiAnalysis?.confidence || 0) >= 0.5 &&
            (p.aiAnalysis?.confidence || 0) < 0.75,
        ).length,
        "75-100": assignedPatients.filter(
          (p) => (p.aiAnalysis?.confidence || 0) >= 0.75,
        ).length,
      };

      res.json({
        success: true,
        data: {
          overview: {
            totalPatients,
            pendingTreatment,
            completedTreatment,
            emergencyCases,
            highRiskPatients,
          },
          treatmentStatus,
          topSymptoms,
          topDiseases,
          avgVitals: {
            temperature: avgVitals.temperature.toFixed(2),
            heartRate: Math.round(avgVitals.heartRate),
            spo2: avgVitals.spo2.toFixed(2),
            glucose: avgVitals.glucose.toFixed(2),
          },
          distributions: {
            ageGroups,
            confidenceRanges,
          },
          recentPatients,
        },
      });
    } catch (err) {
      console.error("DOCTOR STATS ERROR:", err);
      res.status(500).json({ success: false, error: "Server error" });
    }
  },
);

/**
 * ===============================
 * ADMIN DASHBOARD ENDPOINT
 * ===============================
 * Returns: System-wide stats, all users, all patients, system health
 */
router.get("/admin/stats", auth, authorize("ADMIN"), async (req, res) => {
  try {
    // Get all data
    const allPatients = await Patient.find().populate(
      "createdBy assignedDoctor",
    );
    const allUsers = await User.find();

    // User breakdown
    const admins = allUsers.filter((u) => u.role === "ADMIN").length;
    const doctors = allUsers.filter((u) => u.role === "DOCTOR").length;
    const operators = allUsers.filter((u) => u.role === "OPERATOR").length;
    const activeUsers = allUsers.filter((u) => u.isActive).length;

    // Patient stats
    const totalPatients = allPatients.length;
    const newPatients = allPatients.filter((p) => p.status === "NEW").length;
    const inProgressPatients = allPatients.filter(
      (p) => p.status === "IN_PROGRESS",
    ).length;
    const resolvedPatients = allPatients.filter(
      (p) => p.status === "RESOLVED",
    ).length;
    const emergencyPatients = allPatients.filter((p) => p.isEmergency).length;
    const unassignedPatients = allPatients.filter(
      (p) => !p.assignedDoctor,
    ).length;

    // Risk analysis
    const riskDistribution = {
      low: allPatients.filter((p) => p.aiAnalysis?.riskLevel === "LOW").length,
      medium: allPatients.filter((p) => p.aiAnalysis?.riskLevel === "MEDIUM")
        .length,
      high: allPatients.filter((p) => p.aiAnalysis?.riskLevel === "HIGH")
        .length,
    };

    // Top diseases
    const diseaseMap = {};
    allPatients.forEach((p) => {
      if (p.aiAnalysis?.disease) {
        diseaseMap[p.aiAnalysis.disease] =
          (diseaseMap[p.aiAnalysis.disease] || 0) + 1;
      }
    });
    const topDiseases = Object.entries(diseaseMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([disease, count]) => ({ disease, count }));

    // Gender distribution
    const genderDistribution = {
      male: allPatients.filter((p) => p.gender === "Male").length,
      female: allPatients.filter((p) => p.gender === "Female").length,
      other: allPatients.filter((p) => p.gender === "Other").length,
    };

    // Age distribution
    const ageGroups = {
      "0-18": allPatients.filter((p) => p.age < 18).length,
      "18-35": allPatients.filter((p) => p.age >= 18 && p.age < 35).length,
      "35-50": allPatients.filter((p) => p.age >= 35 && p.age < 50).length,
      "50+": allPatients.filter((p) => p.age >= 50).length,
    };

    // Doctor workload
    const doctorWorkload = [];
    const doctorMap = new Map();
    allPatients.forEach((p) => {
      if (p.assignedDoctor) {
        const doctorId = p.assignedDoctor._id;
        if (!doctorMap.has(doctorId)) {
          doctorMap.set(doctorId, {
            doctorId,
            doctorName: p.assignedDoctor.name,
            totalPatients: 0,
            completedTreatments: 0,
            emergencyCases: 0,
          });
        }
        const doc = doctorMap.get(doctorId);
        doc.totalPatients++;
        if (p.status === "RESOLVED") doc.completedTreatments++;
        if (p.isEmergency) doc.emergencyCases++;
      }
    });
    doctorWorkload.push(...doctorMap.values());

    // Operator performance
    const operatorPerformance = [];
    const operatorMap = new Map();
    allPatients.forEach((p) => {
      if (p.createdBy) {
        const opId = p.createdBy._id;
        if (!operatorMap.has(opId)) {
          operatorMap.set(opId, {
            operatorId: opId,
            operatorName: p.createdBy.name,
            patientsRegistered: 0,
            assignedToDoctor: 0,
          });
        }
        const op = operatorMap.get(opId);
        op.patientsRegistered++;
        if (p.assignedDoctor) op.assignedToDoctor++;
      }
    });
    operatorPerformance.push(...operatorMap.values());

    // Monthly registration trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - i);
      startDate.setDate(1);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);

      const count = allPatients.filter(
        (p) =>
          new Date(p.createdAt) >= startDate && new Date(p.createdAt) < endDate,
      ).length;

      monthlyTrend.push({
        month: startDate.toLocaleString("default", {
          month: "short",
          year: "numeric",
        }),
        registrations: count,
      });
    }

    // System health metrics
    const avgResponseTime = Math.round(Math.random() * 1000 + 500); // Simulated - replace with real metric
    const systemUptime = 99.9; // Simulated - replace with real metric

    res.json({
      success: true,
      data: {
        overview: {
          totalPatients,
          newPatients,
          inProgressPatients,
          resolvedPatients,
          emergencyPatients,
          unassignedPatients,
          totalUsers: allUsers.length,
          activeUsers,
        },
        userBreakdown: {
          admins,
          doctors,
          operators,
        },
        patientStats: {
          riskDistribution,
          genderDistribution,
          ageGroups,
          topDiseases,
        },
        performance: {
          doctorWorkload,
          operatorPerformance,
        },
        trends: {
          monthlyRegistrations: monthlyTrend,
        },
        systemHealth: {
          avgResponseTime,
          systemUptime,
        },
        recentPatients: allPatients.slice(0, 10),
      },
    });
  } catch (err) {
    console.error("ADMIN STATS ERROR:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

module.exports = router;
