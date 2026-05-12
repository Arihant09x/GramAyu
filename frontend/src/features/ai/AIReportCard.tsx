import React from "react";
import { Card } from "../../components/Card";
import { getRiskLevelColor } from "../../utils/formatting";
import type { AIReport } from "../../types";

interface AIReportCardProps {
  report: AIReport;
}

export const AIReportCard: React.FC<AIReportCardProps> = ({ report }) => {
  if (!report) {
    return (
      <Card title="AI Medical Report">
        <div className="text-center py-8 text-gray-600">
          No report available
        </div>
      </Card>
    );
  }

  const { quickResponse, fullReport } = report;

  return (
    <div className="space-y-4">
      {/* Quick Response */}
      <Card title="Diagnosis">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Disease</p>
              <p className="text-xl font-bold text-gray-900">
                {quickResponse.disease}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Confidence</p>
              <p className="text-xl font-bold text-gray-900">
                {quickResponse.confidence}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Risk Level</p>
              <p
                className={`text-lg font-bold px-3 py-1 rounded w-fit ${getRiskLevelColor(quickResponse.riskLevel)}`}
              >
                {quickResponse.riskLevel}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <p className="text-lg font-bold">
                {quickResponse.emergency ? "🚨 Emergency" : "✓ Stable"}
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-2">Explanation</p>
            <p className="text-gray-700 bg-gray-50 p-3 rounded">
              {quickResponse.explanation}
            </p>
          </div>
        </div>
      </Card>

      {/* Full Report */}
      <div className="grid grid-cols-2 gap-4">
        {/* Medicines */}
        <Card title="Medicines">
          <div className="space-y-2">
            {fullReport.medicines && fullReport.medicines.length > 0 ? (
              fullReport.medicines.map((medicine, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <p className="text-sm text-gray-700">{medicine}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-600">No medicines prescribed</p>
            )}
          </div>
        </Card>

        {/* Diet */}
        <Card title="Diet Recommendations">
          <div className="space-y-2">
            {fullReport.diet && fullReport.diet.length > 0 ? (
              fullReport.diet.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-green-600 font-bold">•</span>
                  <p className="text-sm text-gray-700">{item}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-600">No diet recommendations</p>
            )}
          </div>
        </Card>
      </div>

      {/* Advice */}
      <Card title="Advice">
        <div className="space-y-2">
          {fullReport.advice && fullReport.advice.length > 0 ? (
            fullReport.advice.map((advice, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-yellow-600 font-bold">•</span>
                <p className="text-sm text-gray-700">{advice}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-600">No additional advice</p>
          )}
        </div>
      </Card>

      {/* Follow-up Questions */}
      {fullReport.followUpQuestions &&
        fullReport.followUpQuestions.length > 0 && (
          <Card title="Follow-up Questions">
            <div className="space-y-2">
              {fullReport.followUpQuestions.map((question, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold">{idx + 1}.</span>
                  <p className="text-sm text-gray-700">{question}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
    </div>
  );
};
