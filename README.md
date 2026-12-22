<div align="center">

<img src="assets/images/banner.svg" alt="IoT Vehicle Tracking and Theft Prevention System Banner" width="100%"/>

# IoT Vehicle Tracking & Theft Prevention System

**Real-time ESP32 vehicle tracking, 200 m geofence monitoring, theft alerts, and remote lock/unlock simulation using MQTT and Node-RED Dashboard 2.0.**

[![ESP32](https://img.shields.io/badge/Hardware-ESP32%20DevKitC%20v4-0b1712?style=for-the-badge&logo=espressif&logoColor=9dff42)](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/)
[![Wokwi](https://img.shields.io/badge/Simulation-Wokwi-0b1712?style=for-the-badge&logo=arduino&logoColor=9dff42)](https://wokwi.com/projects/484079818760085505)
[![MQTT](https://img.shields.io/badge/Protocol-MQTT%20%28HiveMQ%29-0b1712?style=for-the-badge&logo=eclipsemosquitto&logoColor=9dff42)](https://www.hivemq.com/demos/websocket-client/)
[![Node-RED](https://img.shields.io/badge/Backend-Node--RED-8f0000?style=for-the-badge&logo=nodered&logoColor=white)](https://nodered.org/)
[![Dashboard 2.0](https://img.shields.io/badge/UI-FlowFuse%20Dashboard%202.0-0b1712?style=for-the-badge&logo=vuedotjs&logoColor=9dff42)](https://dashboard.flowfuse.com/)
[![Leaflet](https://img.shields.io/badge/Map-Leaflet%20%2B%20OSM-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

[Live Demo & Simulation](#live-demo--simulation) •
[Architecture](#6-system-architecture) •
[Screenshots](#17-screenshots-and-visual-demonstrations) •
[Setup Guide](#18-installation-and-setup-instructions) •
[Testing](#16-simulation-and-testing)

</div>

---

> [!IMPORTANT]
> **Honest Scope & Safety Notice:** This repository implements a **working software and Wokwi hardware simulation prototype**. GPS coordinates and vehicle speed are **simulated in ESP32 firmware** (no physical NEO-6M receiver is attached in Wokwi), the relay output on `GPIO 25` is a **low-voltage demonstration simulation** (never connect it to a real vehicle ignition, starter, or immobilizer), and the public `broker.hivemq.com:1883` MQTT broker is **unauthenticated and unencrypted** (for demo data only).

---

## Table of Contents

1. [Project Title and Introduction](#1-project-title-and-introduction)
2. [Project Overview](#2-project-overview)
3. [Problem Statement](#3-problem-statement)
4. [Project Objectives](#4-project-objectives)
5. [Key Features](#5-key-features)
6. [System Architecture](#6-system-architecture)
7. [Hardware Requirements](#7-hardware-requirements)
8. [Software and Technologies Used](#8-software-and-technologies-used)
9. [Working Principle](#9-working-principle)
10. [Circuit Diagram and Hardware Connections](#10-circuit-diagram-and-hardware-connections)
11. [ESP32 Programming and Implementation](#11-esp32-programming-and-implementation)
12. [GPS Tracking Functionality](#12-gps-tracking-functionality)
13. [Node-RED Integration](#13-node-red-integration)
14. [Real-Time Vehicle Tracking Dashboard](#14-real-time-vehicle-tracking-dashboard)
15. [Theft Detection and Security Mechanism](#15-theft-detection-and-security-mechanism)
16. [Simulation and Testing](#16-simulation-and-testing)
17. [Screenshots and Visual Demonstrations](#17-screenshots-and-visual-demonstrations)
18. [Installation and Setup Instructions](#18-installation-and-setup-instructions)
19. [How to Run the Project](#19-how-to-run-the-project)
20. [Project Workflow](#20-project-workflow)
21. [Future Enhancements](#21-future-enhancements)
22. [Applications](#22-applications)
23. [Contributors and Acknowledgements](#23-contributors-and-acknowledgements)
24. [License](#24-license)

---

## Live Demo & Simulation

| Resource | Link | Availability |
| :--- | :--- | :--- |
| **Wokwi ESP32 Simulation** | [https://wokwi.com/projects/484079818760085505](https://wokwi.com/projects/484079818760085505) | Public browser simulation |
| **GitHub Repository** | [https://github.com/JanaviTrivedi-art/IoT-Vehicle-Tracking-Theft-Prevention-System](https://github.com/JanaviTrivedi-art/IoT-Vehicle-Tracking-Theft-Prevention-System) | Public source code |
| **HiveMQ WebSocket Test Client** | [https://www.hivemq.com/demos/websocket-client/](https://www.hivemq.com/demos/websocket-client/) | Public MQTT test client |
| **Node-RED Command Centre** | `http://localhost:1880/dashboard/tracking` | **Local only** (not publicly hosted) |
| **Node-RED Classic View** | `http://localhost:1880/dashboard/vehicle` | **Local only** (preserved alternate view) |
| **Node-RED Flow Editor** | `http://localhost:1880` | **Local only** |

> **Note on Local Dashboard URL:** `http://localhost:1880/dashboard/tracking` runs on the developer's local Node-RED instance and is **not accessible over the public internet**. To make it publicly accessible in the future, deploy Node-RED + `@flowfuse/node-red-dashboard` to a cloud host (e.g., FlowFuse Cloud, Render, Railway, or a Linux VPS behind HTTPS) and protect both the editor and dashboard with authentication (`adminAuth`) and a private TLS MQTT broker.

---

## 1. Project Title and Introduction

**IoT Vehicle Tracking & Theft Prevention System** is an end-to-end embedded IoT prototype combining an **ESP32 microcontroller** (simulated in Wokwi), **MQTT messaging** (HiveMQ public broker), **Node-RED** backend processing, and a custom **FlowFuse Dashboard 2.0** web interface with an interactive **Leaflet / OpenStreetMap** map.

It demonstrates how vehicle telemetry (latitude, longitude, speed, distance from home, lock state, and alert state) can be streamed in real time, checked against a configurable **200-metre geofence**, monitored through a responsive browser dashboard, and paired with instant theft alerts and remote lock/unlock demonstration controls.

---

## 2. Project Overview

| Attribute | Implementation Detail |
| :--- | :--- |
| **Microcontroller** | ESP32 DevKitC v4 (`esp32dev`, Arduino framework via PlatformIO / Wokwi) |
| **Communication Protocol** | MQTT v3.1.1 over TCP (`broker.hivemq.com:1883`) |
| **Telemetry Interval** | Every 3 seconds (plus immediate publish on control commands or alerts) |
| **Home Reference Coordinates** | `22.0797° N, 82.1391° E` (Bilaspur, Chhattisgarh, India) |
| **Geofence Radius** | `200.0` metres (calculated using the Haversine formula) |
| **Backend & Flow Engine** | Node-RED with Flow Context state caching (`vtState`) |
| **Dashboard Stack** | `@flowfuse/node-red-dashboard` v2.0 (Vue 3 `ui-template`), HTML/CSS/JS, Leaflet 1.9.4, OpenStreetMap |
| **Security Actions (Simulated)** | Pushbutton theft alert, geofence breach alert, `LOCK`, `UNLOCK`, `CLEAR_ALERT` |
| **Verification Status** | Firmware compiled cleanly (`pio run`); MQTT → Node-RED pipeline verified; UI screenshots captured live |

---

## 3. Problem Statement

Conventional vehicle security systems rely largely on standalone mechanical locks or audible alarms that cannot notify an owner remotely when a vehicle is moved without authorization. Many commercial GPS trackers are proprietary, subscription-based, and opaque to customize for educational or small-fleet prototypes.

There is a need for a transparent, low-cost, open-architecture IoT prototype capable of:
- Streaming vehicle position, speed, and perimeter status continuously over lightweight protocols.
- Detecting unauthorized tampering or exit from a designated safe zone (geofence).
- Allowing owners to inspect location history, recent alerts, and trigger demonstration lock/clear commands from a clean browser interface.

---

## 4. Project Objectives

1. Build an ESP32-based telemetry and security node simulated in Wokwi and compilable locally with PlatformIO.
2. Establish reliable, non-blocking Wi-Fi (`Wokwi-GUEST`, channel 6) and MQTT (`broker.hivemq.com:1883`) connectivity with unique client IDs to eliminate connect/disconnect loops.
3. Implement Haversine distance computation and automatic **200 m geofence** monitoring.
4. Process, validate, and cache MQTT telemetry, alerts, and trip history inside Node-RED.
5. Present live vehicle position on an interactive **India / street-level OpenStreetMap** dashboard alongside speed, coordinates, distance, geofence status, recent alerts, and trip history.
6. Clearly distinguish **live ESP32 telemetry** from **cached/offline data** and clearly label **simulated relay controls**.
7. Provide bidirectional remote control (`LOCK`, `UNLOCK`, `CLEAR_ALERT`) via `vehicle123/control`.

---

## 5. Key Features

### Implemented Features
- **Live Telemetry Cards:** Real-time Vehicle Speed (`km/h` with progress bar), Latitude, Longitude, and Distance from Home (`m` / `km`).
- **Interactive India & Street Map:** Leaflet + OpenStreetMap map with dark cyber-green styling, **INDIA** overview / **VEHICLE** close-up buttons, Home marker, dashed **200 m geofence circle**, live route polyline, and pulsing vehicle marker (green inside perimeter, red on breach/alert).
- **200 m Geofence Detection:** Computes distance using the Haversine formula in firmware (with a **server-side fallback** inside Node-RED if an older sketch omits `distance`).
- **Theft & Perimeter Alerts:** Pushbutton trigger (`GPIO 13`) and geofence breach events drive the buzzer, Red LED, Node-RED popup toast notifications, and the **Recent Alerts** log (last 10 events).
- **Remote Control Commands (Simulation):** One-click **LOCK**, **UNLOCK**, and **CLEAR ALERT** buttons publish non-retained commands to `vehicle123/control` with instant command feedback.
- **Trip History Log:** Records incoming MQTT coordinates in a scrollable table (up to 20 points cached in Node-RED) with timestamp, lat/lon, speed, distance, and color-coded `INSIDE` / `OUTSIDE` badges.
- **Live vs. Cached Telemetry Detection:** Separate header pills for **`BROKER`** (Node-RED ↔ HiveMQ) and **`ESP32 LIVE`** (`LIVE ESP32 OK`, `LIVE MQTT OK`, `CACHED DATA`, `OFFLINE / STALE`, `WAITING FOR ESP32`), plus an amber warning banner when telemetry stops for >15 seconds.
- **Snapshot Caching on Refresh:** Node-RED stores the latest state, last 10 alerts, and last 20 trip points in `flow.vtState` and replays them automatically when the dashboard opens or refreshes.
- **Dual Preserved Dashboard Views:** Custom dark **Command Centre** (`/dashboard/tracking`) plus classic widget-based view (`/dashboard/vehicle`) sharing a single auto-unique MQTT broker connection.

### Planned / Future Hardware Features
- Physical **NEO-6M GPS module** UART parsing (TinyGPS++).
- Physical vibration / tilt / door-open sensor inputs.
- Private authenticated TLS MQTT broker + HTTPS cloud deployment.
- Persistent database storage (SQLite / InfluxDB / PostgreSQL).

---

## 6. System Architecture

![System Architecture Diagram](assets/diagrams/system-architecture.svg)

### Architecture Summary

```text
Simulated GPS + Pushbutton (GPIO 13)
        │
        ▼
ESP32 DevKitC v4 (Wokwi / PlatformIO)
  ├── Haversine distance & 200 m geofence evaluation
  ├── PubSubClient MQTT (unique boot client ID)
  └── Local demo outputs: Relay (25), Buzzer (26), Red LED (27), Green LED (14)
        │
        │  vehicle123/location (JSON, retained)
        │  vehicle123/alert    (text, retained)
        ▼
HiveMQ Public MQTT Broker (broker.hivemq.com:1883)
        │  ▲
        │  └── vehicle123/control (LOCK / UNLOCK / CLEAR_ALERT, not retained)
        ▼
Node-RED Flow Engine (Shared Broker, Auto-Unique Client ID)
  ├── JSON parsing & strict field validation (+ Haversine fallback)
  ├── Flow context state cache (vtState: location, alerts, tripHistory, mqtt)
  └── Command allowlist router & snapshot replay
        │
        ▼
FlowFuse Dashboard 2.0 (User Monitoring)
  ├── Command Centre (/dashboard/tracking) — Custom Vue + Leaflet/OSM
  └── Classic View   (/dashboard/vehicle)  — Gauges, Text, Chart, Buttons
```

---

## 7. Hardware Requirements

### Used in Current Wokwi Simulation (`wokwi/diagram.json`)

| Component | Qty | Role in Simulation | Pin Connection |
| :--- | :---: | :--- | :--- |
| **ESP32 DevKitC v4** | 1 | Main microcontroller with Wi-Fi | — |
| **Relay Module** | 1 | Simulated engine lock/unlock output (Active LOW) | `IN → GPIO 25`, `VCC → 5V`, `GND → GND.1` |
| **Piezo Buzzer** | 1 | Audible theft/geofence alarm | `Pin 2 → GPIO 26`, `Pin 1 → GND.2` |
| **Red LED + 220 Ω Resistor** | 1 | Visual theft/alert indicator | `GPIO 27 → 220 Ω → Anode`, `Cathode → GND.2` |
| **Green LED + 220 Ω Resistor** | 1 | Normal / unlocked status indicator | `GPIO 14 → 220 Ω → Anode`, `Cathode → GND.2` |
| **Pushbutton** | 1 | Manual theft-alert trigger (`INPUT_PULLUP`) | `1.l → GPIO 13`, `2.r → GND.1` |

### Additional Hardware Needed for a Physical Prototype (Not Yet Integrated)
- **u-blox NEO-6M GPS Module** (with ceramic antenna) for real satellite coordinates.
- **MPU-6050 / SW-420 vibration sensor** for physical tamper detection.
- **GSM / 4G LTE module (e.g., SIM800L / SIM7600)** for outdoor cellular connectivity.
- **Buck converter (12 V → 5 V) & fused power supply** (if ever powered from a test battery).

---

## 8. Software and Technologies Used

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Firmware & Build** | C++ / Arduino Framework, PlatformIO (`espressif32`) | Local ESP32 compilation (`pio run`) and dependency management |
| **Simulation** | [Wokwi](https://wokwi.com/projects/484079818760085505) | Browser-based ESP32 circuit and virtual Wi-Fi simulation |
| **MQTT Library** | `knolleary/PubSubClient` (v2.8.0) | Lightweight MQTT publish/subscribe on ESP32 |
| **Message Broker** | HiveMQ Public Broker (`broker.hivemq.com:1883`) | Cloud MQTT broker for real-time telemetry and commands |
| **Backend / Flow Engine** | Node-RED (local `http://localhost:1880`) | MQTT ingestion, JSON validation, geofence fallback, state caching |
| **Dashboard Framework** | FlowFuse Dashboard 2.0 (`@flowfuse/node-red-dashboard` `^1.40.1`) | Responsive Vue 3-based real-time UI |
| **Frontend UI** | HTML5, CSS3, JavaScript (Vue 3 SFC inside `ui-template`) | Custom dark command centre dashboard |
| **Mapping** | Leaflet `1.9.4` + OpenStreetMap tiles | Interactive India overview and zoomed street geofence map |
| **Testing & Debug** | HiveMQ WebSocket Client, Node-RED Debug & Context API | Protocol testing and payload inspection |

---

## 9. Working Principle

1. **Initialization:** On boot, the ESP32 initializes GPIO pins into a safe unlocked demo state (`RELAY_PIN HIGH`, `GREEN_LED HIGH`, `BUZZER_PIN LOW`, `RED_LED LOW`) and generates a unique MQTT client ID (`vt-esp32-<chiphex>-<randhex>`).
2. **Wi-Fi Connection:** The firmware connects to `Wokwi-GUEST` using explicit **channel 6** for fast virtual AP locking (alternating with auto-scan `0` on retry for physical hardware), printing its assigned IP address, gateway, and RSSI.
3. **MQTT Connection:** Once Wi-Fi is up, the ESP32 connects to `broker.hivemq.com:1883`, subscribes to `vehicle123/control` (QoS 1), and publishes its initial JSON state to `vehicle123/location`.
4. **Telemetry Cycle (Every 3 s):**
   - If unlocked, simulated longitude increments gradually (`+0.00005` per cycle).
   - Firmware calculates Haversine distance from home (`22.0797, 82.1391`).
   - If distance exceeds `200.0 m`, it triggers the geofence alert (buzzer + Red LED + MQTT publish to `vehicle123/alert`).
   - Publishes a retained JSON packet containing coordinates, speed, distance, lock state, alert state, and `"source":"esp32"`.
5. **Node-RED Processing:** Node-RED receives messages on one shared auto-unique broker connection, validates fields (computing Haversine distance automatically if omitted), updates `flow.vtState`, logs alerts/trip points, and pushes updates to the dashboard.
6. **Dashboard Visualization & Control:** The browser renders live telemetry, updates the Leaflet map marker and 200 m geofence ring, and publishes `LOCK`, `UNLOCK`, or `CLEAR_ALERT` when the user clicks a control button.

---

## 10. Circuit Diagram and Hardware Connections

![ESP32 Circuit Diagram](assets/diagrams/circuit-diagram.svg)

| ESP32 Pin | Connected Component | Wire Color | Direction / Mode | Active State |
| :---: | :--- | :--- | :--- | :--- |
| `5V` | Relay Module `VCC` | Red | Power | 5 V |
| `GND.1` | Relay `GND`, Pushbutton `2.r` | Black / Green | Ground | 0 V |
| `GND.2` | Buzzer `1`, Red LED `C`, Green LED `C` | Black | Ground | 0 V |
| `GPIO 25` | Relay Module `IN` | Green | `OUTPUT` | `LOW` = Locked (Sim), `HIGH` = Unlocked (Sim) |
| `GPIO 26` | Piezo Buzzer `2` | Green | `OUTPUT` | `HIGH` = Alarm ON |
| `GPIO 27` | 220 Ω (`r1`) → Red LED `A` | Green | `OUTPUT` | `HIGH` = Alert Active |
| `GPIO 14` | 220 Ω (`r2`) → Green LED `A` | Green | `OUTPUT` | `HIGH` = Normal / Unlocked |
| `GPIO 13` | Pushbutton `1.l` | Green | `INPUT_PULLUP` | `LOW` = Theft Trigger Pressed |

> **Circuit Fix Applied in `wokwi/diagram.json`:** Inspection of the original hosted `diagram.json` revealed that `led1:C` (Red LED cathode) and `led2:C` (Green LED cathode) were not wired to ground. Both ground connections (`led1:C → esp:GND.2` and `led2:C → esp:GND.2`) are fixed in [`wokwi/diagram.json`](wokwi/diagram.json).

---

## 11. ESP32 Programming and Implementation

The primary firmware lives in [`src/main.cpp`](src/main.cpp) (mirrored in [`wokwi/sketch.ino`](wokwi/sketch.ino) for copy-paste into Wokwi) and builds cleanly via [`platformio.ini`](platformio.ini).

### Key Engineering Improvements in `src/main.cpp`
- **Fast Wokwi Wi-Fi:** Calls `WiFi.mode(WIFI_STA); WiFi.setSleep(false); WiFi.begin("Wokwi-GUEST", "", 6);` with non-blocking 10 s timeout, 3 s retry, and auto-scan fallback (`ch = 0`).
- **Unique MQTT Client IDs:** Generates `vt-esp32-<chiphex>-<randhex>` per boot to avoid HiveMQ disconnects when duplicate Wokwi tabs are open.
- **Non-Blocking Loop:** Pushbutton theft detection (`300 ms` debounce) continues operating even if Wi-Fi or MQTT temporarily drops.
- **Expanded MQTT Buffer & Keepalive:** `mqtt.setBufferSize(512)` and `mqtt.setKeepAlive(30)`.
- **Complete JSON Schema:** Fixed `snprintf` formatting to include `"alert"` and `"source":"esp32"` (preventing silent truncation).
- **Instant Command Feedback:** `LOCK`, `UNLOCK`, and `CLEAR_ALERT` immediately publish the updated state packet so the dashboard responds without waiting for the next 3 s tick.
- **Readable Diagnostics:** Prints human-readable `WiFi.status()` and `PubSubClient` state codes plus IP address, gateway, and RSSI.

### Local PlatformIO Build Result
```text
Compiling .pio\build\esp32dev\src\main.cpp.o
RAM:   [==        ]  15.3% (used 50128 bytes from 327680 bytes)
Flash: [=======   ]  74.0% (used 970253 bytes from 1310720 bytes)
========================= [SUCCESS] Took 24.11 seconds =========================
```

---

## 12. GPS Tracking Functionality

### MQTT Topics & Payloads
See [`docs/MQTT_TOPICS.md`](docs/MQTT_TOPICS.md) for the complete specification.

| Topic | Direction | Retain | Format / Example Payload |
| :--- | :--- | :---: | :--- |
| `vehicle123/location` | ESP32 → Node-RED | `true` | `{"latitude":22.079700,"longitude":82.139150,"speed":35.50,"distance":5.16,"locked":false,"alert":false,"source":"esp32"}` |
| `vehicle123/alert` | ESP32 → Node-RED | `true` | `THEFT ALERT: pushbutton triggered` / `GEOFENCE ALERT: vehicle outside permitted area` / `ALERT CLEARED` |
| `vehicle123/control` | Node-RED → ESP32 | `false` | `LOCK`, `UNLOCK`, or `CLEAR_ALERT` |

### Haversine Distance Calculation
Both the ESP32 firmware and the Node-RED validation node compute great-circle distance (in metres) between Home (`22.0797, 82.1391`) and the current vehicle coordinate using Earth radius `R = 6,371,000 m`.

```text
a = sin²(Δφ/2) + cos(φ1)·cos(φ2)·sin²(Δλ/2)
d = 2 · R · atan2(√a, √(1 − a))
```

- `d ≤ 200 m` → **INSIDE PERIMETER** (green marker & dashed geofence circle)
- `d > 200 m` → **OUTSIDE PERIMETER** (red marker, red dashed circle, red distance card border, and geofence alert)

> **Simulation Note:** In the current Wokwi firmware, latitude starts at `22.0797` and longitude starts at `82.1391` and increments by `+0.00005` every 3 seconds when unlocked (~`5.16 m` per update). No physical GPS hardware is attached yet.

---

## 13. Node-RED Integration

Two Node-RED flow exports are included and preserved:

| Flow File | Tab Name | Dashboard Route | Description |
| :--- | :--- | :--- | :--- |
| [`dashboard/vehicle-dashboard-flow.json`](dashboard/vehicle-dashboard-flow.json) | `Vehicle Command Centre` | `/dashboard/tracking` | Custom dark Vue 3 UI template with Leaflet map, live/cached detection, alert log, trip history, and `vtState` cache |
| [`node-red/vehicle-dashboard.json`](node-red/vehicle-dashboard.json) | `Vehicle Tracking Dashboard` | `/dashboard/vehicle` | Standard FlowFuse Dashboard 2.0 widgets (text cards, needle speed gauge, coordinate chart, buttons) |

### Key MQTT Stability Fix Applied
Previously, both vehicle flows used the **same hardcoded client ID** (`"node-red-vehicle-dashboard"`), causing HiveMQ to repeatedly disconnect them in an endless `Connecting → Connected → Disconnected` loop.

**Resolution:**
- Consolidated both vehicle flows in live Node-RED onto **one shared MQTT broker configuration** with `clientid: ""` (Node-RED auto-generates a guaranteed unique ID per connection).
- Updated both standalone workspace JSON exports to use `clientid: ""`.
- Set `retain: "false"` on all `vehicle123/control` MQTT-out nodes so stale `LOCK` commands never replay on ESP32 reboot.
- Set `datatype: "utf8"` on `vehicle123/alert` subscriptions.
- Preserved any unrelated existing Node-RED flows (e.g., Smart Waste Management) untouched.

---

## 14. Real-Time Vehicle Tracking Dashboard

Source files for the **Vehicle Command Centre** (`/dashboard/tracking`):
- HTML Template: [`dashboard/vehicle-dashboard-template.html`](dashboard/vehicle-dashboard-template.html)
- Stylesheet: [`dashboard/vehicle-dashboard.css`](dashboard/vehicle-dashboard.css)
- Vue 3 Logic: [`dashboard/vehicle-dashboard.js`](dashboard/vehicle-dashboard.js)
- Importable Flow: [`dashboard/vehicle-dashboard-flow.json`](dashboard/vehicle-dashboard-flow.json)

### Dashboard Modules
1. **Header & Dual Status Pills:** Displays **`BROKER`** (`CONNECTED` / `CONNECTING` / `DISCONNECTED`), **`ESP32 LIVE`** (`LIVE ESP32 OK`, `LIVE MQTT OK`, `CACHED DATA`, `OFFLINE / STALE`, `WAITING FOR ESP32`), and live clock.
2. **Offline / Cached Warning Banner:** Automatically appears whenever displaying cached Node-RED data or when no new packet has arrived for more than `15` seconds.
3. **Telemetry KPI Row:** Vehicle Speed (with animated bar), Latitude, Longitude, and Distance from Home (highlights red above `200 m`).
4. **India Tracking Map:** Leaflet 1.9.4 + OpenStreetMap with **INDIA** overview and **VEHICLE** zoom buttons, Home marker, dashed 200 m circle, route trail (up to 120 points), dynamic popup, and automatic fallback CDN asset loader.
5. **Security Status & Remote Controls:** Geofence state, **Engine Lock (Simulation)** state, Theft Alert state, **`LOCK`**, **`UNLOCK`**, **`CLEAR ALERT`** buttons, last-command confirmation badge, and explicit demo disclaimer.
6. **Recent Alerts Panel:** Timestamped list of up to 10 alert / cleared messages + Node-RED popup toast notifications.
7. **Trip History Table:** Scrollable log of the last 20 received coordinates with timestamp, latitude, longitude, speed, distance, and `INSIDE`/`OUTSIDE` badge.

---

## 15. Theft Detection and Security Mechanism

| Trigger / Action | Source | Firmware Behavior (Simulated) | Dashboard Behavior |
| :--- | :--- | :--- | :--- |
| **Pushbutton Pressed** | `GPIO 13` (`LOW`) | `alertActive = true`, Buzzer ON, Red LED ON, publishes `THEFT ALERT: pushbutton triggered` to `vehicle123/alert` | Popup toast notification, `ALERT ACTIVE`, added to Recent Alerts |
| **Geofence Breach (>200 m)** | Haversine check | Fires once per boundary crossing (`geofenceAlertSent`), Buzzer ON, Red LED ON, publishes `GEOFENCE ALERT: vehicle outside permitted area` | Red distance card, red map marker & circle, `OUTSIDE PERIMETER`, alert logged |
| **`LOCK` Command** | `vehicle123/control` | `locked = true`, `RELAY_PIN LOW`, `GREEN_LED LOW`, speed reported as `0.0 km/h`, movement halted, immediate state publish | Shows `LOCKED (SIMULATED)` & `HALTED (LOCKED)` + last command confirmation |
| **`UNLOCK` Command** | `vehicle123/control` | `locked = false`, `RELAY_PIN HIGH`, `GREEN_LED HIGH`, simulated movement/speed resume, immediate state publish | Shows `UNLOCKED (SIMULATED)` & `STREAMING` |
| **`CLEAR_ALERT` Command** | `vehicle123/control` | `alertActive = false`, Buzzer OFF, Red LED OFF, publishes `ALERT CLEARED` to `vehicle123/alert`, immediate state publish | Logs `ALERT CLEARED` (green checkmark), flips status back to `SYSTEM CLEAR` |

> **Simulation Disclaimer:** Relay switching demonstrates low-voltage control logic in Wokwi only. A real vehicle immobilizer requires automotive-grade hardware, legal/safety certification, and fail-safe engineering so a vehicle is never shut off while moving.

---

## 16. Simulation and Testing

### Automated Backend & Firmware Verification Completed

| # | Test Case | Status | Verified Evidence |
| :---: | :--- | :---: | :--- |
| 1 | PlatformIO ESP32 firmware build (`src/main.cpp`) | **PASS** | `[SUCCESS]` in 24.11 s (RAM 15.3%, Flash 74.0%, 0 errors) |
| 2 | Node-RED MQTT broker deduplication & live deploy | **PASS** | `POST /flows` returned `204`; single shared vehicle broker with `clientid: ""` |
| 3 | Dashboard HTTP endpoints reachable | **PASS** | `/dashboard/tracking` → `200`, `/dashboard/vehicle` → `200` |
| 4 | HiveMQ publish/subscribe (`broker.hivemq.com:1883`) | **PASS** | Connected cleanly; verified live inside, outside, and locked JSON packets |
| 5 | Missing `distance` field fallback (older Wokwi format) | **PASS** | Node-RED auto-computed Haversine `distance: 92.74 m` and saved to `vtState` |
| 6 | New firmware format (`source: "esp32"`, `alert`) | **PASS** | Stored `distance: 10.31`, `source: "esp32"`, `alert: false` in `vtState` |
| 7 | Alert logging & clearing (`GEOFENCE ALERT` → `ALERT CLEARED`) | **PASS** | Both logged in `vtState.alerts`; `alertActive` flipped `true → false` |
| 8 | Control topic round-trip (`LOCK`, `UNLOCK`, `CLEAR_ALERT`) | **PASS** | All 3 echoed cleanly on `vehicle123/control` |
| 9 | Unrelated Node-RED flows preserved | **PASS** | Smart Waste Management tab JSON verified identical before/after |
| 10 | Wokwi Wi-Fi connection (with channel 6 fix in copy) | **PARTIAL / OBSERVED** | Screenshot `02` confirms `WiFi Connected!` with IP `10.10.0.2` and `Connecting to MQTT...`; **hosted original project still needs the updated [`wokwi/sketch.ino`](wokwi/sketch.ino) & [`wokwi/diagram.json`](wokwi/diagram.json) pasted and saved** |

See [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) for the manual verification checklist.

---

## 17. Screenshots and Visual Demonstrations

All screenshots below are **genuine captures** from this project's actual Wokwi simulation and local Node-RED dashboard.

### 17.1 Wokwi ESP32 Simulation & Circuit

| Wokwi Startup (Original Sketch Waiting for Wi-Fi) | Wokwi Wi-Fi Connected (`10.10.0.2`) & Full Circuit |
| :---: | :---: |
| <img src="assets/screenshots/01-wokwi-simulation-startup.png" alt="Wokwi simulation startup waiting for Wi-Fi" width="480"/> | <img src="assets/screenshots/02-wokwi-wifi-connected.png" alt="Wokwi simulation connected to Wi-Fi with IP 10.10.0.2" width="480"/> |
| *Hosted project (`484079818760085505`) running the earlier sketch without channel `6`: ESP32, Relay Module, Buzzer, Red/Green LEDs, and Serial Monitor at `Connecting to WiFi..`.* | *Wokwi copy (`484100147987270657`) showing the full circuit including the green pushbutton (`GPIO 13`), `WiFi Connected!`, assigned IP `10.10.0.2`, and `Connecting to MQTT...`.* |

### 17.2 Vehicle Command Centre Dashboard — Live Tracking & India Map

| Live Telemetry Inside 200 m Geofence (`0.0 m`) | India Overview Map & Recent Alerts Log |
| :---: | :---: |
| <img src="assets/screenshots/03-dashboard-live-inside-geofence.jpg" alt="Dashboard showing live tracking inside geofence" width="480"/> | <img src="assets/screenshots/04-dashboard-india-map-alerts.jpg" alt="India overview map and recent alerts panel" width="480"/> |
| *`BROKER: CONNECTED`, `ESP32 LIVE: LIVE MQTT OK`, speed `35.5 km/h`, `22.079700, 82.139100`, `0.0 m` (`INSIDE PERIMETER`), `UNLOCKED (SIMULATED)`, zoomed to Bilaspur / Indu Chowk.* | *Full India overview via Leaflet + OpenStreetMap pinned to Bilaspur, Chhattisgarh, alongside the Security Status panel and 6 logged alert/clear events.* |

### 17.3 Geofence Breach, Simulated Lock & Offline Telemetry Detection

<p align="center">
  <img src="assets/screenshots/05-dashboard-geofence-breach-locked.jpg" alt="Geofence breach 247.3 m outside perimeter and simulated engine lock" width="90%"/>
</p>

*Dashboard detecting a **geofence breach (`247.3 m`, `OUTSIDE PERIMETER`)** with red distance card border, red vehicle marker outside the dashed 200 m circle, **`LOCKED (SIMULATED)`** after sending `LOCK`, and the **amber offline banner** (`NO LIVE ESP32 TELEMETRY FOR 48s`) clearly distinguishing `BROKER: CONNECTED` from `ESP32 LIVE: OFFLINE / STALE`.*

### 17.4 Trip History & Geofence Transition Logs

| Trip History (20 Cached MQTT Points) | Trip History Transition (`INSIDE` → `OUTSIDE` 247.3 m) |
| :---: | :---: |
| <img src="assets/screenshots/06-dashboard-trip-history-initial.jpg" alt="Trip history table showing 20 cached points" width="480"/> | <img src="assets/screenshots/07-dashboard-trip-history-updated.jpg" alt="Updated trip history transitioning from 0.0 m inside to 247.3 m outside" width="480"/> |
| *Scrollable session/Node-RED cached trip table displaying points `12–20`, timestamps, coordinates, speed, distance (`0.0 m`, `247.3 m`, `783.1 m`), and `INSIDE`/`OUTSIDE` badges.* | *Updated Trip History & Recent Alerts capturing the live move from `22.079700, 82.139100` (`0.0 m INSIDE`) to `22.079700, 82.141500` (`247.3 m OUTSIDE`).* |

### Pending Screenshots (Not Yet Captured)

| Screenshot Needed | Purpose | Status |
| :--- | :--- | :---: |
| Node-RED Flow Editor Canvas (`http://localhost:1880`) | Shows `Vehicle Command Centre` & `Vehicle Tracking Dashboard` wiring | Pending |
| Wokwi Serial Monitor (`[MQTT] CONNECTED!` + `PUB OK`) | Confirms full steady-state streaming with updated `sketch.ino` | Pending |
| Wokwi Pushbutton Theft Alert (Red LED + Buzzer Active) | Demonstrates fixed LED GND wires & audible/visual alert | Pending |
| Classic Dashboard View (`http://localhost:1880/dashboard/vehicle`) | Shows preserved FlowFuse gauge/chart layout | Pending |

---

## 18. Installation and Setup Instructions

### Prerequisites
- **VS Code** with the **PlatformIO IDE** extension (optional, for local firmware builds).
- **Node.js** (LTS) and **Node-RED** (`npm install -g node-red`).
- **FlowFuse Dashboard 2.0** palette package: `@flowfuse/node-red-dashboard`.
- A modern web browser with internet access (for Wokwi, HiveMQ, Leaflet CDN, and OpenStreetMap tiles).

### 1. Clone the Repository
```bash
git clone https://github.com/JanaviTrivedi-art/IoT-Vehicle-Tracking-Theft-Prevention-System.git
cd IoT-Vehicle-Tracking-Theft-Prevention-System
```

### 2. Build ESP32 Firmware Locally (Optional)
```bash
pio run
```

### 3. Install & Configure Node-RED
1. Start Node-RED:
   ```bash
   node-red
   ```
2. Open `http://localhost:1880`.
3. Open **Menu → Manage palette → Install** and install **`@flowfuse/node-red-dashboard`**.
4. Open **Menu → Import → select a file** and import [`dashboard/vehicle-dashboard-flow.json`](dashboard/vehicle-dashboard-flow.json) *(and optionally [`node-red/vehicle-dashboard.json`](node-red/vehicle-dashboard.json))*.
5. Confirm the MQTT broker node uses `broker.hivemq.com`, port `1883`, and an **empty Client ID** (`""`) so Node-RED generates a unique ID automatically.
6. Click **Deploy**.

### 4. Update & Open the Wokwi Simulation
1. Open [https://wokwi.com/projects/484079818760085505](https://wokwi.com/projects/484079818760085505).
2. Replace `sketch.ino` with [`wokwi/sketch.ino`](wokwi/sketch.ino) (adds channel `6` Wi-Fi fix, unique client ID, `distance`, `alert`, `source`, and `CLEAR_ALERT`).
3. Replace `diagram.json` with [`wokwi/diagram.json`](wokwi/diagram.json) (adds the missing Red/Green LED ground wires).
4. Ensure `libraries.txt` includes `PubSubClient` (matches [`wokwi/libraries.txt`](wokwi/libraries.txt)).
5. Click **Save**.

---

## 19. How to Run the Project

1. Start Node-RED (`node-red`) and ensure your flows are deployed at `http://localhost:1880`.
2. Open the local dashboard at **`http://localhost:1880/dashboard/tracking`** (and optionally the classic view at `http://localhost:1880/dashboard/vehicle`).
3. Start the Wokwi simulation (click **Play**).
4. Watch Wokwi's Serial Monitor for:
   ```text
   [WiFi] CONNECTED!
   [WiFi] IP Address: 10.10.0.x
   [MQTT] CONNECTED!
   [MQTT] SUB vehicle123/control (OK)
   PUB vehicle123/location (OK): {"latitude":22.079700,"longitude":82.139150,"speed":35.50,...,"source":"esp32"}
   ```
5. Confirm the dashboard header pills turn green (**`BROKER: CONNECTED`** and **`ESP32 LIVE: LIVE ESP32 OK`**) and live points appear every 3 seconds.
6. Test all controls:
   - Click **LOCK** → simulated speed drops to `0.0 km/h`, movement halts, relay turns `LOW`, dashboard shows `LOCKED (SIMULATED)`.
   - Click **UNLOCK** → movement and speed resume, relay turns `HIGH`, Green LED turns ON.
   - Press the **green pushbutton** in Wokwi → buzzer + Red LED turn ON, theft alert appears in **Recent Alerts**.
   - Click **CLEAR ALERT** → buzzer + Red LED turn OFF, `ALERT CLEARED` is logged.
   - Let longitude move beyond `200 m` from home → geofence alert fires automatically and map marker turns red.

---

## 20. Project Workflow

```mermaid
flowchart TD
    A["Boot ESP32 & Initialize Safe GPIO State"] --> B["Generate Unique MQTT Client ID"]
    B --> C["Connect Wi-Fi (Wokwi-GUEST, Channel 6)"]
    C -->|Connected + IP Assigned| D["Connect HiveMQ (broker.hivemq.com:1883)"]
    C -->|Timeout 10s| C
    D -->|Subscribed: vehicle123/control| E["Main Non-Blocking Loop"]
    D -->|Retry 3s| D

    E --> F{"Pushbutton Pressed?"}
    F -->|Yes| G["Trigger Theft Alert: Buzzer + Red LED + Publish alert"]
    F -->|No| H{"3s Interval Elapsed?"}
    G --> H

    H -->|Yes| I["Update Simulated GPS & Haversine Distance"]
    I --> J{"Distance > 200 m?"}
    J -->|Yes, first crossing| K["Trigger Geofence Alert"]
    J -->|No / already sent| L["Publish location JSON (retained)"]
    K --> L

    L --> M["Node-RED Validate + Cache vtState"]
    M --> N["Dashboard 2.0 Live Update + Leaflet Map"]
    N --> O{"User Clicks Control?"}
    O -->|LOCK / UNLOCK / CLEAR_ALERT| P["Publish to vehicle123/control (no retain)"]
    P --> E
```

---

## 21. Future Enhancements

- **Physical GPS Integration:** Connect a **NEO-6M** GPS module via UART (`HardwareSerial` + `TinyGPS++`) for live outdoor coordinates.
- **Cellular Connectivity:** Add a **SIM800L / SIM7600** module for tracking outside Wi-Fi range plus SMS fallback alerts.
- **Private Encrypted MQTT:** Move from public `broker.hivemq.com:1883` to a private TLS broker (e.g., HiveMQ Cloud, EMQX, or Mosquitto on port `8883`) with username/password authentication and unique device topics.
- **Persistent Database:** Store trip history and alert logs in SQLite, InfluxDB, or PostgreSQL instead of Node-RED in-memory context.
- **Cloud Dashboard Deployment:** Host Node-RED securely on a cloud server/FlowFuse Cloud with login authentication (`adminAuth`) and HTTPS.
- **UI Polish:** Adjust the Leaflet map's top-left `INDIA / LIVE TRACK` overlay offset so it sits cleanly beside the `+ / −` zoom buttons.
- **Hardware Tamper Sensors:** Add MPU-6050 accelerometer, ignition-sense optocoupler, and backup LiPo battery monitoring.
- **Mobile Alerts:** Add Telegram, Email, or Pushover notifications on geofence breach or theft trigger.

---

## 22. Applications

- Personal car, motorcycle, and e-bike anti-theft monitoring prototypes
- Small fleet and delivery-van live location dashboards
- Geofenced campus, warehouse, or rental-vehicle perimeter alerts
- Academic IoT engineering coursework, lab demonstrations, and hackathons
- Reference starter architecture for ESP32 + MQTT + Node-RED telemetry projects

---

## Repository Structure

```text
IoT-Vehicle-Tracking-Theft-Prevention-System/
│
├── README.md                              # Complete project documentation
├── LICENSE                                # MIT License
├── platformio.ini                         # PlatformIO build configuration (esp32dev)
├── .gitignore                             # Git ignore rules
│
├── src/
│   └── main.cpp                           # Repaired ESP32 firmware (PlatformIO)
│
├── wokwi/
│   ├── sketch.ino                         # Ready-to-paste Wokwi firmware mirror
│   ├── diagram.json                       # Fixed circuit wiring (includes LED GNDs)
│   └── libraries.txt                      # Wokwi library list (PubSubClient)
│
├── dashboard/
│   ├── vehicle-dashboard-flow.json        # Node-RED Command Centre flow export
│   ├── vehicle-dashboard-template.html    # Editable Vue 3 UI template HTML
│   ├── vehicle-dashboard.css              # Dark cyber-green dashboard stylesheet
│   ├── vehicle-dashboard.js               # Telemetry, Leaflet map & snapshot logic
│   └── README.md                          # Dashboard-specific technical notes
│
├── node-red/
│   ├── vehicle-dashboard.json             # Classic Node-RED Dashboard 2.0 flow export
│   └── README.md                          # Classic flow documentation
│
├── docs/
│   ├── MQTT_TOPICS.md                     # MQTT broker, topics & JSON schema
│   ├── TEST_PLAN.md                       # Functional test plan
│   └── SUBMISSION_CHECKLIST.md            # Academic submission checklist
│
└── assets/
    ├── images/
    │   └── banner.svg                     # Repository hero banner
    ├── diagrams/
    │   ├── system-architecture.svg        # End-to-end architecture diagram
    │   └── circuit-diagram.svg            # ESP32 pinout & wiring diagram
    └── screenshots/                       # 7 genuine project screenshots
        ├── 01-wokwi-simulation-startup.png
        ├── 02-wokwi-wifi-connected.png
        ├── 03-dashboard-live-inside-geofence.jpg
        ├── 04-dashboard-india-map-alerts.jpg
        ├── 05-dashboard-geofence-breach-locked.jpg
        ├── 06-dashboard-trip-history-initial.jpg
        └── 07-dashboard-trip-history-updated.jpg
```

---

## 23. Contributors and Acknowledgements

- **Author & Maintainer:** [JanaviTrivedi-art](https://github.com/JanaviTrivedi-art)
- **Open-Source Tools & Platforms:**
  - [Wokwi](https://wokwi.com/) — browser-based ESP32 simulation
  - [HiveMQ](https://www.hivemq.com/) — public MQTT broker & WebSocket client
  - [Node-RED](https://nodered.org/) & [FlowFuse Dashboard 2.0](https://dashboard.flowfuse.com/)
  - [PubSubClient](https://github.com/knolleary/pubsubclient) by Nick O'Leary
  - [Leaflet](https://leafletjs.com/) & [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

---

## 24. License

This project is licensed under the **MIT License** — see the [`LICENSE`](LICENSE) file for details.

```text
MIT License — Copyright (c) 2026 JanaviTrivedi-art
```
