#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <time.h>

#define BASE "kit-esp32/09/b"
#define SOURCE "simulated"

const int PINS[3] = {2, 4, 5};
bool on[3] = {false, false, false};
WiFiClient net;
PubSubClient mqtt(net);
unsigned long lastTry = 0, lastSend = 0;

void sendState(int i) {
  time_t now = time(nullptr);
  if (now < 1700000000) return;
  char ts[25], out[200];
  strftime(ts, sizeof(ts), "%Y-%m-%dT%H:%M:%SZ", gmtime(&now));
  JsonDocument doc;
  doc["deviceId"] = String("led") + (i + 1);
  doc["state"] = on[i] ? "ON" : "OFF";
  doc["source"] = SOURCE;
  doc["timestamp"] = ts;
  serializeJson(doc, out);
  mqtt.publish(BASE "/telemetry", out);
}

void onCommand(char* topic, byte* payload, unsigned int len) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, len)) return;
  String id = doc["deviceId"] | "";
  String action = doc["action"] | "";
  if (action != "ON" && action != "OFF") return;
  for (int i = 0; i < 3; i++) {
    if (id == String("led") + (i + 1)) {
      on[i] = action == "ON";
      digitalWrite(PINS[i], on[i]);
      Serial.println("Command OK " + id + " " + action);
      sendState(i);
    }
  }
}

void setup() {
  Serial.begin(115200);
  for (int p : PINS) pinMode(p, OUTPUT);
  WiFi.begin("Wokwi-GUEST", "", 6);
  configTime(0, 0, "pool.ntp.org");
  mqtt.setServer("broker.emqx.io", 1883);
  mqtt.setKeepAlive(60);
  mqtt.setCallback(onCommand);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) return;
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
    for (int i = 0; i < 3; i++) sendState(i);
  }
}