🛡️ ProtectX – IoT-Based Smart Safety Mask
---

## 📌 Project Overview

**ProtectX** is an IoT-based Smart Safety Mask developed to enhance the safety and well-being of garbage collectors and workers operating in environments where they may be exposed to polluted air and physically demanding working conditions.

Traditional protective masks mainly provide physical protection but do not offer real-time environmental monitoring or worker activity monitoring.

ProtectX addresses this challenge by integrating multiple sensors with an ESP32 microcontroller to monitor environmental air-quality-related readings, heart-rate information, and worker movement.

The system processes sensor data and provides local notifications through a buzzer and vibration motor when configured warning conditions are detected.

Using Wi-Fi connectivity and the Blynk IoT platform, the system also enables remote monitoring of available sensor readings through a dashboard.

The primary objective of ProtectX is to combine wearable safety technology and the Internet of Things to support smarter workplace safety monitoring.

## 🎯 Project Objectives

- Monitor environmental air-quality-related conditions using the MQ-135 sensor.
- Monitor worker heart-rate readings using a MAX30102-compatible pulse sensor.
- Detect worker movement and inactivity using the MPU6050 sensor.
- Provide immediate warning notifications through a buzzer and vibration motor.
- Collect and process real-time sensor data using ESP32.
- Transmit sensor information through Wi-Fi connectivity.
- Display available sensor readings through the Blynk IoT dashboard.
- Develop a portable and wearable smart safety monitoring prototype.
- Explore remote monitoring capabilities for workplace safety management.

## 🏗️ System Architecture

ProtectX consists of three major functional components:

### 1. IoT Hardware – ESP32

The ESP32 acts as the central controller of the ProtectX system.

It collects sensor readings, processes the information, evaluates configured safety conditions, controls warning devices, and communicates with the Blynk IoT platform through Wi-Fi.

**Hardware Components:**

| Component                  | Purpose                                         |
| -------------------------- | ----------------------------------------------- |
| ESP32                      | Main microcontroller and wireless communication |
| MQ-135                     | Environmental air-quality-related monitoring    |
| MAX30102-Compatible Sensor | Heart-rate monitoring                           |
| MPU6050                    | Motion and inactivity detection                 |
| Buzzer                     | Audio warning notifications                     |
| Vibration Motor            | Physical warning notifications                  |
| Rechargeable Battery       | Portable power supply                           |
| Smart Mask Structure       | Wearable hardware integration                   |

### 2. IoT Monitoring – Blynk Platform

Blynk IoT provides a remote monitoring interface for the ProtectX prototype.

The ESP32 transmits available sensor information to the Blynk platform through Wi-Fi.

**Dashboard Responsibilities:**

- Display heart-rate readings.
- Display environmental sensor readings.
- Show movement detection status.
- Display finger detection status.
- Monitor device connectivity.
- Display available warning and notification statuses.

**Technologies:**

- Blynk IoT
- ESP32 Wi-Fi
- Virtual Pins
- Real-Time Dashboard
- Wireless Data Communication

### 3. Local Alert and Notification System

ProtectX includes a local notification system to alert workers when configured warning conditions are detected.

**Alert Responsibilities:**

- Generate audio warnings through the buzzer.
- Activate vibration notifications.
- Respond to configured environmental thresholds.
- Detect extended periods of inactivity.
- Respond to configured low heart-rate conditions.

The alert system is controlled directly by the ESP32, allowing local notifications without depending entirely on remote dashboard access.

## 🔌 IoT Sensor Monitoring Features

### 1. Air Quality Monitoring

The MQ-135 sensor is used to monitor changes in environmental air-quality-related readings.

**Features:**

- Collects analog sensor readings.
- Monitors changes in surrounding air conditions.
- Compares readings against a configured threshold.
- Triggers a warning when the configured threshold is exceeded.

### 2. Heart Rate Monitoring

The MAX30102-compatible pulse sensor is used to collect pulse-related information.

**Features:**

- Detects finger presence.
- Collects infrared sensor readings.
- Calculates heart-rate information using the configured firmware algorithm.
- Monitors readings against a configured low-heart-rate threshold.

### 3. Motion and Inactivity Detection

The MPU6050 sensor combines an accelerometer and gyroscope to detect movement and changes in orientation.

**Features:**

- Detects worker movement.
- Identifies movement and stationary conditions.
- Monitors extended inactivity.
- Generates configured inactivity warnings.

### 4. Smart Alert System

The ESP32 controls the buzzer and vibration motor based on configured warning conditions.

**Alert Conditions:**

- High air-quality sensor readings.
- Low heart-rate readings.
- Extended periods without detected movement.

**Notification Methods:**

- Audio notification through the buzzer.
- Physical notification through the vibration motor.

