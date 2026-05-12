import React from "react";
import { Video, Clock, MapPin, User } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";
import { formatDate } from "../utils/formatting";
import { useTranslation } from "react-i18next";

type MeetingInfoProps = {
  meeting: {
    status?: string;
    proposedDate?: string;
    finalDate?: string;
    jitsiRoomId?: string;
    jitsiUrl?: string;
    doctor?: { name?: string };
  } | null;
};

export const MeetingInfo: React.FC<MeetingInfoProps> = ({ meeting }) => {
  const { t } = useTranslation();

  if (!meeting) return null;

  const status = meeting.status;

  const meetingTime = meeting.finalDate ? new Date(meeting.finalDate) : null;
  const isScheduled = status === "SCHEDULED" || status === "RESCHEDULED";

  const handleJoin = () => {
    if (!meeting?.jitsiUrl) return;
    window.open(meeting.jitsiUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Card className="border-2 border-blue-100">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Video size={20} className="text-blue-600" />
            {t("meeting.title")}
          </h3>

          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <span className="text-xs font-semibold text-gray-600">
                {t("meeting.meetingStatus")}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                {status || "-"}
              </span>
            </div>

            {meeting.proposedDate && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Clock size={16} className="text-gray-400" />
                <span>
                  {t("meeting.proposedDate")}:{" "}
                  {formatDate(meeting.proposedDate)}
                </span>
              </div>
            )}

            {meeting.finalDate && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Clock size={16} className="text-gray-400" />
                <span>
                  {t("meeting.finalDate")}: {formatDate(meeting.finalDate)}
                </span>
              </div>
            )}

            {meeting.doctor?.name && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <User size={16} className="text-gray-400" />
                <span>
                  {t("meeting.doctorName")}: {meeting.doctor.name}
                </span>
              </div>
            )}

            {meeting.jitsiRoomId && meeting.jitsiUrl && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <MapPin size={16} className="text-gray-400" />
                <span className="text-blue-600 hover:underline cursor-pointer break-all">
                  {t("meeting.meetingLink")}
                </span>
              </div>
            )}
          </div>

          {!isScheduled && (
            <p className="mt-3 text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded p-3">
              {t("meeting.pending")}
            </p>
          )}

          {isScheduled && meetingTime && meetingTime < new Date() && (
            <p className="mt-3 text-sm text-gray-500 bg-green-50 border border-green-200 rounded p-3">
              Meeting time reached.
            </p>
          )}
        </div>

        {meeting?.jitsiRoomId && meeting?.jitsiUrl && isScheduled && (
          <Button
            onClick={handleJoin}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <Video size={16} />
            {t("meeting.joinMeeting")}
          </Button>
        )}
      </div>
    </Card>
  );
};
