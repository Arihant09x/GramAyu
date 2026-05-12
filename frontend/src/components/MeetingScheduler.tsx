import React, { useState } from "react";
import { Calendar, Clock, Send, X } from "lucide-react";
import { meetingAPI } from "../api/meeting";
import { showToast } from "../utils/toastConfig";
import { Button } from "../components/Button";
import { Card } from "../components/Card";

interface MeetingSchedulerProps {
  patientId: string;
  doctorId: string;
  onProposalSuccess?: () => void;
}

export const MeetingScheduler: React.FC<MeetingSchedulerProps> = ({
  patientId,
  doctorId,
  onProposalSuccess,
}) => {
  void doctorId;

  const [isOpen, setIsOpen] = useState(false);
  const [proposedDate, setProposedDate] = useState("");
  const [proposedTime, setProposedTime] = useState("10:00");
  const [isLoading, setIsLoading] = useState(false);

  const handlePropose = async () => {
    if (!proposedDate || !proposedTime) {
      showToast("Please select both date and time", "warning");
      return;
    }

    try {
      setIsLoading(true);
      const dateTimeString = `${proposedDate}T${proposedTime}:00`;

      const response = await meetingAPI.propose(patientId, dateTimeString);

      if (response.success) {
        showToast("Meeting request sent to doctor!", "success");
        setIsOpen(false);
        setProposedDate("");
        setProposedTime("10:00");

        if (onProposalSuccess) {
          onProposalSuccess();
        }
      } else {
        showToast(response.error || "Failed to propose meeting", "error");
      }
    } catch (error) {
      console.error("Error proposing meeting:", error);
      showToast("Error proposing meeting", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Get minimum date (today + 1 day)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateString = minDate.toISOString().split("T")[0];

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2"
      >
        <Calendar size={18} />
        Propose Meeting
      </Button>
    );
  }

  return (
    <Card className="border-2 border-blue-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Calendar size={20} className="text-blue-600" />
          Schedule Teleconsultation
        </h3>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-400 hover:text-gray-600"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Proposed Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={proposedDate}
            onChange={(e) => setProposedDate(e.target.value)}
            min={minDateString}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Proposed Time <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-gray-400" />
            <input
              type="time"
              value={proposedTime}
              onChange={(e) => setProposedTime(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-sm text-blue-800">
            ℹ️ The doctor will receive your meeting request and can accept or
            suggest a different time.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            onClick={handlePropose}
            isLoading={isLoading}
            disabled={!proposedDate || !proposedTime}
            className="flex-1 flex items-center justify-center gap-2"
          >
            <Send size={18} />
            {isLoading ? "Sending..." : "Send Request"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setIsOpen(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
        </div>
      </div>
    </Card>
  );
};
