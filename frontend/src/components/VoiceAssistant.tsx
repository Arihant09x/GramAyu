import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Mic,
  Volume2,
  X,
  MessageCircle,
  Pause,
  Play,
  Send,
  Loader,
} from "lucide-react";
import { voiceAPI } from "../api/voice";
import { showToast } from "../utils/toastConfig";
import "./VoiceAssistant.css";

// TypeScript declarations for browser SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface VoiceAssistantProps {
  patientId: string;
  latestReport?: {
    disease?: string;
    riskLevel?: string;
    explanation?: string;
    medicines?: string[];
    diet?: string[];
    advice?: string[];
    followUpDays?: number;
  };
  triggerImmediately?: boolean;
  onClose?: () => void;
  followUpQuestions?: string[];
}

interface ConversationMessage {
  role: "user" | "assistant";
  text: string;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  patientId,
  latestReport,
  triggerImmediately = false,
  onClose,
}) => {
  // UI State
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<"en" | "hi" | "kn">(
    "en",
  );

  // Audio & Speaking State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Chat State
  const [conversation, setConversation] = useState<ConversationMessage[]>([]);
  const [userInput, setUserInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const conversationHistoryRef = useRef<ConversationMessage[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Helper: Convert base64 to Blob (used only for chat responses)
  const base64ToBlob = (base64: string, mimeType: string): Blob => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  // Play audio from Blob (used for both report and chat responses)
  const playAudioBlob = useCallback((audioBlob: Blob, onEnd?: () => void) => {
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      const audioUrl = URL.createObjectURL(audioBlob);
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onplay = () => setIsSpeaking(true);
      audioRef.current.onended = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        URL.revokeObjectURL(audioUrl);
        if (onEnd) onEnd();
      };
      audioRef.current.onerror = () => {
        showToast.error("Error playing audio");
        setIsSpeaking(false);
        if (onEnd) onEnd();
      };
      audioRef.current.play().catch((err) => {
        console.error("Playback error:", err);
        showToast.error("Failed to play audio");
        if (onEnd) onEnd();
      });
    } catch (error) {
      console.error("playAudioBlob error:", error);
      showToast.error("Failed to process audio");
      if (onEnd) onEnd();
    }
  }, []);

  // Play from base64 (for chat responses)
  const playAudioBase64 = useCallback(
    (base64: string) => {
      try {
        const blob = base64ToBlob(base64, "audio/mpeg");
        playAudioBlob(blob);
      } catch (error) {
        console.error("playAudioBase64 error:", error);
        showToast.error("Failed to process audio");
      }
    },
    [playAudioBlob],
  );

  // Speak the full AI report (backend returns blob)

  // Send message and get AI response (returns JSON with base64 audio)
  const handleSendMessage = useCallback(
    async (messageText?: string) => {
      const finalMessage = messageText || userInput.trim();
      if (!finalMessage) {
        showToast.warning("Please enter a message or speak");
        return;
      }

      try {
        setIsLoading(true);
        setUserInput("");

        const updatedConversation = [
          ...conversation,
          { role: "user", text: finalMessage },
        ];
        setConversation(updatedConversation);
        conversationHistoryRef.current = updatedConversation;

        const response = await voiceAPI.chat(
          patientId,
          finalMessage,
          selectedLanguage,
          conversationHistoryRef.current,
        );

        if (response.success && response.audioBase64) {
          const assistantMessage: ConversationMessage = {
            role: "assistant",
            text: response.replyText,
          };
          const newConversation = [...updatedConversation, assistantMessage];
          setConversation(newConversation);
          conversationHistoryRef.current = newConversation;
          playAudioBase64(response.audioBase64);
          showToast.success("Response received");
        } else {
          showToast.error(response.error || "Failed to get response");
        }
      } catch (error) {
        console.error("Error sending message:", error);
        showToast.error("Error sending message");
      } finally {
        setIsLoading(false);
      }
    },
    [userInput, conversation, patientId, selectedLanguage, playAudioBase64],
  );
  const speakReport = useCallback(async () => {
    try {
      setIsLoading(true);
      const audioBlob = await voiceAPI.getReportAudio(
        patientId,
        selectedLanguage,
      );
      if (audioBlob && audioBlob.size > 0) {
        conversationHistoryRef.current = [];
        setConversation([]);
        const assistantMessage = `AI Report: ${latestReport?.disease || "Medical Analysis"} (${latestReport?.riskLevel || "Risk Level TBD"})`;
        setConversation([{ role: "assistant", text: assistantMessage }]);
        conversationHistoryRef.current = [
          { role: "assistant", text: assistantMessage },
        ];
        // Automatically start the interactive session after the report finishes
        playAudioBlob(audioBlob, () => {
          handleSendMessage(
            "I've listened to my report. What should I do next?",
          );
        });
        showToast.success("Playing AI Report");
      } else {
        showToast.error("Failed to generate report audio");
      }
    } catch (error) {
      console.error("Error speaking report:", error);
      showToast.error("Error generating report audio");
    } finally {
      setIsLoading(false);
    }
  }, [
    patientId,
    selectedLanguage,
    latestReport,
    playAudioBlob,
    handleSendMessage,
  ]);

  // Start voice recording
  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      const langMap = { en: "en-US", hi: "hi-IN", kn: "kn-IN" };
      recognitionRef.current.lang = langMap[selectedLanguage];
      recognitionRef.current.start();
    } else if (!recognitionRef.current) {
      showToast.warning("Speech Recognition not supported in this browser");
    }
  }, [selectedLanguage, isListening]);

  // Pause/Resume audio
  const toggleAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      if (isPaused) {
        audioRef.current.play();
        setIsPaused(false);
      } else {
        audioRef.current.pause();
        setIsPaused(true);
      }
    }
  }, [isPaused]);

  // Stop audio and close assistant
  const stopAndClose = useCallback(async () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setIsOpen(false);
    if (conversation.length > 0) {
      try {
        const summary = conversation
          .map((msg) => `${msg.role}: ${msg.text}`)
          .join("\n");
        await voiceAPI.saveConversation(patientId, summary);
      } catch (error) {
        console.error("Error saving conversation:", error);
      }
    }
    if (onClose) onClose();
  }, [conversation, patientId, onClose]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onstart = () => setIsListening(true);
      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setUserInput(transcript);
          handleSendMessage(transcript);
        }
      };
      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        if (event.error !== "no-speech") {
          showToast.error(`Voice input error: ${event.error}`);
        }
        setIsListening(false);
      };
    } else {
      console.log("SpeechRecognition not supported");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // handleSendMessage is stable due to useCallback
  const hasTriggeredRef = useRef(false);
  // Auto-trigger on mount
  useEffect(() => {
    if (triggerImmediately && !isOpen && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      setIsOpen(true);
      const timer = setTimeout(() => speakReport(), 500);
      return () => clearTimeout(timer);
    }
  }, [triggerImmediately, speakReport]);

  const languageLabels = { en: "EN", hi: "हि", kn: "ಕ" };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="voice-assistant-fab"
        title="Open Voice Assistant"
        aria-label="Open Voice Assistant"
      >
        <Volume2 size={24} />
      </button>
    );
  }

  return (
    <div ref={containerRef} className="voice-assistant-widget">
      {/* Header */}
      <div className="voice-widget-header">
        <div className="voice-widget-title">
          <Volume2 size={20} />
          <span>Dr. GramAyu</span>
        </div>
        <div className="language-selector">
          {(["en", "hi", "kn"] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setSelectedLanguage(lang)}
              className={`lang-btn ${selectedLanguage === lang ? "active" : ""}`}
              title={
                lang === "en" ? "English" : lang === "hi" ? "Hindi" : "Kannada"
              }
            >
              {languageLabels[lang]}
            </button>
          ))}
        </div>
        <button onClick={stopAndClose} className="close-btn" title="Close">
          <X size={20} />
        </button>
      </div>

      {/* Speaking Animation */}
      {isSpeaking && (
        <div className="speaking-animation">
          <div className="speaker-avatar">
            <Volume2 size={32} />
          </div>
          <div className="equalizer">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      )}

      {/* Conversation Display */}
      <div className="conversation-panel">
        {conversation.length === 0 && !isLoading ? (
          <div className="empty-state">
            <MessageCircle size={32} />
            <p>Start by listening to your report or ask a question</p>
          </div>
        ) : (
          conversation.map((msg, idx) => (
            <div key={idx} className={`message message-${msg.role}`}>
              <div className="message-avatar">
                {msg.role === "assistant" ? (
                  <Volume2 size={16} />
                ) : (
                  <Mic size={16} />
                )}
              </div>
              <div className="message-content">
                <p>{msg.text}</p>
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="message message-loading">
            <Loader size={16} className="spinner" />
            <p>Generating response...</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button
          onClick={speakReport}
          disabled={isLoading || isSpeaking}
          className="action-btn report-btn"
          title="Listen to Report"
        >
          <Volume2 size={18} /> Report
        </button>
        <button
          onClick={startListening}
          disabled={isLoading || isListening}
          className={`action-btn mic-btn ${isListening ? "recording" : ""}`}
          title="Speak your question"
        >
          <Mic size={18} /> {isListening ? "Listening..." : "Speak"}
        </button>
        {isSpeaking && (
          <button
            onClick={toggleAudioPlayback}
            className="action-btn pause-btn"
            title={isPaused ? "Resume" : "Pause"}
          >
            {isPaused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        )}
      </div>

      {/* Text Input */}
      <div className="input-panel">
        <input
          type="text"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder="Type your question..."
          disabled={isLoading}
          className="voice-input"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={isLoading || !userInput.trim()}
          className="send-btn"
          title="Send message"
        >
          <Send size={18} />
        </button>
      </div>

      {/* Footer Status */}
      <div className="voice-widget-footer">
        <small>
          {isSpeaking ? "🔊 Speaking..." : isListening ? "🎤 Listening..." : ""}
        </small>
      </div>
    </div>
  );
};

export default VoiceAssistant;
