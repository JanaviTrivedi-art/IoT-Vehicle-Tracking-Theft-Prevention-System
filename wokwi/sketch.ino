#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <math.h>

// ---------- WI-FI SETTINGS ----------
const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASS = "";
// Wokwi virtual AP runs on channel 6 for instant connection (0 = auto-scan fallback)
const int WIFI_PRIMARY_CHANNEL = 6;

// ---------- MQTT SETTINGS ----------
const char* MQTT_HOST = "broker.hivemq.com";
const uint16_t MQTT_PORT = 1883;

const char* T_LOCATION = "vehicle123/location";
const char* T_ALERT    = "vehicle123/alert";
const char* T_CONTROL  = "vehicle123/control";

// ---------- GPIO PINS (LOW-VOLTAGE SIMULATION ONLY) ----------
#define RELAY_PIN  25
#define BUZZER_PIN 26
#define RED_LED    27
#define GREEN_LED  14
#define BUTTON_PIN 13

// ---------- GEOFENCE SETTINGS ----------
const double HOME_LAT   = 22.0797;
const double HOME_LON   = 82.1391;
const double GEOFENCE_M = 200.0;

// ---------- NON-BLOCKING TIMING ----------
const unsigned long PUBLISH_INTERVAL_MS    = 3000;
const unsigned long WIFI_ATTEMPT_TIMEOUT_MS = 10000;
const unsigned long WIFI_RETRY_DELAY_MS    = 3000;
const unsigned long MQTT_RETRY_INTERVAL_MS = 3000;
const unsigned long DEBOUNCE_MS            = 300;

WiFiClient net;
PubSubClient mqtt(net);
String mqttClientId;

double latitude = HOME_LAT;
double longitude = HOME_LON;
float simulatedSpeedKmph = 35.5f;

bool locked = false;
bool alertActive = false;
bool geofenceAlertSent = false;
bool prevButton = HIGH;

bool wifiConnecting = false;
bool wifiWasConnected = false;
uint8_t wifiAttemptCount = 0;
unsigned long wifiAttemptStart = 0;
unsigned long lastWifiDot = 0;
unsigned long lastWifiRetry = 0;

unsigned long lastButton = 0;
unsigned long lastPublish = 0;
unsigned long lastMqttAttempt = 0;

const char* wifiStatusText(wl_status_t st) {
  switch (st) {
    case WL_IDLE_STATUS:     return "WL_IDLE_STATUS";
    case WL_NO_SSID_AVAIL:   return "WL_NO_SSID_AVAIL (SSID not found)";
    case WL_SCAN_COMPLETED:  return "WL_SCAN_COMPLETED";
    case WL_CONNECTED:       return "WL_CONNECTED";
    case WL_CONNECT_FAILED:  return "WL_CONNECT_FAILED";
    case WL_CONNECTION_LOST: return "WL_CONNECTION_LOST";
    case WL_DISCONNECTED:    return "WL_DISCONNECTED";
    default:                 return "UNKNOWN";
  }
}

const char* mqttStateText(int state) {
  switch (state) {
    case -4: return "MQTT_CONNECTION_TIMEOUT";
    case -3: return "MQTT_CONNECTION_LOST";
    case -2: return "MQTT_CONNECT_FAILED (network/broker unreachable)";
    case -1: return "MQTT_DISCONNECTED";
    case  0: return "MQTT_CONNECTED";
    case  1: return "MQTT_CONNECT_BAD_PROTOCOL";
    case  2: return "MQTT_CONNECT_BAD_CLIENT_ID";
    case  3: return "MQTT_CONNECT_UNAVAILABLE";
    case  4: return "MQTT_CONNECT_BAD_CREDENTIALS";
    case  5: return "MQTT_CONNECT_UNAUTHORIZED";
    default: return "UNKNOWN";
  }
}

double distanceM(double a, double b, double c, double d) {
  const double R = 6371000.0;
  const double k = PI / 180.0;
  double x = (c - a) * k;
  double y = (d - b) * k;
  double h = sin(x / 2.0) * sin(x / 2.0) +
             cos(a * k) * cos(c * k) * sin(y / 2.0) * sin(y / 2.0);
  if (h > 1.0) h = 1.0;
  return R * 2.0 * atan2(sqrt(h), sqrt(1.0 - h));
}

