#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <time.h>

#define BASE "kit-esp32/09/b"
#define SOURCE "real"

const char* WIFI_SSID = "test";
const char* WIFI_PASS = "12345678";

const int PINS[2] = {2, 4};              // rouge, verte : salon
const int LED_PORTE = 5;                 // jaune : capteur seulement
const int TRIG = 18, ECHO = 19;
const float SEUIL_CM = 100;
const unsigned long DUREE_MS = 30000;

int level[2] = {0, 0};
bool doorOpen = false;
WiFiClient net;
PubSubClient mqtt(net);
unsigned long lastTry = 0, lastSend = 0, lastRead = 0, lastSeen = 0;

void publishState(const String& id, const char* state, int lvl = -1) {
  time_t now = time(nullptr);
  char ts[25], out[200];
  strftime(ts, sizeof(ts), "%Y-%m-%dT%H:%M:%SZ", gmtime(&now));
  JsonDocument doc;
  doc["deviceId"] = id;
  doc["state"] = state;
  if (lvl >= 0) doc["level"] = lvl;
  doc["source"] = SOURCE;
  doc["timestamp"] = ts;
  serializeJson(doc, out);
  mqtt.publish(BASE "/telemetry", out);
}

void sendState(int i) {
  publishState(String("led") + (i + 1), level[i] > 0 ? "ON" : "OFF", level[i]);
}

float distanceCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duration = pulseIn(ECHO, HIGH, 30000);
  return duration == 0 ? 999 : duration * 0.0343 / 2;
}

void readSensor() {
  if (millis() - lastRead < 500) return;
  lastRead = millis();
  float d = distanceCm();
  bool open = doorOpen ? (d < SEUIL_CM + 20) : (d < SEUIL_CM - 20);
  if (open) {
    lastSeen = millis();
    digitalWrite(LED_PORTE, HIGH);
  } else if (millis() - lastSeen >= DUREE_MS) {
    digitalWrite(LED_PORTE, LOW);
  }
  if (open != doorOpen) {
    doorOpen = open;
    Serial.println(open ? "Porte OPEN" : "Porte CLOSED");
    publishState("door1", open ? "OPEN" : "CLOSED");
  }
}

void onCommand(char* topic, byte* payload, unsigned int len) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, len)) return;
  String id = doc["deviceId"] | "";
  String action = doc["action"] | "";
  if (action != "ON" && action != "OFF") return;
  int lvl = doc["level"] | (action == "ON" ? 100 : 0);
  lvl = constrain(lvl, 0, 100);
  for (int i = 0; i < 2; i++) {
    if (id == String("led") + (i + 1)) {
      level[i] = lvl;
      analogWrite(PINS[i], map(lvl, 0, 100, 0, 255));
      Serial.println("Command OK " + id + " " + String(lvl) + "%");
      sendState(i);
    }
  }
}

void setup() {
  Serial.begin(115200);
  for (int p : PINS) pinMode(p, OUTPUT);
  pinMode(LED_PORTE, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" WiFi OK");

  configTime(0, 0, "pool.ntp.org");
  mqtt.setServer("broker.emqx.io", 1883);
  mqtt.setKeepAlive(60);
  mqtt.setCallback(onCommand);
}

void loop() {
  readSensor();

  if (WiFi.status() != WL_CONNECTED) {
    if (millis() - lastTry >= 5000) {
      lastTry = millis();
      WiFi.reconnect();
    }
    return;
  }

  if (!mqtt.connected()) {
    if (millis() - lastTry < 5000) return;
    lastTry = millis();
    String id = "esp32-" + String(esp_random(), HEX);
    if (mqtt.connect(id.c_str(), BASE "/status", 1, true, "offline")) {
      mqtt.publish(BASE "/status", "online", true);
      mqtt.subscribe(BASE "/command");
      Serial.println("MQTT connected");
    }
    return;
  }

  mqtt.loop();
  if (millis() - lastSend >= 5000) {
    lastSend = millis();
    for (int i = 0; i < 2; i++) sendState(i);
    publishState("door1", doorOpen ? "OPEN" : "CLOSED");
  }
}