## 📊 Sensor Data and Monitoring

ProtectX is designed to collect and monitor the following information:

| Monitoring Category | Sensor              | Information                   |
| ------------------- | ------------------- | ----------------------------- |
| Environmental       | MQ-135              | Analog sensor readings        |
| Health-related      | MAX30102-Compatible | Heart-rate readings           |
| Finger Detection    | MAX30102-Compatible | Finger presence status        |
| Movement            | MPU6050             | Motion status                 |
| Inactivity          | MPU6050             | Stationary duration           |
| Device Status       | ESP32               | Wi-Fi and connectivity status |

The collected information is processed by the ESP32 and made available through the monitoring interface according to the firmware configuration.

## 🖥️ Blynk Dashboard Features

The Blynk dashboard provides a centralized interface for remotely monitoring ProtectX.

**Dashboard Monitoring:**

- **Heart Rate:** Displays calculated BPM readings.
- **Air Quality:** Displays MQ-135 sensor values.
- **Motion Status:** Shows whether movement is detected.
- **Finger Detection:** Indicates whether a finger is detected by the pulse sensor.
- **Device Connectivity:** Displays the ESP32 connection status.
- **Vibration Status:** Displays the configured vibration alert state.

The dashboard allows authorized users to monitor the available information without physically accessing the mask.

## 🔄 Data Communication

ProtectX uses Wi-Fi communication to transfer sensor information from the ESP32 to the Blynk IoT platform.

**Communication Workflow:**

1. Sensors collect environmental and worker-related readings.
2. ESP32 receives the sensor information.
3. The ESP32 processes the readings.
4. Configured alert conditions are evaluated.
5. Local warning devices are activated when necessary.
6. Available sensor information is transmitted through Wi-Fi.
7. Blynk receives the transmitted information.
8. The dashboard displays the available monitoring information.

**Communication Technologies:**

- ESP32 Wi-Fi
- Blynk IoT
- Virtual Pins
- Wireless Sensor Data Transmission

## 🧠 Alert Detection Workflow

The alert detection process works independently of the remote dashboard.

1. The sensors continuously collect available readings.
2. ESP32 processes the incoming sensor data.
3. The system compares readings against configured thresholds.
4. The firmware identifies whether a warning condition exists.
5. The buzzer or vibration motor is activated according to the configured alert logic.
6. The system continues monitoring sensor conditions.

**Example Warning Conditions:**

| Condition              | System Response     |
| ---------------------- | ------------------- |
| High MQ-135 reading    | Configured warning  |
| Low BPM reading        | Configured warning  |
| Extended inactivity    | Configured warning  |
| Normal sensor readings | Continue monitoring |

Actual thresholds and timing depend on the uploaded firmware.

## 🛠️ Technology Stack

| Category                 | Technologies               |
| ------------------------ | -------------------------- |
| IoT Hardware             | ESP32                      |
| Embedded Programming     | C++                        |
| Development Environment  | Arduino IDE                |
| Environmental Monitoring | MQ-135                     |
| Heart Rate Monitoring    | MAX30102-Compatible Sensor |
| Motion Detection         | MPU6050                    |
| Wireless Communication   | Wi-Fi                      |
| IoT Platform             | Blynk                      |
| Notification             | Buzzer and Vibration Motor |
| Data Monitoring          | Blynk Dashboard            |

## 📂 Project Structure

The GitHub repository contains the following main project directories:

```text
Protect-X/
│
├── Protect X/
│   └── Smart Safety Mask
│       ├── ESP32 Firmware
│       ├── Sensor Integration
│       ├── Alert System
│       └── IoT Monitoring
│
├── smarthome/
│   └── Smart Home Automation
│       ├── ESP32 Firmware
│       ├── Sensor Integration
│       └── Automation System
│
└── README.md
```

**Note:** Protect X is the primary Smart Safety Mask project. The `smarthome` directory contains a separate IoT home automation project.

## 🚀 Installation and Setup

### 1. ESP32 Development Setup

1. Download and install Arduino IDE.
2. Install ESP32 board support.
3. Connect the ESP32 development board to your computer.
4. Select the appropriate ESP32 board and COM port.
5. Open the ProtectX firmware file.

### 2. Install Required Libraries

Install the required libraries through Arduino IDE Library Manager, according to the firmware imports.

Common libraries include:

- SparkFun MAX3010x Sensor Library.
- Adafruit MPU6050.
- Adafruit Unified Sensor.
- Adafruit BusIO.
- Blynk Library.

The MQ-135 analog input can be read using the ESP32 ADC functions without requiring a dedicated library.

### 3. Hardware Connections

Connect the components according to the following prototype pin configuration.

