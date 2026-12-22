# Test plan
1. Confirm Wi-Fi and MQTT connection in Serial Monitor.
2. Confirm JSON arrives on `vehicle123/location` every 3 seconds.
3. Press button: verify alert text, red LED and buzzer.
4. Publish `LOCK` to `vehicle123/control`: verify locked message.
5. Publish `UNLOCK`: verify unlocked message.
6. Publish `CLEAR_ALERT`: verify buzzer and red LED turn off.
7. Move simulated coordinates beyond 200 m: verify geofence alert.
8. Save screenshots of circuit, Serial Monitor, MQTT test and dashboard.
Record expected result, actual result and pass/fail for each test.
