# Voice Assistant - Quick Start Guide

## Installation & Setup

### 1. Backend Setup

#### Ensure Sarvam AI SDK is installed:

```bash
cd Backend
npm list sarvamai
# If not installed, run:
npm install sarvamai@^1.1.6
```

#### Verify environment variables in `.env`:

```env
# Required for Voice Assistant
SARVAM_API_KEY=your_sarvam_api_key_here

# Optional but useful
NODE_ENV=development
PORT=3000
```

#### Start the backend server:

```bash
cd Backend
npm run dev
# Should see: ✅ Backend server running on port 3000
```

### 2. Frontend Setup

#### Install dependencies:

```bash
cd frontend
npm install
# Should already have all dependencies
```

#### Verify environment:

```env
# .env.local (if using Vite)
VITE_API_URL=http://localhost:3000/api
```

#### Start the frontend dev server:

```bash
npm run dev
# Should see: ✅ Local: http://localhost:5173
```

## Testing the Voice Assistant

### Test 1: Patient Creation with Voice Assistant Trigger

**Steps:**

1. Open frontend at `http://localhost:5173`
2. Login as OPERATOR
3. Navigate to "Add Patient"
4. Fill in all required fields:
   - Name: "Test Patient"
   - Age: 35
   - Gender: MALE/FEMALE
   - Phone: 9876543210
   - Village: "Test Village"
   - Symptoms: fever, headache
   - Doctor: select any
5. Complete vitals step
6. Click "Generate AI Report"
7. At completion screen, click "View Patient Dashboard"
8. ✅ **VoiceAssistant should auto-open and play report**

**Expected:**

- Floating FAB button appears at bottom-right
- Widget expands with language selector
- Audio plays with equalizer animation
- Report summary displays in chat

### Test 2: Voice Assistant Manual Trigger

**Steps:**

1. Navigate to existing patient detail page
2. Scroll to bottom
3. Click the floating FAB button (speaker icon)
4. ✅ **Widget should open**

**Expected:**

- Widget slides up from bottom-right
- Conversation panel shows empty state
- Action buttons ready to use

### Test 3: Listen to Report

**Steps:**

1. Open VoiceAssistant on patient detail page
2. Click "Listen to Report" button
3. ✅ **Should hear audio of the AI report**

**Expected:**

- Loading indicator appears
- Speaking animation shows (pulsing avatar + equalizer)
- Audio plays automatically
- Chat shows report summary

### Test 4: Language Switching

**Steps:**

1. Open VoiceAssistant
2. Click "हि" button for Hindi
3. Click "Listen to Report" again
4. ✅ **Should hear report in Hindi**

**Steps:**

1. Click "ಕ" button for Kannada
2. Click "Listen to Report" again
3. ✅ **Should hear report in Kannada**

**Expected:**

- Language button highlights when selected
- Report audio generation respects language
- Appropriate voice for each language

### Test 5: Voice Input (Speech Recognition)

**Requirements:**

- HTTPS or localhost (required by WebSpeechAPI)
- Chrome/Edge browser
- Microphone permission granted

**Steps:**

1. Open VoiceAssistant on patient with AI report
2. Click "Listen to Report" first
3. Click "Speak" button (green mic button)
4. Clearly speak: "What medicines should I take?"
5. ✅ **Should transcribe speech and send to AI**

**Expected:**

- Mic button changes to "Listening..." state
- Recording pulse animation
- Transcribed text appears in input
- AI responds with audio + text

### Test 6: Text Input Fallback

**Steps:**

1. Open VoiceAssistant
2. In text input field at bottom, type: "What diet should I follow?"
3. Press Enter or click Send button
4. ✅ **Should get AI response**

**Expected:**

- User message appears in chat (green bubble, user icon)
- Assistant response appears (purple bubble, speaker icon)
- Audio plays automatically
- Message shows in conversation history

### Test 7: New Visit Trigger

**Steps:**

1. Navigate to patient detail page (with AI report already generated)
2. Click "Add New Visit" button
3. Add symptoms and generate report
4. ✅ **VoiceAssistant should auto-trigger**

**Expected:**

- After report generation completes
- VoiceAssistant opens automatically
- Plays the new report audio
- Shows updated analysis

### Test 8: Mobile Responsiveness

**Steps:**

1. Open DevTools (F12)
2. Toggle device toolbar
3. Select iPhone 12 or similar
4. Navigate to patient detail page
5. Click FAB button
6. ✅ **Widget should fit screen**

**Expected:**

- Widget responsive width
- Conversation panel scrollable
- Buttons properly sized for touch
- No horizontal scrolling

### Test 9: Pause/Resume Audio

**Steps:**

1. Click "Listen to Report"
2. While audio is playing, click Pause button (orange pause icon)
3. ✅ **Audio should pause**
4. Click Play button (orange play icon)
5. ✅ **Audio should resume**

**Expected:**

- Pause button appears when speaking
- Clicking pause stops audio
- Clicking play resumes from same position
- Speaking animation stops on pause

### Test 10: Close and Clear

**Steps:**

1. Have an open conversation with multiple messages
2. Click X button (close) in top-right
3. Re-open VoiceAssistant
4. ✅ **Conversation should be cleared**

**Expected:**

- Widget closes
- FAB button visible again
- Previous conversation not in memory
- Start fresh conversation

## API Testing with cURL

### Test Report Audio Generation

```bash
# Get patient ID from browser console or DB
PATIENT_ID="507f1f77bcf86cd799439011"
TOKEN="your_jwt_token"

# Get report audio (English)
curl -v http://localhost:3000/api/voice/report/$PATIENT_ID?language=en \
  -H "Authorization: Bearer $TOKEN"

# Response should include base64 audio data
```

