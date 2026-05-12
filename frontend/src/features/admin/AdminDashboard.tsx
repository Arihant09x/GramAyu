import React from "react";
import { MainLayout } from "../../layouts/MainLayout";
import { useQuery } from "@tanstack/react-query";
import { dashboardAPI } from "../../api/dashboard";
import { Loader } from "../../components/Loader";
import {
  Users,
  AlertCircle,
  TrendingUp,
  Activity,
  BarChart3,
} from "lucide-react";
import { StatCard, AlertCard } from "../../components/DashboardStatCard";
import {
  BarChartComponent,
  LineChartComponent,
  PieChartComponent,
} from "../../components/DashboardCharts";
import type { DashboardStats } from "../../api/dashboard";

export const AdminDashboard: React.FC = () => {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const response = await dashboardAPI.getAdminStats();
      return response.data.data as DashboardStats;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <MainLayout>
        <Loader fullScreen text="Loading dashboard..." />
      </MainLayout>
    );
  }

  const overview = dashboardData?.overview || {};
  const userBreakdown = dashboardData?.userBreakdown || {};
  const patientStats = dashboardData?.patientStats || {};
  const performance = dashboardData?.performance || {};
  const trends = dashboardData?.trends || {};
  const systemHealth = dashboardData?.systemHealth || {};
  const recentPatients = dashboardData?.recentPatients || [];

  // Prepare chart data
  const topDiseases =
    patientStats.topDiseases?.map((d: { disease: string; count: number }) => ({
      name: d.disease,
      value: d.count,
    })) || [];

  const riskDistribData = [
    { name: "Low", value: patientStats.riskDistribution?.low || 0 },
    { name: "Medium", value: patientStats.riskDistribution?.medium || 0 },
    { name: "High", value: patientStats.riskDistribution?.high || 0 },
  ];

  const genderDistribData = [
    { name: "Male", value: patientStats.genderDistribution?.male || 0 },
    { name: "Female", value: patientStats.genderDistribution?.female || 0 },
    { name: "Other", value: patientStats.genderDistribution?.other || 0 },
  ];

  const ageGroupsData = [
    { name: "0-18", value: patientStats.ageGroups?.["0-18"] || 0 },
    { name: "18-35", value: patientStats.ageGroups?.["18-35"] || 0 },
    { name: "35-50", value: patientStats.ageGroups?.["35-50"] || 0 },
    { name: "50+", value: patientStats.ageGroups?.["50+"] || 0 },
  ];

  const monthlyTrendData = trends.monthlyRegistrations || [];

  return (
    <MainLayout>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              System Admin Dashboard
            </h1>
            <p className="text-gray-600">
              Complete system overview and management
            </p>
          </div>

          {/* Alert Cards */}
          {overview.emergencyPatients > 0 && (
            <div className="mb-6">
              <AlertCard
                title="🚨 Critical Alerts"
                message={`${overview.emergencyPatients} emergency case(s) in the system`}
                type="error"
              />
            </div>
          )}

          {overview.unassignedPatients > 0 && (
            <div className="mb-6">
              <AlertCard
                title="⚠️ Unassigned Patients"
                message={`${overview.unassignedPatients} patient(s) waiting for doctor assignment`}
                type="warning"
              />
            </div>
          )}

          {/* Main Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <StatCard
              title="Total Patients"
              value={overview.totalPatients || 0}
              color="blue"
              icon={<Users size={24} />}
            />
            <StatCard
              title="Active Users"
              value={overview.activeUsers || 0}
              color="green"
              icon={<Activity size={24} />}
            />
            <StatCard
              title="New Cases"
              value={overview.newPatients || 0}
              color="purple"
              icon={<AlertCircle size={24} />}
            />
            <StatCard
              title="In Progress"
              value={overview.inProgressPatients || 0}
              color="orange"
              icon={<TrendingUp size={24} />}
            />
            <StatCard
              title="System Uptime"
              value={`${systemHealth.systemUptime}%`}
              color="green"
              icon={<BarChart3 size={24} />}
            />
          </div>

          {/* User Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Admins
              </p>
              <p className="text-2xl font-bold text-red-600">
                {userBreakdown.admins || 0}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Doctors
              </p>
              <p className="text-2xl font-bold text-purple-600">
                {userBreakdown.doctors || 0}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Operators
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {userBreakdown.operators || 0}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs font-semibold text-gray-600 uppercase mb-2">
                Avg Response
              </p>
              <p className="text-2xl font-bold text-gray-600">
                {systemHealth.avgResponseTime}ms
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Disease Distribution */}
            <PieChartComponent
              data={topDiseases}
              title="Top Diseases (Top 8)"
              height={350}
            />

            {/* Risk Distribution */}
            <PieChartComponent
              data={riskDistribData}
              title="Patient Risk Distribution"
              height={350}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Age Distribution */}
            <BarChartComponent
              data={ageGroupsData}
              xKey="name"
              yKeys={["value"]}
              title="Patient Age Groups"
              height={300}
            />

            {/* Gender Distribution */}
            <BarChartComponent
              data={genderDistribData}
              xKey="name"
              yKeys={["value"]}
              title="Gender Distribution"
              height={300}
            />
          </div>

          {/* Monthly Trend */}
          {monthlyTrendData.length > 0 && (
            <div className="mb-8">
              <LineChartComponent
                data={monthlyTrendData}
                xKey="month"
                yKeys={["registrations"]}
                title="Patient Registrations Trend (6 Months)"
                height={300}
              />
            </div>
          )}

          {/* Doctor Performance Table */}
          {performance.doctorWorkload &&
            performance.doctorWorkload.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">
                  Doctor Performance
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Doctor Name
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Total Patients
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Completed
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Emergency Cases
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Efficiency
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {performance.doctorWorkload.map(
                        (doc: Record<string, any>) => (
                          <tr
                            key={doc.doctorId}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-3 px-4 font-medium text-gray-900">
                              {doc.doctorName}
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {doc.totalPatients}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                {doc.completedTreatments}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {doc.emergencyCases}
                            </td>
                            <td className="py-3 px-4">
                              <div className="w-32 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{
                                    width: `${doc.totalPatients > 0 ? (doc.completedTreatments / doc.totalPatients) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          {/* Operator Performance Table */}
          {performance.operatorPerformance &&
            performance.operatorPerformance.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">
                  Operator Performance
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Operator Name
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Patients Registered
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Assigned to Doctor
                        </th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">
                          Assignment Rate
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {performance.operatorPerformance.map(
                        (op: Record<string, any>) => (
                          <tr
                            key={op.operatorId}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-3 px-4 font-medium text-gray-900">
                              {op.operatorName}
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {op.patientsRegistered}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                {op.assignedToDoctor}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="w-32 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-green-600 h-2 rounded-full"
                                  style={{
                                    width: `${op.patientsRegistered > 0 ? (op.assignedToDoctor / op.patientsRegistered) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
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
                      Disease
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Risk
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Doctor
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map((patient: Record<string, any>) => (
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
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            patient.aiAnalysis?.riskLevel === "HIGH"
                              ? "bg-red-100 text-red-800"
                              : patient.aiAnalysis?.riskLevel === "MEDIUM"
                                ? "bg-orange-100 text-orange-800"
                                : "bg-green-100 text-green-800"
                          }`}
                        >
                          {patient.aiAnalysis?.riskLevel || "-"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {patient.assignedDoctor?.name || "Unassigned"}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(patient.createdAt).toLocaleDateString()}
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