void publishLocation() {
  if (!mqtt.connected()) return;
  double dist = distanceM(HOME_LAT, HOME_LON, latitude, longitude);
  float reportedSpeed = locked ? 0.0f : simulatedSpeedKmph;
  char msg[280];
  int len = snprintf(
    msg, sizeof(msg),
    "{\"latitude\":%.6f,\"longitude\":%.6f,\"speed\":%.2f,\"distance\":%.2f,\"locked\":%s,\"alert\":%s,\"source\":\"esp32\"}",
    latitude,
    longitude,
    reportedSpeed,
    dist,
    locked ? "true" : "false",
    alertActive ? "true" : "false"
  );
  if (len <= 0 || len >= (int)sizeof(msg)) {
    Serial.println("ERROR: location JSON buffer overflow");
    return;
  }
  bool ok = mqtt.publish(T_LOCATION, msg, true);
  Serial.printf("PUB %s (%s): %s\n", T_LOCATION, ok ? "OK" : "FAIL", msg);
}

void triggerAlert(const char* msg) {
  alertActive = true;
  digitalWrite(BUZZER_PIN, HIGH);
  digitalWrite(RED_LED, HIGH);
  Serial.println(msg);
  if (mqtt.connected()) {
    bool ok = mqtt.publish(T_ALERT, msg, true);
    Serial.printf("PUB %s (%s): %s\n", T_ALERT, ok ? "OK" : "FAIL", msg);
  }
  publishLocation();
}

void clearAlert() {
  alertActive = false;
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(RED_LED, LOW);
  Serial.println("ALERT CLEARED");
  if (mqtt.connected()) {
    mqtt.publish(T_ALERT, "ALERT CLEARED", true);
  }
  publishLocation();
}

void callback(char* topic, byte* payload, unsigned int len) {
  if (strcmp(topic, T_CONTROL) != 0) return;

  String cmd;
  cmd.reserve(len + 1);
  for (unsigned int i = 0; i < len; i++) {
    cmd += (char)payload[i];
  }
  cmd.trim();
  cmd.toUpperCase();

  Serial.printf("CMD %s: %s\n", topic, cmd.c_str());

  if (cmd == "LOCK") {
    locked = true;
    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(GREEN_LED, LOW);
    Serial.println("ENGINE LOCKED (SIMULATION - low-voltage relay demo only)");
    publishLocation();
  } else if (cmd == "UNLOCK") {
    locked = false;
    digitalWrite(RELAY_PIN, HIGH);
    digitalWrite(GREEN_LED, HIGH);
    Serial.println("ENGINE UNLOCKED (SIMULATION - low-voltage relay demo only)");
    publishLocation();
  } else if (cmd == "CLEAR_ALERT") {
    clearAlert();
  } else {
    Serial.printf("Ignored unknown command: %s\n", cmd.c_str());
  }
}

void startWiFiAttempt() {
  wifiAttemptCount++;
  // Try channel 6 first (fast Wokwi virtual AP), then alternate auto-scan (0) for real hardware
  int ch = (wifiAttemptCount % 2 == 1) ? WIFI_PRIMARY_CHANNEL : 0;

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.setSleep(false);
  WiFi.disconnect(false, false);

  Serial.printf("\n[WiFi] Attempt #%u -> SSID=\"%s\" channel=%d\n",
                wifiAttemptCount, WIFI_SSID, ch);

  if (ch > 0) {
    WiFi.begin(WIFI_SSID, WIFI_PASS, ch);
  } else {
    WiFi.begin(WIFI_SSID, WIFI_PASS);
  }

  wifiConnecting = true;
  wifiAttemptStart = millis();
  lastWifiDot = millis();
}

