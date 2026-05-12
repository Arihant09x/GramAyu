# Voice Assistant Implementation Guide

## Overview

A comprehensive voice assistant feature has been implemented for the GramAyu healthcare app that leverages the Sarvam AI SDK for multi-language support (English, Hindi, Kannada).

## Features Implemented

### 1. **Backend Voice Services** (`Backend/services/voiceService.js`)

- **Text-to-Speech (TTS)**: Converts medical reports and chat responses to audio
- **Chat Completion**: Natural conversation with AI doctor based on patient's AI report
- **Report Audio Generation**: Creates audio summary of the full AI report
- **Conversation Summary**: Stores minimal conversation in patient's voiceNotes

**Key Functions:**

- `textToSpeech(text, language)` - Convert text to audio using Sarvam TTS
- `chatCompletion(patientId, message, language, history, aiReport)` - AI-powered conversation
- `generateReportAudio(patientId, language)` - Full report as audio
- `saveConversationSummary(patientId, summary)` - Store conversation notes

### 2. **Backend Voice Routes** (`Backend/routes/voiceRoutes.js`)

RESTful endpoints for voice interaction:

```
GET /api/voice/report/:patientId?language=en
- Returns base64 audio of the full AI report
- Supports: en, hi, kn
- Auth required: JWT token

POST /api/voice/chat
- Body: { patientId, message, language, conversationHistory }
- Returns: { replyText, audioBase64, updatedHistory }
- Auth required: JWT token

POST /api/voice/save-conversation
- Body: { patientId, conversationSummary }
- Saves conversation to patient's voiceNotes

DELETE /api/voice/clear-history/:patientId
- Clears in-memory conversation history
```

**In-Memory Conversation History:**

- Session-based storage for each patient
- Keeps last 20 messages to avoid memory bloat
- Cleared after conversation save

### 3. **Frontend Voice API** (`frontend/src/api/voice.ts`)

TypeScript wrapper for voice endpoints:

```typescript
voiceAPI.getReportAudio(patientId, language);
voiceAPI.chat(patientId, message, language, history);
voiceAPI.saveConversation(patientId, summary);
voiceAPI.clearHistory(patientId);
```

### 4. **VoiceAssistant Component** (`frontend/src/components/VoiceAssistant.tsx`)

**Props:**

```typescript
{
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
}
```

**Features:**

- ✅ Floating FAB button (bottom-right)
- ✅ Language selector (EN/हि/ಕ)
- ✅ Text-to-speech with animated speaking visualizer
- ✅ Web Speech Recognition API for voice input
- ✅ Conversation history display
- ✅ Text input fallback for devices without speech recognition
- ✅ Pause/Resume audio playback
- ✅ Responsive design (mobile-friendly)
- ✅ Auto-trigger on patient creation or new visit

**UI Components:**

- **Floating Button**: 56px circle FAB
- **Widget Header**: Language selector + close button
- **Speaking Animation**: Pulsing avatar + animated equalizer bars
- **Conversation Panel**: Message history with user/assistant avatars
- **Action Buttons**: "Listen to Report", "Speak" (mic), "Pause/Resume"
- **Text Input**: Type questions for natural conversation
- **Footer**: Status indicator (Speaking/Listening)

### 5. **Integration Points**

#### AddPatientPage (`frontend/src/features/operator/AddPatientPage.tsx`)

- After patient creation + AI report generation → completion step
- Sets localStorage flag: `triggerVoiceAssistant`
- Navigates to PatientDetailPage
- VoiceAssistant auto-triggers immediately

#### PatientDetailPage (`frontend/src/features/operator/PatientDetailPage.tsx`)

- Checks for localStorage flag on mount
- Triggers VoiceAssistant on component load (if flag present)
- Triggers VoiceAssistant after new visit is added (AI report generated)
- Passes latest patient AI analysis to component

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    GramAyu Frontend                      │
│  ┌──────────────────────────────────────────────────┐   │
│  │   PatientDetailPage / AddPatientPage             │   │
│  │  ┌────────────────────────────────────────────┐ │   │
│  │  │   VoiceAssistant Component                 │ │   │
│  │  │  ┌──────────────────────────────────────┐ │ │   │
│  │  │  │  UI: Floating FAB + Widget           │ │ │   │
│  │  │  │  - Language Selector                 │ │ │   │
│  │  │  │  - Chat Display                      │ │ │   │
│  │  │  │  - Audio Controls                    │ │ │   │
│  │  │  │  - Voice Input (WebSpeechAPI)        │ │ │   │
│  │  │  └──────────────────────────────────────┘ │ │   │
│  │  │  voiceAPI calls ↓                          │ │   │
│  │  └────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────┘   │
│                        ↓                                  │
│                   API Client (Axios)                    │
└─────────────────────────────────────────────────────────┘
                       ↓ HTTP
