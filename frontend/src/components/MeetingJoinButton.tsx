import React, { useState } from "react";
import { Video, Clock, User, MapPin } from "lucide-react";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { formatDate } from "../utils/formatting";

interface MeetingJoinButtonProps {
  meeting: {
    _id?: string;
    id?: string;
    jitsiUrl?: string;
    finalDate?: string;
    doctor?: { name: string; email?: string };
    patient?: { name: string };
    status?: string;
  };
  userRole?: "DOCTOR" | "OPERATOR" | "PATIENT";
}

export const MeetingJoinButton: React.FC<MeetingJoinButtonProps> = ({
  meeting,
  userRole = "PATIENT",
}) => {
  const [isJoining, setIsJoining] = useState(false);

  if (!meeting || !meeting.jitsiUrl) {
    return null;
  }

  const handleJoinMeeting = () => {
    try {
      setIsJoining(true);
      // Open Jitsi URL in new tab
      window.open(meeting.jitsiUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Error joining meeting:", error);
    } finally {
      setIsJoining(false);
    }
  };

  const meetingTime = meeting.finalDate ? new Date(meeting.finalDate) : null;
  const isUpcoming =
    meetingTime &&
    meetingTime > new Date() &&
    (meeting.status === "SCHEDULED" || meeting.status === "RESCHEDULED");

  return (
    <Card
      className={`border-2 ${isUpcoming ? "border-green-200" : "border-gray-200"}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Video size={20} className="text-green-600" />
            Teleconsultation
          </h3>

          <div className="mt-4 space-y-2">
            {meeting.finalDate && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Clock size={16} className="text-gray-400" />
                <span>
                  {formatDate(meeting.finalDate)} at{" "}
                  {new Date(meeting.finalDate).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}

            {meeting.doctor && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <User size={16} className="text-gray-400" />
                <span>{meeting.doctor.name}</span>
              </div>
            )}

            {meeting.jitsiUrl && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <MapPin size={16} className="text-gray-400" />
                <span className="text-blue-600 hover:underline cursor-pointer break-all">
                  {meeting.jitsiUrl}
                </span>
              </div>
            )}
          </div>

          {/* Status indicator */}
          <div className="mt-3">
            <span
              className={`text-xs font-medium px-3 py-1 rounded-full inline-block ${
                meeting.status === "SCHEDULED" ||
                meeting.status === "RESCHEDULED"
                  ? "bg-green-100 text-green-800"
                  : meeting.status === "PENDING"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-gray-100 text-gray-800"
              }`}
            >
              {meeting.status}
            </span>
          </div>
        </div>

        <Button
          onClick={handleJoinMeeting}
          disabled={!isUpcoming || isJoining}
          className="ml-4 flex items-center gap-2 whitespace-nowrap"
        >
          <Video size={16} />
          {isJoining ? "Joining..." : "Join Meeting"}
        </Button>
      </div>

      {!isUpcoming && meeting.status !== "PENDING" && (
        <div className="mt-4 text-sm text-gray-500 bg-gray-50 p-3 rounded">
          Meeting link will be available at the scheduled time.
        </div>
      )}
    </Card>
  );
};
