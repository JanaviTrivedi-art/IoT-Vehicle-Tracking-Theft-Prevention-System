# Vehicle Tracking Dashboard (Node-RED)

This folder contains an importable Node-RED flow for the existing ESP32 firmware. It uses **FlowFuse Dashboard 2.0** (`@flowfuse/node-red-dashboard`) and the Node-RED MQTT nodes.

## What the flow reads and sends

The flow subscribes to the topics configured in `src/main.cpp`:

| Topic | Direction | Payload used |
|---|---|---|
| `vehicle123/location` | ESP32 → Node-RED | JSON fields `latitude`, `longitude`, `speed`, `distance` (auto-computed fallback if omitted), `locked`, optional `alert`, optional `source` |
| `vehicle123/alert` | ESP32 → Node-RED | Plain-text alert message |
| `vehicle123/control` | Node-RED → ESP32 | `LOCK`, `UNLOCK`, or `CLEAR_ALERT` (`retain: false`) |

The flow uses an empty MQTT `clientid` (`""`) so Node-RED generates a unique client ID automatically and prevents HiveMQ connect/disconnect loops. The ESP32 publishes location and alert messages as retained MQTT messages.

The dashboard displays latitude, longitude, speed, distance from home, a 200-metre geofence status, and lock status. It also shows the latest alert, raises a dashboard notification, plots latitude and longitude history, and displays MQTT input-node status. The three control buttons publish the exact strings accepted by the firmware callback, including `CLEAR_ALERT`.

## Requirements

- Node.js and Node-RED installed and running.
- Install the **FlowFuse Dashboard 2.0** palette package: `@flowfuse/node-red-dashboard`.
- Install/enable Node-RED's standard MQTT nodes (`mqtt in` and `mqtt out`), provided by `@node-red/nodes`.

No separate dashboard server or external service is required.

## Installation and import

1. Start Node-RED and open its editor (usually `http://localhost:1880`).
2. In **Menu → Manage palette → Install**, install `@flowfuse/node-red-dashboard` if it is not already installed.
3. In the editor, choose **Menu → Import → select a file**, then select `vehicle-dashboard.json` from this folder. Alternatively, open the JSON file, copy its contents, and import from the clipboard.
4. Import the flow into a new tab or the current flow. The broker and dashboard base, theme, page and groups are included in the export.
5. Deploy the flow.

## Broker configuration

The included MQTT broker configuration is `broker.hivemq.com`, port `1883`, without TLS or authentication, matching `src/main.cpp`. MQTT client IDs must be unique; if this dashboard conflicts with another Node-RED instance, edit the MQTT broker configuration in Node-RED and choose a unique client ID.

This is a public, unauthenticated broker. The topics are publicly observable and writable. Change the `vehicle123` topic prefix in both the ESP32 firmware and flow before using the dashboard beyond an isolated demonstration. Do not send sensitive information or use these demo controls for a real vehicle.

## Use and deployment

- Open the dashboard at `http://localhost:1880/dashboard/vehicle` (adjust host/port if Node-RED is deployed elsewhere).
- The ESP32 must be powered, connected to Wi-Fi, and connected to the same broker for live data and control.
- The flow monitors connection state from both MQTT input nodes. See the Node-RED Debug sidebar for malformed JSON parse errors and invalid/missing location-field warnings.
- For deployment on another machine, install Node-RED and the required palette package there, import this flow, and configure its broker as above. Make the dashboard reachable only to intended users; default Node-RED editor/dashboard installations may not provide authentication or transport encryption.

## Firmware limitations reflected in the dashboard

- `distance` is the distance in metres computed by the firmware from its configured home coordinates; the dashboard uses it to determine whether the vehicle is within 200 metres.
- `speed` is read directly from the firmware payload and shown in km/h.
- Location history plots the received latitude and longitude as two time-series. It is not a road map or a route-line display.
- The current location JSON contains `locked`, but no alert-active field. The dashboard therefore uses the plain-text alert topic for alert display and does not infer alert state from location JSON.
- The firmware's location payload is published every three seconds. The displayed coordinates and speed are only as live/accurate as the values supplied by the existing firmware.

The flow is separate from the ESP32 source and does not modify or require firmware changes.