┌─────────────────────────────────────────────────────────┐
│                  GramAyu Backend (Node.js)               │
│  ┌──────────────────────────────────────────────────┐   │
│  │   Voice Routes (/api/voice)                      │   │
│  │  ┌────────────────────────────────────────────┐ │   │
│  │  │  GET /report/:patientId                    │ │   │
│  │  │  POST /chat                                │ │   │
│  │  │  POST /save-conversation                   │ │   │
│  │  │  DELETE /clear-history                     │ │   │
│  │  └────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────┘   │
│                        ↓                                  │
│  ┌──────────────────────────────────────────────────┐   │
│  │   Voice Service (voiceService.js)               │   │
│  │  ┌────────────────────────────────────────────┐ │   │
│  │  │  Sarvam AI Integration:                    │ │   │
│  │  │  - TTS (Text-to-Speech)                    │ │   │
│  │  │  - Chat Completion                         │ │   │
│  │  │  - Multi-language support                  │ │   │
│  │  └────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────┘   │
│                        ↓                                  │
│  ┌──────────────────────────────────────────────────┐   │
│  │   Database (MongoDB)                            │   │
│  │  - Patient.voiceNotes (conversation summary)    │   │
│  │  - Patient.aiAnalysis (for context)             │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                       ↓ API Calls
┌─────────────────────────────────────────────────────────┐
│              Sarvam AI Platform                         │
│  - TTS API: meera model (Indian voices)                 │
│  - Chat API: Meta-Llama-3-8B-Instruct                   │
│  - Languages: English, Hindi, Kannada                   │
└─────────────────────────────────────────────────────────┘
```

## Trigger Logic

### Scenario 1: New Patient Creation

1. Operator fills patient form (basic info, symptoms)
2. Operator selects doctor
3. IoT vitals are fetched automatically
4. AI report is generated
5. **Completion step shows success**
6. **User clicks "View Patient Dashboard"**
7. ✅ **VoiceAssistant auto-triggers**
   - localStorage flag is set
   - Navigates to PatientDetailPage
   - Component mount checks flag
   - VoiceAssistant opens and plays full report

### Scenario 2: New Visit for Existing Patient

1. Operator navigates to existing patient detail page
2. Operator clicks "Add New Visit"
3. Enters symptoms
4. Clicks "Generate AI Report"
5. **AI report is generated**
6. ✅ **VoiceAssistant auto-triggers**
   - handleAddVisit sets triggerVoiceAssistant state
   - Component renders VoiceAssistant
   - Auto-opens and plays updated report

## Language Support

### Supported Languages

| Code | Language | Voice | Example                           |
| ---- | -------- | ----- | --------------------------------- |
| `en` | English  | en-US | "You have been diagnosed with..." |
| `hi` | Hindi    | hi-IN | "आपको...का निदान किया गया है।"    |
| `kn` | Kannada  | kn-IN | "ನಿಮಗೆ...ನೋಂದಿತವಾಗಿದೆ."           |

### Language Selection

- User can select language from the widget header
- Selection persists during conversation
- Applies to both TTS and speech recognition
- Browser's speech recognition adapts to selected language

## WebSpeechRecognition API

### Browser Support

- ✅ Chrome/Edge (native)
- ✅ Safari (webkit prefix)
- ✅ Firefox (partial)
- ❌ Requires user gesture for security (click to start)

### Mobile Considerations

- **iOS**: Limited support, requires user interaction
- **Android**: Full support
- Graceful fallback to text input if unavailable
- Error handling for network issues

## Conversation Flow

```
1. User opens VoiceAssistant
   ↓
2. User clicks "Listen to Report" or "Speak"
   ↓
3. System fetches AI report audio (TTS)
   ↓
4. Audio plays with animation
   ↓
5. User can then ask questions via voice/text
   ↓
6. System sends message to /api/voice/chat with:
   - Patient ID
   - User message
   - Selected language
   - Conversation history (last 2 exchanges)
   ↓
7. Backend calls Sarvam Chat API with system prompt:
   "You are Dr. GramAyu, explaining AI report..."
   ↓
8. System receives AI response + audio (TTS)
   ↓
9. Audio plays, response displayed in chat
   ↓
10. Conversation saved to patient.voiceNotes (optional)
    ↓