| Component               | ESP32 Pin |
| ----------------------- | --------- |
| MQ-135 Analog Output    | GPIO 34   |
| Buzzer                  | GPIO 27   |
| Vibration Motor Control | GPIO 26   |
| Pulse Sensor SDA        | GPIO 21   |
| Pulse Sensor SCL        | GPIO 22   |
| MPU6050 SDA             | GPIO 21   |
| MPU6050 SCL             | GPIO 22   |

**Important:** GPIO 21 and GPIO 22 are shared I²C connections. The MAX30102-compatible module and MPU6050 use the same I²C bus with their respective device addresses.

Use an appropriate transistor or motor driver for the vibration motor rather than powering it directly from an ESP32 GPIO.

### 4. Configure Blynk IoT

1. Create an account on Blynk IoT.
2. Create a new device template.
3. Configure the required virtual pins.
4. Obtain the Blynk Template ID and Authentication Token.
5. Add the credentials to your ESP32 firmware.

Example configuration:

```cpp
#define BLYNK_TEMPLATE_ID "YOUR_TEMPLATE_ID"
#define BLYNK_TEMPLATE_NAME "ProtectX"
#define BLYNK_AUTH_TOKEN "YOUR_AUTH_TOKEN"

char ssid[] = "YOUR_WIFI_NAME";
char pass[] = "YOUR_WIFI_PASSWORD";
```

### 5. Upload the Firmware

1. Verify all hardware connections.
2. Configure the Wi-Fi credentials.
3. Configure Blynk credentials.
4. Compile the firmware.
5. Upload the code to ESP32.
6. Open the Serial Monitor.
7. Verify sensor readings and Wi-Fi connectivity.

### 6. Monitor the System

Open the Blynk dashboard and verify that the ESP32 is connected.

Check the available sensor readings, motion status, and notification states.

## 🔐 Security and Configuration

ProtectX uses wireless communication to transmit sensor information.

For secure configuration:

- Keep Wi-Fi passwords private.
- Never publish Blynk authentication tokens.
- Use private configuration files for sensitive credentials.
- Restrict dashboard access to authorized users.
- Use appropriate authentication and communication security.

## 🔮 Future Improvements

ProtectX can be improved through additional features and advanced IoT integration.

- Development of a dedicated mobile application.
- GPS-based worker location tracking.
- Emergency SOS notification functionality.
- Cloud-based sensor data storage.
- Centralized supervisor monitoring dashboard.
- Historical sensor data analysis.
- Improved rechargeable battery management.
- Enhanced wearable mask design.
- Integration with additional calibrated environmental sensors.
- Remote notifications for safety-related events.
- Secure communication between workers and organizations.

## 🌍 Expected Impact

ProtectX aims to improve workplace safety awareness through wearable IoT technology.

By combining environmental monitoring, heart-rate monitoring, motion detection, and wireless communication, the project provides a prototype approach to monitoring potentially hazardous working conditions.

The system aims to:

- Support better environmental awareness.
- Provide workers with immediate local warnings.
- Enable remote monitoring of available sensor readings.
- Encourage the adoption of IoT-based workplace safety solutions.
- Explore smarter safety management for garbage collectors and sanitation workers.

## ⚠️ Limitations and Safety Notice

ProtectX is an academic and experimental prototype.

- MQ-135 readings are not certified measurements of individual toxic gases.
- The pulse sensor is not a medical-grade heart-rate monitoring device.
- Motion detection does not establish whether a worker is medically safe.
- Sensor accuracy depends on calibration and environmental conditions.
- Wi-Fi-based remote monitoring depends on network availability.
- The prototype has not been certified as respiratory protective equipment.

ProtectX must not replace certified protective masks, occupational safety procedures, professional medical devices, or emergency response systems.

## 👨‍💻 Development Team

**Project Name:** ProtectX – Smart Safety Mask

**Project Category:** Internet of Things (IoT)

**Project Type:** Academic / Field Project

**Academic Program:** Bachelor of Information and Communication Technology (BICT)

**Institution:** Virinchi College

**Project Team:**

-Project Name: Protect X

Project Type: IoT-Based Smart Safety Mask (Hardware and Software Prototype)

Developed as: Academic / Innovation Project – BICT, Seventh Semester

Institution: Virinchi College


---

## 📜 License

This project is developed for academic, educational, and research purposes.

A formal open-source license can be added to define the permissions for using, modifying, and distributing the project.

---

\<p align="center">   \<strong>ProtectX – Smart Protection for a Safer Tomorrow. 🛡️\</strong>   \<br/>   Connecting IoT Technology with Workplace Safety. \</p>

\<p align="center">   Developed with ❤️ by the ProtectX Project Team. \</p>

\<p align="center">
&#x20; \<a href="[https://github.com/isulav/Protect-X](https://github.com/isulav/Protect-X)">View Project on GitHub\</a>
\</p>
