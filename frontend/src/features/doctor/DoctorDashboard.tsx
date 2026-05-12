import React from "react";
import { MainLayout } from "../../layouts/MainLayout";
import { useQuery } from "@tanstack/react-query";
import { dashboardAPI } from "../../api/dashboard";
import { meetingAPI } from "../../api/meeting";
import { Loader } from "../../components/Loader";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import {
  Users,
  AlertCircle,
  CheckCircle2,
  Zap,
  TrendingUp,
  Video,
  Calendar,
  Clock,
} from "lucide-react";
import { StatCard, AlertCard } from "../../components/DashboardStatCard";
import {
  BarChartComponent,
  PieChartComponent,
} from "../../components/DashboardCharts";
import type { DashboardStats } from "../../api/dashboard";
import { useAuthStore } from "../../store/authStore";
import { showToast } from "../../utils/toastConfig";

export const DoctorDashboard: React.FC = () => {
  const { user } = useAuthStore();

  // Fetch dashboard stats
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["doctor-dashboard"],
    queryFn: async () => {
      const response = await dashboardAPI.getDoctorStats();
      return response.data.data as DashboardStats;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });

  // Fetch pending meetings
  const { data: meetingsData, isLoading: meetingsLoading } = useQuery({
    queryKey: ["doctor-pending-meetings", user?.id],
    queryFn: async () => {
      if (!user?.id) return { meetings: [] };
      const response = await meetingAPI.getDoctorPending(user.id, "PENDING");
      return response;
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <MainLayout>
        <Loader fullScreen text="Loading dashboard..." />
      </MainLayout>
    );
  }

  const stats = dashboardData?.overview || {};
  const recentPatients = dashboardData?.recentPatients || [];
  const topSymptoms = dashboardData?.topSymptoms || [];
  const topDiseases = dashboardData?.topDiseases || [];
  const treatmentStatus = dashboardData?.treatmentStatus || {};
  const avgVitals = dashboardData?.avgVitals || {};
  const distributions = dashboardData?.distributions || {};

  // Prepare chart data
  const symptomsChartData = topSymptoms.map(
    (s: { symptom: string; count: number }) => ({
      name: s.symptom,
      value: s.count,
    }),
  );

  const diseasesChartData = topDiseases.map(
    (d: { disease: string; count: number }) => ({
      name: d.disease,
      value: d.count,
    }),
  );

  const treatmentChartData = [
    { name: "New", value: treatmentStatus.new || 0 },
    { name: "In Progress", value: treatmentStatus.inProgress || 0 },
    { name: "Resolved", value: treatmentStatus.resolved || 0 },
  ];

  const ageGroupsData = [
    { name: "0-18", value: distributions.ageGroups?.["0-18"] || 0 },
    { name: "18-35", value: distributions.ageGroups?.["18-35"] || 0 },
    { name: "35-50", value: distributions.ageGroups?.["35-50"] || 0 },
    { name: "50+", value: distributions.ageGroups?.["50+"] || 0 },
  ];

  return (
    <MainLayout>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Doctor Dashboard
            </h1>
            <p className="text-gray-600">
              Patient treatment and clinical analysis
            </p>
          </div>

          {/* Alert Cards */}
          {stats.highRiskPatients > 0 && (
            <div className="mb-6">
              <AlertCard
                title="⚠️ High Risk Patients"
                message={`You have ${stats.highRiskPatients} high-risk patient(s) requiring close monitoring`}
                type="warning"
              />
            </div>
          )}

          {stats.emergencyCases > 0 && (
            <div className="mb-6">
              <AlertCard
                title="🚨 Emergency Cases"
                message={`${stats.emergencyCases} emergency case(s) need immediate attention`}
                type="error"
              />
            </div>
          )}

          {/* Key Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <StatCard
              title="Assigned Patients"
              value={stats.totalPatients || 0}
              color="blue"
              icon={<Users size={24} />}
            />
            <StatCard
              title="Pending Treatment"
              value={stats.pendingTreatment || 0}
              color="red"
              icon={<AlertCircle size={24} />}
            />
            <StatCard
              title="Completed"
              value={stats.completedTreatment || 0}
              color="green"
              icon={<CheckCircle2 size={24} />}
            />
            <StatCard
              title="Emergency Cases"
              value={stats.emergencyCases || 0}
              color="orange"
              icon={<Zap size={24} />}
            />
            <StatCard
              title="High Risk"
              value={stats.highRiskPatients || 0}
              color="red"
              icon={<TrendingUp size={24} />}
            />
          </div>

          {/* Vital Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Avg Temperature
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {avgVitals.temperature}°C
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Avg Heart Rate
              </p>
              <p className="text-2xl font-bold text-red-600">
                {avgVitals.heartRate} bpm
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Avg SpO2
              </p>
              <p className="text-2xl font-bold text-green-600">
                {avgVitals.spo2}%
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Avg Glucose
              </p>
              <p className="text-2xl font-bold text-amber-600">
                {avgVitals.glucose} mg/dL
              </p>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Treatment Status */}
            <PieChartComponent
              data={treatmentChartData}
              title="Treatment Status Overview"
              height={350}
            />

            {/* Top Diseases */}
            <PieChartComponent
              data={diseasesChartData}
              title="Top Diagnosed Diseases"
              height={350}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Age Distribution */}
            <BarChartComponent
              data={ageGroupsData}
              xKey="name"
              yKeys={["value"]}
              title="Patient Age Distribution"
              height={300}
            />

            {/* Top Symptoms */}
            {symptomsChartData.length > 0 && (
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">
                  Top Symptoms (Top 5)
                </h3>
                <div className="space-y-3">
                  {symptomsChartData
                    .slice(0, 5)
                    .map(
                      (
                        symptom: { name: string; value: number },
                        idx: number,
                      ) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between"
                        >
                          <span className="text-sm text-gray-700">
                            {symptom.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="w-48 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{
                                  width: `${(symptom.value / Math.max(...symptomsChartData.map((s: { name: string; value: number }) => s.value))) * 100}%`,
                                }}
                              />
                            </div>
                            <span className="text-sm font-semibold text-gray-900 w-8">
                              {symptom.value}
                            </span>
                          </div>
                        </div>
                      ),
                    )}
                </div>
              </div>
            )}
          </div>

          {/* Pending Meeting Requests */}
          {!meetingsLoading && (meetingsData?.meetings || []).length > 0 && (
            <Card className="mb-8 bg-blue-50 border-blue-200">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-blue-200">
                <Video size={20} className="text-blue-600" />
                <h2 className="text-lg font-semibold text-blue-900">
                  Pending Meeting Requests (
                  {(meetingsData?.meetings || []).length})
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(meetingsData?.meetings || []).map((meeting: any) => (
                  <div
                    key={meeting._id}
                    className="bg-white p-4 rounded-lg border border-blue-200"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {meeting.patient?.name || "Unknown Patient"}
                        </p>
                        <p className="text-sm text-gray-600">
                          {meeting.patient?.phone}
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800">
                        PENDING
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-700 mb-4">
                      <Calendar size={16} className="text-gray-400" />
                      <span>
                        {new Date(meeting.proposedDate).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={async () => {
                          try {
                            const response = await meetingAPI.accept(
                              meeting._id,
                            );
                            if (response.success) {
                              showToast(
                                "Meeting accepted! Jitsi room created.",
                                "success",
                              );
                              // Open Jitsi URL
                              if (response.meeting?.jitsiUrl) {
                                window.open(
                                  response.meeting.jitsiUrl,
                                  "_blank",
                                  "noopener,noreferrer",
                                );
                              }
                              // Refresh meetings
                              // queryClient.invalidateQueries({ queryKey: ["doctor-pending-meetings"] });
                            }
                          } catch (error) {
                            showToast("Failed to accept meeting", "error");
                          }
                        }}
                        className="flex-1 flex items-center justify-center gap-2"
                        size="sm"
                      >
                        <CheckCircle2 size={16} />
                        Accept
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          const newDate = prompt(
                            "Enter new date (YYYY-MM-DD HH:MM):",
                          );
                          if (newDate) {
                            meetingAPI
                              .reschedule(meeting._id, newDate)
                              .then((response) => {
                                if (response.success) {
                                  showToast("Meeting rescheduled", "success");
                                  // Refresh meetings
                                  // queryClient.invalidateQueries({ queryKey: ["doctor-pending-meetings"] });
                                }
                              })
                              .catch(() => {
                                showToast(
                                  "Failed to reschedule meeting",
                                  "error",
                                );
                              });
                          }
                        }}
                      >
                        Reschedule
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Recent Patients Table */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">
              Recent Patients
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Name
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Age
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Diagnosis
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Last Updated
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map((patient: any) => (
                    <tr
                      key={patient._id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-3 px-4 font-medium text-gray-900">
                        {patient.name}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{patient.age}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            patient.status === "NEW"
                              ? "bg-blue-100 text-blue-800"
                              : patient.status === "IN_PROGRESS"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-green-100 text-green-800"
                          }`}
                        >
                          {patient.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {patient.aiAnalysis?.disease || "-"}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(patient.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <a
                          href={`/doctor/patient/${patient._id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                        >
                          View
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};