11. User can close assistant (clears memory)
```

## API Response Examples

### GET /api/voice/report/:patientId?language=en

```json
{
  "success": true,
  "audioBase64": "SUQzBAAAAAAAI1NT...",
  "patient": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "disease": "Fever"
  }
}
```

### POST /api/voice/chat

```json
{
  "success": true,
  "replyText": "Based on your report showing fever with mild risk...",
  "audioBase64": "SUQzBAAAAAAAI1NT...",
  "updatedHistory": [
    {
      "role": "user",
      "text": "What should I eat?"
    },
    {
      "role": "assistant",
      "text": "Eat light, nutritious foods..."
    }
  ],
  "patient": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe"
  }
}
```

## Error Handling

### Common Errors & Solutions

| Error                              | Cause                                  | Solution                              |
| ---------------------------------- | -------------------------------------- | ------------------------------------- |
| "No audio data received"           | API returned empty response            | Check patient AI analysis exists      |
| "Speech Recognition not supported" | Browser doesn't support Web Speech API | Provide text input fallback           |
| "Voice input error: no-speech"     | User didn't speak clearly              | Retry, speak louder/clearer           |
| "Failed to generate report audio"  | Sarvam TTS API failure                 | Check API key, network, language code |
| "Unauthorized"                     | JWT token missing/expired              | Re-authenticate                       |
| "Patient not found"                | Invalid patient ID                     | Verify patient ID                     |

## Security Considerations

1. **Authentication**: All endpoints require JWT token
2. **Authorization**: Users can only access their own patients
3. **API Keys**: Sarvam API key in .env (never exposed)
4. **Memory Management**: In-memory history cleared after save or timeout
5. **Data Privacy**: Minimal storage of conversation (summary only)
6. **CORS**: Configured for frontend domain only

## Performance Optimizations

1. **Lazy Loading**: VoiceAssistant renders only when needed
2. **Memory Cleanup**: Conversation history capped at 20 messages
3. **Audio Caching**: Browser caches audio Blobs
4. **Responsive**: CSS Grid/Flexbox for efficient layout
5. **Debounced Input**: No excessive API calls during typing

## Testing Checklist

### Backend

- [ ] GET /voice/report/:patientId returns audio
- [ ] POST /voice/chat generates response + audio
- [ ] Language switching works (en, hi, kn)
- [ ] Conversation history maintained
- [ ] Authorization checks pass/fail correctly
- [ ] Error handling returns proper error codes

### Frontend

- [ ] FAB button appears on patient detail page
- [ ] Widget opens/closes properly
- [ ] Language selector updates UI
- [ ] Audio plays from base64
- [ ] Web Speech Recognition works (if supported)
- [ ] Text input fallback works
- [ ] Mobile responsive (tested on multiple sizes)
- [ ] Auto-trigger works after patient creation
- [ ] Auto-trigger works after new visit

### Integration

- [ ] AddPatientPage → PatientDetailPage → VoiceAssistant flow
- [ ] New visit → VoiceAssistant trigger
- [ ] Conversation saved to voiceNotes
- [ ] Different languages produce correct audio
- [ ] Token refresh handled correctly

## Deployment Checklist

1. ✅ Backend files created:
   - `Backend/services/voiceService.js`
   - `Backend/routes/voiceRoutes.js`
   - Updated `Backend/server.js` to mount routes

2. ✅ Frontend files created:
   - `frontend/src/api/voice.ts`
   - `frontend/src/components/VoiceAssistant.tsx`
   - `frontend/src/components/VoiceAssistant.css`
   - Updated `frontend/src/features/operator/PatientDetailPage.tsx`
   - Updated `frontend/src/features/operator/AddPatientPage.tsx`

3. ⚠️ Environment Variables:
   - Verify `SARVAM_API_KEY` in `.env`
   - Check `NODE_ENV` setting
   - Confirm `VITE_API_URL` for frontend

4. 📦 Dependencies:
   - Backend: `sarvamai` already installed
   - Frontend: No additional npm packages needed

5. 🧪 Test endpoints:

   ```bash
   # Test TTS
   curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:3000/api/voice/report/PATIENT_ID?language=en

   # Test Chat
   curl -X POST http://localhost:3000/api/voice/chat \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "patientId": "PATIENT_ID",
       "message": "What should I eat?",
       "language": "en"
     }'
   ```

## Future Enhancements

1. **Persistent Conversation History**: Store full chat history in DB
2. **Voice Quality Selection**: Low/Medium/High quality TTS options
3. **Accent Selection**: Different Indian accents for TTS
4. **Feedback System**: Rate assistant responses
5. **Multilingual Reports**: Generate reports in patient's preferred language
6. **Voice Biometrics**: Identify patient by voice
7. **Conversation Analytics**: Track most common patient questions
8. **Accessibility**: WCAG 2.1 AA compliance improvements
9. **Offline Mode**: Cache audio locally for offline access
10. **Doctor Override**: Doctor can customize system prompt

## Troubleshooting Guide

### Issue: Audio not playing

**Solution:**

1. Check console for CORS errors
2. Verify base64 audio data is valid
3. Test audio in different browser
4. Check audio format (should be audio/mpeg)

### Issue: Speech Recognition not working

**Solution:**

1. Check browser compatibility (Chrome/Edge)
2. Ensure HTTPS (required by WebSpeechAPI)
3. Grant microphone permissions
4. Try different language code

### Issue: Chat API returning 500 errors

**Solution:**

1. Verify Sarvam API key is correct
2. Check network connectivity
3. Review backend logs for specific errors
4. Test with simple text first

### Issue: Very slow response times

**Solution:**

1. Check Sarvam API rate limits
2. Reduce conversation history size
3. Use faster TTS mode if available
4. Check server resources (CPU, memory)

## Support & Resources

- **Sarvam AI Docs**: https://docs.sarvam.ai/
- **Web Speech API**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- **React Documentation**: https://react.dev/
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/

## Contact & Maintenance

For issues, features, or maintenance:

1. Check existing GitHub issues
2. Create detailed issue with:
   - Steps to reproduce
   - Browser/OS version
   - Console errors
   - Network logs
3. Include relevant logs from both frontend and backend
