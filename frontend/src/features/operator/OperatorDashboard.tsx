import React from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardAPI } from "../../api/dashboard";
import { Loader } from "../../components/Loader";
import {
  Users,
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { MainLayout } from "../../layouts/MainLayout";
import { StatCard, AlertCard } from "../../components/DashboardStatCard";
import {
  LineChartComponent,
  PieChartComponent,
} from "../../components/DashboardCharts";
import type { DashboardStats } from "../../api/dashboard";

export const OperatorDashboard: React.FC = () => {
  const { data: dashboardData, isLoading: statsLoading } = useQuery({
    queryKey: ["operator-dashboard"],
    queryFn: async () => {
      const response = await dashboardAPI.getOperatorStats();
      return response.data.data as DashboardStats;
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  if (statsLoading) {
    return (
      <MainLayout>
        <Loader fullScreen text="Loading dashboard..." />
      </MainLayout>
    );
  }

  const stats = dashboardData?.overview || {};
  const recentPatients = dashboardData?.recentPatients || [];
  const distributions = dashboardData?.distributions || {};
  const trends = dashboardData?.trends || {};

  // Prepare chart data
  const diseaseChartData =
    distributions?.topDiseases?.map((d: any) => ({
      name: d.disease,
      value: d.count,
    })) || [];

  const riskChartData = [
    { name: "Low Risk", value: distributions?.riskDistribution?.low || 0 },
    {
      name: "Medium Risk",
      value: distributions?.riskDistribution?.medium || 0,
    },
    { name: "High Risk", value: distributions?.riskDistribution?.high || 0 },
  ];

  const genderChartData = [
    { name: "Male", value: distributions?.genderDistribution?.male || 0 },
    { name: "Female", value: distributions?.genderDistribution?.female || 0 },
    { name: "Other", value: distributions?.genderDistribution?.other || 0 },
  ];

  // Check if any meaningful data exists
  const hasGenderData = genderChartData.some((item) => item.value > 0);
  const hasDiseaseData = diseaseChartData.length > 0;
  const hasRiskData = riskChartData.some((item) => item.value > 0);
  const hasTempTrend =
    trends?.temperatureTrend && trends.temperatureTrend.length > 0;

  return (
    <MainLayout>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Operator Dashboard
            </h1>
            <p className="text-gray-600">
              Patient registration and vital monitoring
            </p>
          </div>

          {/* Emergency Alert */}
          {stats.emergencyPatients > 0 && (
            <div className="mb-6">
              <AlertCard
                title="⚠️ Emergency Cases"
                message={`You have ${stats.emergencyPatients} emergency case(s) that require immediate attention`}
                type="warning"
              />
            </div>
          )}

          {/* Key Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <StatCard
              title="Total Patients"
              value={stats.totalPatients || 0}
              color="blue"
              icon={<Users size={24} />}
            />
            <StatCard
              title="New Cases"
              value={stats.newPatients || 0}
              color="purple"
              icon={<AlertCircle size={24} />}
            />
            <StatCard
              title="In Progress"
              value={stats.inProgressPatients || 0}
              color="orange"
              icon={<Clock size={24} />}
            />
            <StatCard
              title="Completed"
              value={stats.completedPatients || 0}
              color="green"
              icon={<CheckCircle2 size={24} />}
            />
            <StatCard
              title="Avg AI Confidence"
              value={`${stats.avgConfidence}%`}
              color="blue"
              icon={<TrendingUp size={24} />}
            />
          </div>

          {/* Disease & Risk Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Disease Distribution */}
            {hasDiseaseData ? (
              <PieChartComponent
                data={diseaseChartData}
                title="Top Diseases Registered"
                height={350}
              />
            ) : (
              <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
                <BarChart3 size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No disease data available</p>
                <p className="text-sm text-gray-400 mt-1">
                  Start adding patients to see distribution
                </p>
              </div>
            )}

            {/* Risk Distribution */}
            {hasRiskData ? (
              <PieChartComponent
                data={riskChartData}
                title="Patient Risk Distribution"
                height={350}
              />
            ) : (
              <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
                <BarChart3 size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No risk data available</p>
                <p className="text-sm text-gray-400 mt-1">
                  Risk levels will appear after AI analysis
                </p>
              </div>
            )}
          </div>

          {/* Second row: Gender (only if data exists) and Temperature Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Gender Distribution – only show when there is actual data */}
            {hasGenderData && (
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">
                  Gender Distribution
                </h3>
                <PieChartComponent data={genderChartData} height={300} />
              </div>
            )}

            {/* Temperature Trend */}
            {hasTempTrend ? (
              <LineChartComponent
                data={trends.temperatureTrend.slice(-10)}
                xKey="date"
                yKeys={["value"]}
                title="Temperature Trend (Last 10)"
                height={300}
              />
            ) : (
              <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
                <TrendingUp size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No temperature data available</p>
                <p className="text-sm text-gray-400 mt-1">
                  Temperature trends will appear after vitals are recorded
                </p>
              </div>
            )}
          </div>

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
                      Risk Level
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Doctor
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Created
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
            {recentPatients.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No patients registered yet
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default OperatorDashboard;
