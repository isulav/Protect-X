#define BLYNK_TEMPLATE_ID "TMPL6LfrFCNBM"
#define BLYNK_TEMPLATE_NAME "Safety Mask"
#define BLYNK_AUTH_TOKEN "d9fDy4x97H31xGxOkDZHkROTRdaJQ-J5"

  #include <WiFi.h>
  #include <BlynkSimpleEsp32.h>
  #include <Wire.h>
  #include <MAX30105.h>
  #include <heartRate.h>
  #include <math.h>

  // =============== WIFI ===============
  char ssid[] = "SULAV-OMEN";
  char pass[] = "123456789";
  // =============== PINS ===============
  #define MQ135_PIN       34
  #define BUZZER_PIN      27
  #define VIBRATOR_PIN    26

  #define SDA_PIN         21
  #define SCL_PIN         22
  #define MPU_ADDR        0x68

  // =============== SETTINGS ===============
  #define FINGER_THRESHOLD 50000

  #define ACCEL_THRESHOLD 0.015
  #define GYRO_THRESHOLD  1.5

  #define GAS_THRESHOLD   120
  #define LOW_BPM_THRESHOLD 50
  #define STATIONARY_TIMEOUT 60000UL

  // =============== BLYNK PINS ===============
  #define VP_GAS       V1
  #define VP_MOTION    V2
  #define VP_BPM       V3
  #define VP_AX        V4
  #define VP_AY        V5
  #define VP_AZ        V6
  #define VP_FINGER    V7
  #define VP_ALERT     V8

  // =============== OBJECTS ===============
  MAX30105 particleSensor;
  BlynkTimer timer;

  // =============== BPM VARIABLES ===============
  const byte RATE_SIZE = 4;
  byte rateSpot = 0;
  byte validRateCount = 0;

  float rates[RATE_SIZE] = {0};
  float bpm = 0;
  float beatAvg = 0;

  long irValue = 0;
  bool fingerDetected = false;

  unsigned long lastBeat = 0;
  unsigned long lastValidBeat = 0;
  unsigned long lowBPMTiming = 0;
  bool lowBPMAlert = false;

  // =============== MPU VARIABLES ===============
  bool mpuReady = false;
  bool mpuReadOk = false;
  bool motionDetected = false;
  bool stationaryAlert = false;

  float ax, ay, az;
  float gx, gy, gz;

  float previousAX = 0;
  float previousAY = 0;
  float previousAZ = 0;

  float previousGX = 0;
  float previousGY = 0;
  float previousGZ = 0;

  bool firstMPUReading = true;

  unsigned long lastMPURead = 0;
  unsigned long lastMovementTime = 0;

  // =============== GAS VARIABLES ===============
  int gasValue = 0;
  bool gasAlert = false;

  // =============== ALERT VARIABLES ===============
  String currentAlert = "NORMAL";

  unsigned long lastAlertChange = 0;
  bool alertOutputState = false;

  // =================================================
  // MPU REGISTER FUNCTIONS
  // =================================================

  void writeMPU(byte reg, byte data) {
    Wire.beginTransmission(MPU_ADDR);
    Wire.write(reg);
    Wire.write(data);
    Wire.endTransmission();
  }

  byte readMPURegister(byte reg) {
    Wire.beginTransmission(MPU_ADDR);
    Wire.write(reg);

    if (Wire.endTransmission(false) != 0) {
      return 0xFF;
    }

    if (Wire.requestFrom(MPU_ADDR, (uint8_t)1, true) != 1) {
      return 0xFF;
    }

    return Wire.read();
  }

  bool initMPU() {
    Serial.println("\nInitializing MPU6050...");

    Wire.beginTransmission(MPU_ADDR);

    if (Wire.endTransmission() != 0) {
      Serial.println("MPU6050 NOT FOUND!");
      return false;
    }

    byte whoAmI = readMPURegister(0x75);

    Serial.print("MPU WHO_AM_I: 0x");
    Serial.println(whoAmI, HEX);

    if (whoAmI != 0x68 && whoAmI != 0x70) {
      Serial.println("Unexpected MPU identity!");
      return false;
    }

    writeMPU(0x6B, 0x00); // Wake up
    delay(100);

    writeMPU(0x1C, 0x00); // Accelerometer +/-2g
    writeMPU(0x1B, 0x00); // Gyroscope +/-250 degrees/sec
    writeMPU(0x1A, 0x03); // Low-pass filter

    Serial.println("MPU6050 READY!");
    return true;
  }

  // =================================================
  // READ MPU6050
  // =================================================

  bool readMPU() {

    Wire.beginTransmission(MPU_ADDR);
    Wire.write(0x3B);

    if (Wire.endTransmission(false) != 0) {
      return false;
    }

    int received = Wire.requestFrom(
      MPU_ADDR, (uint8_t)14, (uint8_t)true
    );

    if (received != 14) {
      while (Wire.available()) Wire.read();
      return false;
    }

    int16_t rawAX = Wire.read() << 8 | Wire.read();
    int16_t rawAY = Wire.read() << 8 | Wire.read();
    int16_t rawAZ = Wire.read() << 8 | Wire.read();

    Wire.read();
    Wire.read(); // Temperature

    int16_t rawGX = Wire.read() << 8 | Wire.read();
    int16_t rawGY = Wire.read() << 8 | Wire.read();
    int16_t rawGZ = Wire.read() << 8 | Wire.read();

    ax = rawAX / 16384.0;
    ay = rawAY / 16384.0;
    az = rawAZ / 16384.0;

    gx = rawGX / 131.0;
    gy = rawGY / 131.0;
    gz = rawGZ / 131.0;

    if (firstMPUReading) {

      previousAX = ax;
      previousAY = ay;
      previousAZ = az;

      previousGX = gx;
      previousGY = gy;
      previousGZ = gz;

      firstMPUReading = false;
      lastMovementTime = millis();

      return true;
    }

    float accelChange =
      fabs(ax - previousAX) +
      fabs(ay - previousAY) +
      fabs(az - previousAZ);

    float gyroChange =
      fabs(gx - previousGX) +
      fabs(gy - previousGY) +
      fabs(gz - previousGZ);

    motionDetected =
      (accelChange > ACCEL_THRESHOLD) ||
      (gyroChange > GYRO_THRESHOLD);

    if (motionDetected) {
      lastMovementTime = millis();
      stationaryAlert = false;
    }

    if (millis() - lastMovementTime >= STATIONARY_TIMEOUT) {
      stationaryAlert = true;
    }

    previousAX = ax;
    previousAY = ay;
    previousAZ = az;

    previousGX = gx;
    previousGY = gy;
    previousGZ = gz;

    return true;
  }

  // =================================================
  // BPM SENSOR
  // =================================================

  void readHeartRate() {

    irValue = particleSensor.getIR();

    fingerDetected = (irValue > FINGER_THRESHOLD);

    if (!fingerDetected) {

      bpm = 0;
      beatAvg = 0;

      validRateCount = 0;
      rateSpot = 0;

      lastBeat = 0;
      lowBPMTiming = 0;
      lowBPMAlert = false;

      for (byte i = 0; i < RATE_SIZE; i++) {
        rates[i] = 0;
      }

      return;
    }

    if (checkForBeat(irValue)) {

      unsigned long now = millis();

      if (lastBeat > 0) {

        unsigned long delta = now - lastBeat;

        float calculatedBPM = 60.0 / (delta / 1000.0);

        if (calculatedBPM >= 40 && calculatedBPM <= 180) {

          bpm = calculatedBPM;

          rates[rateSpot] = bpm;

          rateSpot++;
          rateSpot %= RATE_SIZE;

          if (validRateCount < RATE_SIZE) {
            validRateCount++;
          }

          float total = 0;

          for (byte i = 0; i < validRateCount; i++) {
            total += rates[i];
          }

          beatAvg = total / validRateCount;
          lastValidBeat = now;
        }
      }

      lastBeat = now;
    }

    if (lastValidBeat > 0 && millis() - lastValidBeat > 2500) {
      bpm = 0;
      beatAvg = 0;
      validRateCount = 0;
    }

    if (beatAvg > 0 && beatAvg < LOW_BPM_THRESHOLD) {

      if (lowBPMTiming == 0) {
        lowBPMTiming = millis();
      }

      if (millis() - lowBPMTiming >= STATIONARY_TIMEOUT) {
        lowBPMAlert = true;
      }

    } else {
      lowBPMTiming = 0;
      lowBPMAlert = false;
    }
  }

  // =================================================
  // MQ135 GAS SENSOR
  // =================================================

  void readGasSensor() {

    int rawGas = analogRead(MQ135_PIN);

    // Relative sensor indicator, not calibrated PPM
    gasValue = map(rawGas, 0, 4095, 0, 300);

    gasAlert = (gasValue >
  GAS_THRESHOLD);
  }

  // =================================================
  // BUZZER AND VIBRATOR
  // =================================================

  void handleAlerts() {

    String newAlert = "NORMAL";

    if (gasAlert) {
      newAlert = "HIGH GAS LEVEL";
    }
    else if (stationaryAlert) {
      newAlert = "NO MOVEMENT";
    }
    else if (lowBPMAlert) {
      newAlert = "LOW HEART RATE";
    }

    if (newAlert != currentAlert) {

      currentAlert = newAlert;

      Serial.print("ALERT: ");
      Serial.println(currentAlert);

      Blynk.virtualWrite(VP_ALERT, currentAlert);
    }

    unsigned long now = millis();

    if (currentAlert == "HIGH GAS LEVEL") {

      alertOutputState = ((now % 400) < 200);

    }
    else if (currentAlert == "NO MOVEMENT") {

      alertOutputState = true;

    }
    else if (currentAlert == "LOW HEART RATE") {

      alertOutputState = ((now % 1000) < 500);

    }
    else {

      alertOutputState = false;
    }

    digitalWrite(BUZZER_PIN, alertOutputState);
    digitalWrite(VIBRATOR_PIN, alertOutputState);
  }

  // =================================================
  // SEND DATA TO BLYNK
  // =================================================

  void sendSensorData() {

    readGasSensor();

    Serial.println("\n========== SAFETY MASK ==========");

    Serial.print("Gas: ");
    Serial.println(gasValue);

    Serial.print("Finger: ");
    Serial.println(fingerDetected ? "YES" : "NO");

    Serial.print("BPM: ");
    Serial.println(beatAvg);

    Serial.print("Motion: ");
    Serial.println(motionDetected ? "YES" : "NO");

    Serial.print("MPU Data: ");
    Serial.println(mpuReadOk ? "OK" : "ERROR");

    Serial.print("AX: ");
    Serial.print(ax);

    Serial.print(" AY: ");
    Serial.print(ay);

    Serial.print(" AZ: ");
    Serial.println(az);

    Serial.print("Alert: ");
    Serial.println(currentAlert);

    Serial.println("=================================");

    if (Blynk.connected()) {

      Blynk.virtualWrite(VP_GAS, gasValue);
      Blynk.virtualWrite(VP_MOTION, motionDetected ? 1 : 0);
      Blynk.virtualWrite(VP_BPM, beatAvg);
      Blynk.virtualWrite(VP_AX, ax);
      Blynk.virtualWrite(VP_AY, ay);
      Blynk.virtualWrite(VP_AZ, az);
      Blynk.virtualWrite(VP_FINGER, fingerDetected ? 1 : 0);
    }
  }

  // =================================================
  // CONNECTION MANAGEMENT
  // =================================================

  void checkConnections() {

    if (WiFi.status() != WL_CONNECTED) {
      WiFi.reconnect();
    }

    if (WiFi.status() == WL_CONNECTED && !Blynk.connected()) {
      Blynk.connect(500);
    }
  }

  // =================================================
  // SETUP
  // =================================================

  void setup() {

    Serial.begin(115200);
    delay(1000);

    Serial.println("\nSAFETY SMART MASK STARTING...");

    pinMode(BUZZER_PIN, OUTPUT);
    pinMode(VIBRATOR_PIN, OUTPUT);

    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(VIBRATOR_PIN, LOW);

    analogReadResolution(12);
    analogSetPinAttenuation(MQ135_PIN, ADC_11db);

    Wire.begin(SDA_PIN, SCL_PIN);
    Wire.setClock(100000);

    mpuReady = initMPU();

    Serial.println("\nInitializing MH-ET LIVE...");

    if (!particleSensor.begin(Wire, I2C_SPEED_STANDARD)) {

      Serial.println("MH-ET LIVE NOT FOUND!");

      while (true) {
        delay(1000);
      }
    }

    particleSensor.setup();
    particleSensor.setPulseAmplitudeRed(0x1F);
    particleSensor.setPulseAmplitudeIR(0x1F);
    particleSensor.setPulseAmplitudeGreen(0);

    Serial.println("MH-ET LIVE READY!");

    WiFi.mode(WIFI_STA);
    WiFi.begin(ssid, pass);

    Blynk.config(BLYNK_AUTH_TOKEN);

    timer.setInterval(1000L, sendSensorData);
    timer.setInterval(1000L, handleAlerts);
    timer.setInterval(5000L, checkConnections);

    lastMovementTime = millis();

    Serial.println("\nSAFETY MASK INITIALIZED!");
  }

  // =================================================
  // MAIN LOOP
  // =================================================

  void loop() {

    readHeartRate();

    if (mpuReady && millis() - lastMPURead >= 100) {

      lastMPURead = millis();

      mpuReadOk = readMPU();

      if (!mpuReadOk) {
        motionDetected = false;
      }
    }

    Blynk.run();
    timer.run();
  }