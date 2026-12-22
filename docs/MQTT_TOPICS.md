# MQTT topics and payloads

Broker: `broker.hivemq.com:1883` (public, unencrypted test broker).
Change `vehicle123` to a unique prefix before sharing publicly.

| Topic | Direction | Retain | Payload |
|---|---|---|---|
| `vehicle123/location` | ESP32 → Node-RED | `true` | JSON: `{"latitude":22.079700,"longitude":82.139150,"speed":35.50,"distance":5.16,"locked":false,"alert":false}` |
| `vehicle123/alert` | ESP32 → Node-RED | `true` | Plain text alert (e.g. `THEFT ALERT: pushbutton triggered`, `GEOFENCE ALERT: vehicle outside permitted area`, or `ALERT CLEARED`) |
| `vehicle123/control` | Node-RED → ESP32 | `false` | Exact command string: `LOCK`, `UNLOCK`, or `CLEAR_ALERT` |

## Field definitions (`vehicle123/location`)

- `latitude` (number, degrees): Simulated latitude (`-90` to `90`). Home is `22.0797`.
- `longitude` (number, degrees): Simulated longitude (`-180` to `180`). Home is `82.1391`.
- `speed` (number, km/h): Simulated speed (`0.0` when locked).
- `distance` (number, metres): Haversine distance from home coordinates. Geofence radius is `200` m.
- `locked` (boolean): Simulated relay lock state (`true` = locked, `false` = unlocked).
- `alert` (boolean): Active alert state from firmware (`true` = alert active, `false` = clear).

## Client ID rules

- Node-RED MQTT broker configs use an empty `clientid` (`""`), so Node-RED generates a unique random client ID automatically and avoids connect/disconnect loops.
- ESP32 firmware generates a unique ID per boot (`vt-esp32-<chiphex>-<randhex>`) to prevent collisions across duplicate Wokwi tabs.

## Safety notice

Do not publish credentials, personal data, or safety-critical commands on a public broker.
Engine lock/unlock controls a low-voltage demonstration relay output only — never connect it to a real vehicle ignition or immobilizer.