void manageWiFi() {
  wl_status_t st = WiFi.status();

  if (st == WL_CONNECTED) {
    if (!wifiWasConnected) {
      wifiWasConnected = true;
      wifiConnecting = false;
      Serial.println("\n[WiFi] CONNECTED!");
      Serial.print("[WiFi] IP Address: ");
      Serial.println(WiFi.localIP());
      Serial.print("[WiFi] Gateway:    ");
      Serial.println(WiFi.gatewayIP());
      Serial.print("[WiFi] RSSI:       ");
      Serial.print(WiFi.RSSI());
      Serial.println(" dBm");
      // Reset MQTT timer so MQTT connects immediately after Wi-Fi comes up
      lastMqttAttempt = 0;
    }
    return;
  }

  if (wifiWasConnected) {
    wifiWasConnected = false;
    Serial.printf("\n[WiFi] LOST (%s). Will reconnect...\n", wifiStatusText(st));
    lastWifiRetry = millis();
    wifiConnecting = false;
  }

  unsigned long now = millis();
  if (!wifiConnecting) {
    if (wifiAttemptCount == 0 || now - lastWifiRetry >= WIFI_RETRY_DELAY_MS) {
      startWiFiAttempt();
    }
    return;
  }

  if (now - lastWifiDot >= 500) {
    lastWifiDot = now;
    Serial.print(".");
  }

  if (now - wifiAttemptStart >= WIFI_ATTEMPT_TIMEOUT_MS) {
    Serial.printf("\n[WiFi] Timeout after %lus (status=%d %s). Retrying in %lus...\n",
                  WIFI_ATTEMPT_TIMEOUT_MS / 1000UL,
                  (int)st, wifiStatusText(st),
                  WIFI_RETRY_DELAY_MS / 1000UL);
    wifiConnecting = false;
    lastWifiRetry = now;
  }
}

void manageMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (mqtt.connected()) return;

  unsigned long now = millis();
  if (lastMqttAttempt != 0 && now - lastMqttAttempt < MQTT_RETRY_INTERVAL_MS) return;
  lastMqttAttempt = now;

  Serial.printf("[MQTT] Connecting to %s:%u as %s...\n",
                MQTT_HOST, MQTT_PORT, mqttClientId.c_str());

  if (mqtt.connect(mqttClientId.c_str())) {
    Serial.println("[MQTT] CONNECTED!");
    bool subOk = mqtt.subscribe(T_CONTROL, 1);
    Serial.printf("[MQTT] SUB %s (%s)\n", T_CONTROL, subOk ? "OK" : "FAIL");
    publishLocation();
    lastPublish = millis();
  } else {
    int st = mqtt.state();
    Serial.printf("[MQTT] Failed state=%d (%s); retrying in %lus\n",
                  st, mqttStateText(st), MQTT_RETRY_INTERVAL_MS / 1000UL);
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  // Initial safe simulation state: unlocked (relay energized), no alert
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(GREEN_LED, HIGH);

  // Unique client ID per boot prevents HiveMQ disconnects across duplicate Wokwi tabs
  char idBuf[48];
  snprintf(idBuf, sizeof(idBuf), "vt-esp32-%08lx-%04lx",
           (unsigned long)(ESP.getEfuseMac() & 0xFFFFFFFF),
           (unsigned long)(esp_random() & 0xFFFF));
  mqttClientId = String(idBuf);

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(callback);
  mqtt.setBufferSize(512);
  mqtt.setKeepAlive(30);

  Serial.println("\n==========================================");
  Serial.println("IOT VEHICLE TRACKING SYSTEM (SIMULATION)");
  Serial.println("==========================================");
  Serial.printf("MQTT Client ID: %s\n", mqttClientId.c_str());
  Serial.printf("Broker: %s:%u\n", MQTT_HOST, MQTT_PORT);
  Serial.printf("Topics: %s | %s | %s\n", T_LOCATION, T_ALERT, T_CONTROL);

  startWiFiAttempt();
}

void loop() {
  manageWiFi();
  manageMQTT();
  if (mqtt.connected()) {
    mqtt.loop();
  }

  // Pushbutton theft alert (works even while Wi-Fi/MQTT are reconnecting)
  bool button = digitalRead(BUTTON_PIN);
  if (prevButton == HIGH && button == LOW && millis() - lastButton > DEBOUNCE_MS) {
    lastButton = millis();
    triggerAlert("THEFT ALERT: pushbutton triggered");
  }
  prevButton = button;

  // Periodic simulated GPS telemetry publish every 3 seconds
  if (millis() - lastPublish >= PUBLISH_INTERVAL_MS) {
    lastPublish = millis();

    // Simulate gradual movement only when unlocked (demo only)
    if (!locked) {
      longitude += 0.00005;
    }

    double dist = distanceM(HOME_LAT, HOME_LON, latitude, longitude);
    if (dist > GEOFENCE_M && !geofenceAlertSent) {
      geofenceAlertSent = true;
      triggerAlert("GEOFENCE ALERT: vehicle outside permitted area");
    } else {
      if (dist <= GEOFENCE_M) {
        geofenceAlertSent = false;
      }
      if (mqtt.connected()) {
        publishLocation();
      }
    }
  }
}
