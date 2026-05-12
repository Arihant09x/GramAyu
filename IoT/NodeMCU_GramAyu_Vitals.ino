/**
 * GramAyu IoT Vital Signs Monitor for ESP32 - PRODUCTION
 * Fixed: Continuous high-frequency heart rate sampling
 * Fixed: Real-time BPM detection with checkForBeat()
 * Fixed: Proper finger detection and BPM filtering
 * 
 * Hardware: DHT11 (GPIO4), MAX30102 (SDA=21, SCL=22)
 * LEDs: Green(18), Red(19), Status(5), Warning(17)
 * Buzzer: GPIO23
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <MAX30105.h>
#include <heartRate.h>
#include <time.h>

// ===== CONFIGURATION =====  
const char* WIFI_SSID = "Arihant_09x";
const char* WIFI_PASSWORD = "arihant@12";
const char* SERVER_URL = "http://10.121.240.160:3000/api/iot/vitals";
const char* API_KEY = "gramayu_backend_secret_2026";
const char* DEVICE_ID = "ESP32_PATIENT_01";
const char* PATIENT_ID = "507f1f77bcf86cd799439011";

// ===== PIN DEFINITIONS =====
#define DHTPIN 4
#define DHTTYPE DHT11
#define I2C_SDA 21
#define I2C_SCL 22
#define GREEN_LED 18  
#define RED_LED 19
#define BUZZER 23
#define STATUS_LED 5
#define WARNING_LED 17

// ===== TIMING =====
#define SEND_INTERVAL 10000
#define WIFI_TIMEOUT 20000
#define MAX_RETRIES 3
#define BUZZER_DURATION_MS 3000

// ===== GLOBAL OBJECTS =====
DHT dht(DHTPIN, DHTTYPE);
MAX30105 particleSensor;

bool maxDetected = false;
unsigned long lastSendTime = 0;
int failedAttempts = 0;

struct VitalSigns {
  float temperature;
  float humidity;
  float heartRate;
  float spo2;
  bool valid;
  bool fingerDetected;
} currentVitals;

// Heart rate variables for continuous sampling
long lastBeat = 0;
float beatsPerMinute = 0;
int beatAvg = 0;
const byte RATE_SIZE = 4;
byte rates[RATE_SIZE];
byte rateSpot = 0;
unsigned long lastDebugTime = 0;

// ===== SETUP =====
void setup() {
  Serial.begin(115200);
  delay(100);
  
  Serial.println("\n\n=========================================");
  Serial.println("   GramAyu IoT Device v4.1 (Fixed HR)");
  Serial.println("=========================================");
  
  // Initialize pins
  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  pinMode(WARNING_LED, OUTPUT);
  
  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(BUZZER, LOW);
  digitalWrite(STATUS_LED, LOW);
  digitalWrite(WARNING_LED, LOW);
  
  startupSequence();
  
  // Initialize I2C
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(400000);
  
  
  // Initialize DHT11
  Serial.println("[SETUP] Initializing DHT11...");
  dht.begin();
  delay(100);
  
  // Initialize MAX30102 with proper LED power
  Serial.println("[SETUP] Initializing MAX30102...");
  if (particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    maxDetected = true;
    particleSensor.setup();
    
    // CRITICAL: Proper LED amplitude for good signal
    particleSensor.setPulseAmplitudeIR(0x1F);
    particleSensor.setPulseAmplitudeRed(0x1F);
    particleSensor.setPulseAmplitudeGreen(0);
    particleSensor.setPulseAmplitudeProximity(0x0A);
    
    Serial.println("[SUCCESS] MAX30102 ready with 0x1F LED power");
    successBeep(1);
  } else {
    maxDetected = false;
    Serial.println("[WARNING] MAX30102 not found - HR/SpO2 disabled");
    errorBeep(1);
  }
  
  connectWiFi();

  // After WiFi is connected
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");

  Serial.print("Syncing time");
  time_t now = time(nullptr);

  while (now < 1000000000) {
  delay(500);
  Serial.print(".");
  now = time(nullptr);
  }

  Serial.println("\nTime synced!");
  
  Serial.println("[SETUP] System ready - Continuous HR sampling active!\n");
}

void startupSequence() {
  blinkLED(GREEN_LED, 1, 200);
  blinkLED(RED_LED, 1, 200);
  blinkLED(STATUS_LED, 3, 100);
  shortBeep(2000, 100);
}

// ===== WIFI =====
void connectWiFi() {
  Serial.print("[WIFI] Connecting to ");
  Serial.println(WIFI_SSID);
  
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  unsigned long startTime = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startTime < WIFI_TIMEOUT) {
    digitalWrite(STATUS_LED, !digitalRead(STATUS_LED));
    delay(500);
    Serial.print(".");
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[SUCCESS] WiFi connected");
    Serial.print("[IP] ");
    Serial.println(WiFi.localIP());
    digitalWrite(STATUS_LED, HIGH);
    successBeep(1);
  } else {
    Serial.println("\n[ERROR] WiFi failed");
    digitalWrite(STATUS_LED, LOW);
    errorBeep(2);
  }
}

// ===== CONTINUOUS HEART RATE UPDATE (Called every loop iteration) =====
void updateHeartRate() {
  if (!maxDetected) return;
  
  // Read IR value continuously
  long irValue = particleSensor.getIR();
  
  // Debug output every 100ms to see waveform
  unsigned long now = millis();
  if (now - lastDebugTime >= 100) {
    Serial.println(irValue);
    lastDebugTime = now;
  }
  
  // Finger detection with proper threshold
  if (irValue < 15000 || irValue > 200000) {
    if (currentVitals.fingerDetected) {
      Serial.println("[HR] Finger removed or invalid signal");
      currentVitals.fingerDetected = false;
      currentVitals.heartRate = 0;
      currentVitals.spo2 = 0;
      beatAvg = 0;
      lastBeat = 0;
      // Clear rate buffer
      for (byte i = 0; i < RATE_SIZE; i++) {
        rates[i] = 0;
      }
      rateSpot = 0;
    }
    return;
  }
  
  // Finger detected
  if (!currentVitals.fingerDetected) {
    currentVitals.fingerDetected = true;
    Serial.println("[HR] Finger detected - measuring heart rate");
  }
  
  // Check for beat using checkForBeat() from heartRate library
  if (checkForBeat(irValue)) {
    long delta = now - lastBeat;
    lastBeat = now;
    
    if (delta > 0) {
      beatsPerMinute = 60.0 / (delta / 1000.0);
      
      // Only accept valid BPM range (40-180)
      if (beatsPerMinute > 40 && beatsPerMinute < 180) {
        Serial.print("[HR] Beat detected! BPM: ");
        Serial.println(beatsPerMinute);
        
        rates[rateSpot++] = (byte)beatsPerMinute;
        rateSpot %= RATE_SIZE;
        
        // Calculate average
        beatAvg = 0;
        for (byte i = 0; i < RATE_SIZE; i++) {
          beatAvg += rates[i];
        }
        beatAvg /= RATE_SIZE;
        
        currentVitals.heartRate = beatAvg;
        
        // Calculate SpO2 from Red/IR ratio
        long redValue = particleSensor.getRed();
        if (redValue > 0 && irValue > 0) {
          float ratio = (float)redValue / (float)irValue;
          float spo2_est = 98.0;
          if (ratio > 0.8) spo2_est = 96.0;
          if (ratio > 0.9) spo2_est = 94.0;
          if (ratio > 1.0) spo2_est = 92.0;
          if (ratio > 1.1) spo2_est = 90.0;
          if (ratio > 1.2) spo2_est = 88.0;
          
          currentVitals.spo2 = constrain(spo2_est, 70, 100);
        }
        
        Serial.printf("[HR] Average BPM: %d | SpO2: %.0f%%\n", beatAvg, currentVitals.spo2);
        
        // Quick LED flash on beat detection
        digitalWrite(GREEN_LED, HIGH);
        delay(25);
        digitalWrite(GREEN_LED, LOW);
      } else {
        Serial.print("[HR] Invalid BPM ignored: ");
        Serial.println(beatsPerMinute);
      }
    }
  }
}

// ===== SENSOR READING (DHT11 only - HR already updated continuously) =====
void readSensors() {
  currentVitals.valid = false;
  
  // Read DHT11
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  
  if (!isnan(temp) && !isnan(hum)) {
    currentVitals.temperature = temp;
    currentVitals.humidity = hum;
    currentVitals.valid = true;
    Serial.printf("[DHT] Temp: %.1f°C | Humidity: %.0f%%\n", temp, hum);
  } else {
    Serial.println("[DHT] Read failed");
  }
  
  // Display current heart rate status
  if (currentVitals.fingerDetected) {
    Serial.printf("[STATUS] HR: %d BPM | SpO2: %.0f%%\n", 
                  beatAvg, currentVitals.spo2);
  } else {
    Serial.println("[STATUS] No finger detected - HR: 0 BPM");
  }
}

// ===== CRITICAL CHECK =====
bool checkCritical() {
  if (!currentVitals.valid) return false;
  
  bool critical = false;
  
  if (currentVitals.temperature > 42.0 || currentVitals.temperature < 30.0) {
    Serial.println("[CRITICAL] Temperature abnormal!");
    critical = true;
  }
  
  if (currentVitals.fingerDetected) {
    if (currentVitals.heartRate > 150 || (currentVitals.heartRate < 40 && currentVitals.heartRate > 0)) {
      Serial.println("[CRITICAL] Heart rate abnormal!");
      critical = true;
    }
    
    if (currentVitals.spo2 < 90 && currentVitals.spo2 > 0) {
      Serial.println("[CRITICAL] Low SpO2!");
      critical = true;
    }
  }
  
  if (critical) {
    for (int i = 0; i < 3; i++) {
      digitalWrite(WARNING_LED, HIGH);
      shortBeep(3000, 100);
      delay(100);
      digitalWrite(WARNING_LED, LOW);
      delay(200);
    }
  }
  
  return critical;
}

// ===== HTTP SEND =====
void sendData() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[SEND] WiFi disconnected");
    digitalWrite(STATUS_LED, LOW);
    connectWiFi();
    return;
  }
  
  if (!currentVitals.valid) {
    Serial.println("[SEND] No valid DHT data");
    return;
  }
  
  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", API_KEY);
  http.addHeader("x-device-id", DEVICE_ID);
  
  StaticJsonDocument<512> doc;
  doc["patientId"] = PATIENT_ID;
  doc["temperature"] = currentVitals.temperature;
  doc["humidity"] = currentVitals.humidity;
  doc["heartRate"] = currentVitals.heartRate;
  doc["spo2"] = currentVitals.spo2;
  doc["deviceId"] = DEVICE_ID;
  time_t now;
  time(&now);
  doc["timestamp"] = now;
  
  String payload;
  serializeJson(doc, payload);
  
  Serial.print("[SEND] ");
  Serial.println(payload);
  
  int response = http.POST(payload);
  
  if (response > 0) {
    Serial.printf("[HTTP] Response: %d\n", response);
    failedAttempts = 0;
    successBeep(1);
    
    digitalWrite(GREEN_LED, HIGH);
    delay(200);
    digitalWrite(GREEN_LED, LOW);
  } else {
    failedAttempts++;
    Serial.printf("[ERROR] HTTP failed: %d\n", response);
    errorBeep(2);
    
    digitalWrite(RED_LED, HIGH);
    delay(300);
    digitalWrite(RED_LED, LOW);
  }
  
  http.end();
  
  if (failedAttempts >= MAX_RETRIES) {
    Serial.println("[CRITICAL] Max retries - reconnecting WiFi");
    WiFi.disconnect();
    connectWiFi();
    failedAttempts = 0;
  }
}

// ===== BUZZER CONTROL =====
void shortBeep(int frequency, int duration) {
  if (duration > BUZZER_DURATION_MS) duration = BUZZER_DURATION_MS;
  tone(BUZZER, frequency, duration);
  delay(duration);
  noTone(BUZZER);
}

void successBeep(int times) {
  for (int i = 0; i < times; i++) {
    shortBeep(2500, 100);
    delay(100);
  }
}

void errorBeep(int times) {
  for (int i = 0; i < times; i++) {
    shortBeep(800, 300);
    delay(100);
  }
}

void blinkLED(int pin, int times, int duration) {
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH);
    delay(duration);
    digitalWrite(pin, LOW);
    delay(duration);
  }
}

// ===== MAIN LOOP =====
void loop() {
  // CRITICAL: Update heart rate continuously (every iteration, no delay inside)
  updateHeartRate();
  
  // Check WiFi
  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(STATUS_LED, LOW);
    connectWiFi();
  } else {
    digitalWrite(STATUS_LED, HIGH);
  }
  
  // Periodic DHT reading and data transmission (every 10 seconds)
  unsigned long currentTime = millis();
  if (currentTime - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = currentTime;
    
    Serial.println("\n=== Transmission Cycle ===");
    readSensors();      // Only reads DHT (HR already updated)
    checkCritical();
    sendData();
    Serial.println("==========================\n");
  }
  
  // Small delay prevents watchdog, but keeps HR sampling fast enough
  // MAX30102 needs ~25ms between samples for good waveform detection
  delay(10);
}