### Test Chat Endpoint

```bash
PATIENT_ID="507f1f77bcf86cd799439011"
TOKEN="your_jwt_token"

curl -X POST http://localhost:3000/api/voice/chat \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "'$PATIENT_ID'",
    "message": "What medicines should I take?",
    "language": "en",
    "conversationHistory": []
  }'

# Response should include replyText and audioBase64
```

## Debugging Tips

### Browser Console Logs

Enable console to see detailed logs:

```javascript
// In browser console
localStorage.setItem("debug-voice", "true");
// Reload page, check console for detailed logs
```

### Network Tab

1. Open DevTools → Network tab
2. Filter by "voice"
3. Click action in VoiceAssistant
4. Check:
   - Request headers (Authorization)
   - Response status (should be 200)
   - Response size (audio data should be large)

### Backend Logs

```bash
# Backend console should show:
[VOICE-REPORT] Patient: 507f..., Language: en
[TTS] Converting text to speech (en)
[TTS] Audio generated successfully (en)
```

### Audio Debugging

```javascript
// In browser console
// Check if audio is being created
const audio = document.querySelector("audio");
console.log(audio?.currentTime, audio?.duration);
```

## Common Issues & Quick Fixes

### Issue: Audio plays but no sound

**Fix:**

```javascript
// Check system audio volume
// Check browser volume (site might be muted)
// Test in another tab with video
// Try refreshing page
```

### Issue: "Speech Recognition not supported"

**Fix:**

```bash
# Must use HTTPS or localhost
# Try Chrome or Edge
# Check microphone permissions in browser
# Allow microphone access when prompted
```

### Issue: 401 Unauthorized

**Fix:**

```javascript
// Check if token is expired
const auth = JSON.parse(localStorage.getItem("auth-storage"));
console.log("Token exists:", !!auth?.state?.token);
// If not, re-login

// Or manually set token for debugging
localStorage.setItem(
  "auth-storage",
  JSON.stringify({
    state: {
      token: "your_token_here",
      user: { id: "...", role: "OPERATOR" },
    },
  }),
);
```

### Issue: No AI response (empty audio)

**Fix:**

1. Verify patient has AI analysis:
   ```javascript
   const patient = {...}; // from API
   console.log('Has aiAnalysis:', !!patient.aiAnalysis);
   console.log('Disease:', patient.aiAnalysis?.disease);
   ```
2. Check Sarvam API key is valid:
   ```bash
   # In backend, test API key
   echo $SARVAM_API_KEY
   ```
3. Review backend logs for error details

## Performance Monitoring

### Check Bundle Size

```bash
cd frontend
npm run build
# Check dist/ folder size
```

### Measure Audio Load Time

```javascript
// In browser console
const start = performance.now();
// Click "Listen to Report"
// Wait for audio
const end = performance.now();
console.log(`Audio load time: ${end - start}ms`);
```

### Monitor Memory Usage

1. Open DevTools → Memory tab
2. Take heap snapshot before VoiceAssistant
3. Use VoiceAssistant (chat multiple times)
4. Take another snapshot
5. Check for memory leaks

## Deployment Pre-Checklist

- [ ] All environment variables set
- [ ] Sarvam API key verified and valid
- [ ] Backend voice routes responding correctly
- [ ] Frontend imports correct
- [ ] VoiceAssistant component renders
- [ ] Audio plays on desktop
- [ ] Audio plays on mobile
- [ ] Speech recognition works in target browsers
- [ ] Conversation history clears properly
- [ ] Token refresh works
- [ ] Error messages display properly
- [ ] No console errors
- [ ] Network requests use HTTPS in production

## Production Deployment Steps

1. **Backend:**

   ```bash
   cd Backend
   npm install --production
   NODE_ENV=production npm start
   ```

2. **Frontend:**

   ```bash
   cd frontend
   npm install --production
   npm run build
   # Serve dist/ folder
   ```

3. **Environment:**
   - Set `SARVAM_API_KEY` in production environment
   - Set `NODE_ENV=production`
   - Enable HTTPS
   - Configure CORS if needed

4. **Monitor:**
   - Track API response times
   - Monitor Sarvam API usage/costs
   - Check error rates in production logs

## Performance Targets

- Audio loading: < 2 seconds
- Chat response: < 3 seconds
- Widget render: < 500ms
- Voice recognition: < 5 seconds
- Memory usage: < 50MB
- Bundle size: < 100KB (component only)

## Useful Commands

```bash
# Backend
cd Backend && npm run dev              # Start dev server with nodemon
npm test                               # Run tests (if configured)

# Frontend
cd frontend && npm run dev             # Start Vite dev server
npm run build                          # Production build
npm run preview                        # Preview production build

# Database
# Check patient with recent aiAnalysis
mongo
use gramayu
db.patients.findOne({aiAnalysis: {$exists: true}})
db.patients.findById(ObjectId("...")).voiceNotes
```

## Additional Resources

- **Sarvam API Docs**: https://docs.sarvam.ai/
- **Web Speech API MDN**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- **React Hooks**: https://react.dev/reference/react/hooks
- **Browser Compatibility**: https://caniuse.com/

## Getting Help

1. **Check logs**: Backend console + browser DevTools
2. **Check network**: DevTools Network tab for API responses
3. **Check permissions**: Microphone, HTTPS, authentication
4. **Review guide**: VOICE_ASSISTANT_GUIDE.md for detailed docs
5. **Test isolation**: Test each component separately

---

**Last Updated**: May 2026  
**Voice Assistant Version**: 1.0.0  
**Tested Browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
