#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <time.h>

#define BASE "kit-esp32/NN/A/teamXX-9431"

const int PINS[3] = {2, 4, 5};
WiFiClient net;
PubSubClient mqtt(net);
unsigned long lastTry = 0, lastSend = 0;

void onCommand(char* topic, byte* payload, unsigned int len) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, len)) return;
  if (!doc["led"].is<int>() || !doc["level"].is<int>()) return;
  int led = doc["led"], level = doc["level"];
  if (led < 0 || led > 2 || level < 0 || level > 100) return;
  analogWrite(PINS[led], map(level, 0, 100, 0, 255));
  Serial.println("Command OK");
}

void setup() {
  Serial.begin(115200);
  for (int p : PINS) pinMode(p, OUTPUT);
  WiFi.begin("Wokwi-GUEST", "", 6);
  configTime(0, 0, "pool.ntp.org");
  mqtt.setServer("test.mosquitto.org", 1883);
  mqtt.setBufferSize(512);
  mqtt.setCallback(onCommand);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi...");
    delay(500);
    return;
  }

  if (!mqtt.connected()) {
    if (millis() - lastTry < 5000) return;
    lastTry = millis();
    Serial.println("WiFi OK, connecting MQTT...");
        String id = "esp32-" + String(esp_random(), HEX);
    if (mqtt.connect(id.c_str(), BASE "/status", 1, true, "offline")) {
      mqtt.publish(BASE "/status", "online", true);
      mqtt.subscribe(BASE "/cmd");
      Serial.println("MQTT connected");
    } else {
      Serial.print("MQTT error: ");
      Serial.println(mqtt.state());
    }
    return;
  }
  mqtt.loop();

  if (millis() - lastSend >= 5000) {
    lastSend = millis();
    char ts[25];
    time_t now = time(nullptr);
    strftime(ts, sizeof(ts), "%Y-%m-%dT%H:%M:%SZ", gmtime(&now));
    JsonDocument doc;
    doc["deviceId"] = "esp32-01";
    doc["timestamp"] = ts;
    doc["source"] = "simulated";
    doc["temperature"] = random(180, 300) / 10.0;
    char out[256];
    serializeJson(doc, out);
    mqtt.publish(BASE "/telemetry", out);
    Serial.println(out);
  }
}