export default {
  data() {
    return {
      home: { latitude: 22.0797, longitude: 82.1391 },
      geofenceRadius: 200,
      telemetry: null,
      lastSeen: null,
      lastDataSource: 'none', // 'none' | 'cached' | 'live-esp32' | 'live-mqtt'
      now: Date.now(),
      alerts: [],
      tripHistory: [],
      trail: [],
      alertActive: false,
      lastCommand: null,
      mqtt: { text: 'WAITING FOR BROKER', connected: false, source: '' },
      map: null,
      homeCircle: null,
      vehicleMarker: null,
      routeLine: null,
      leafletTimer: null,
      clockTimer: null,
      firstVehicleFix: true,
      mapError: '',
      nextEventId: 1
    }
  },
  watch: {
    msg: function (message) {
      this.consumeMessage(message)
    }
  },
  computed: {
    currentTime: function () {
      return new Date(this.now).toLocaleTimeString([], { hour12: false })
    },
    gpsLabel: function () {
      if (!this.lastSeen) return 'WAITING FOR ESP32'
      const age = this.now - this.lastSeen
      if (this.lastDataSource === 'cached' && age > 15000) return 'CACHED (OFFLINE)'
      if (this.lastDataSource === 'cached') return 'CACHED DATA'
      if (age > 15000) return 'OFFLINE / STALE'
      return this.lastDataSource === 'live-esp32' ? 'LIVE ESP32 OK' : 'LIVE MQTT OK'
    },
    gpsTone: function () {
      if (!this.lastSeen) return 'is-offline'
      if (this.lastDataSource === 'cached') return 'is-cached'
      return this.now - this.lastSeen > 15000 ? 'is-stale' : 'is-good'
    },
    isCachedOrOffline: function () {
      if (!this.lastSeen) return false
      return this.lastDataSource === 'cached' || (this.now - this.lastSeen > 15000)
    },
    liveBannerText: function () {
      if (this.lastDataSource === 'cached') {
        return 'SHOWING CACHED POSITION FROM NODE-RED — Waiting for a fresh live packet from ESP32 on vehicle123/location.'
      }
      const secs = Math.max(0, Math.floor((this.now - this.lastSeen) / 1000))
      return 'NO LIVE ESP32 TELEMETRY FOR ' + secs + 's — Check that Wokwi simulation is running and connected to Wokwi-GUEST Wi-Fi.'
    },
    mqttLabel: function () {
      return this.mqtt.text
    },
    mqttConnected: function () {
      return this.mqtt.connected
    },
    latitudeText: function () {
      return this.telemetry ? this.formatCoordinate(this.telemetry.latitude) : '—'
    },
    longitudeText: function () {
      return this.telemetry ? this.formatCoordinate(this.telemetry.longitude) : '—'
    },
    speedText: function () {
      return this.telemetry ? this.telemetry.speed.toFixed(1) : '—'
    },
    speedPercent: function () {
      if (!this.telemetry) return 0
      return Math.max(0, Math.min(100, (this.telemetry.speed / 160) * 100))
    },
    distanceText: function () {
      if (!this.telemetry) return '—'
      return this.telemetry.distance >= 1000
        ? (this.telemetry.distance / 1000).toFixed(2)
        : this.telemetry.distance.toFixed(1)
    },
    distanceUnit: function () {
      return this.telemetry && this.telemetry.distance >= 1000 ? 'km' : 'm'
    },
    isPerimeterAlert: function () {
      return Boolean(this.telemetry && this.telemetry.distance > this.geofenceRadius)
    },
    geofenceLabel: function () {
      if (!this.telemetry) return 'WAITING FOR POSITION'
      return this.telemetry.distance <= this.geofenceRadius ? 'INSIDE PERIMETER' : 'OUTSIDE PERIMETER'
    },
    geofenceTone: function () {
      if (!this.telemetry) return 'vt-unknown'
      return this.telemetry.distance <= this.geofenceRadius ? 'vt-inside' : 'vt-outside'
    },
    lockLabel: function () {
      if (!this.telemetry) return 'STATUS UNKNOWN'
      return this.telemetry.locked ? 'LOCKED (SIMULATED)' : 'UNLOCKED (SIMULATED)'
    },
    lockedTone: function () {
      if (!this.telemetry) return 'vt-unknown'
      return this.telemetry.locked ? 'vt-danger' : 'vt-good'
    },
    alertLabel: function () {
      if (this.alertActive) return 'ALERT ACTIVE'
      if (!this.alerts.length && !(this.telemetry && typeof this.telemetry.alert === 'boolean')) return 'NO ALERT DATA'
      return 'SYSTEM CLEAR'
    },
    ageText: function () {
      if (!this.lastSeen) return 'WAITING'
      const seconds = Math.max(0, Math.floor((this.now - this.lastSeen) / 1000))
      return seconds < 60 ? seconds + 'S' : Math.floor(seconds / 60) + 'M'
    }
  },
  methods: {
    applyLocation: function (payload, recordTimestamp, fromSnapshot) {
      const valid = Number.isFinite(payload.latitude) &&
        Number.isFinite(payload.longitude) &&
        payload.latitude >= -90 && payload.latitude <= 90 &&
        payload.longitude >= -180 && payload.longitude <= 180 &&
        Number.isFinite(payload.speed) && payload.speed >= 0 &&
        Number.isFinite(payload.distance) && payload.distance >= 0 &&
        typeof payload.locked === 'boolean'
      if (!valid) return

      const ts = Number.isFinite(recordTimestamp) ? recordTimestamp : Date.now()
      this.telemetry = {
        latitude: payload.latitude,
        longitude: payload.longitude,
        speed: payload.speed,
        distance: payload.distance,
        locked: payload.locked,
        alert: typeof payload.alert === 'boolean' ? payload.alert : null,
        source: payload.source ? String(payload.source) : ''
      }
      if (typeof payload.alert === 'boolean') {
        this.alertActive = payload.alert
      }
      this.lastSeen = ts
      this.now = Date.now()
      if (fromSnapshot) {
        this.lastDataSource = 'cached'
      } else {
        this.lastDataSource = payload.source === 'esp32' ? 'live-esp32' : 'live-mqtt'
        if (!this.mqtt.connected) {
          this.mqtt = { text: 'CONNECTED', connected: true, source: 'LIVE TELEMETRY' }
        }
      }

      const pointKey = ts + ':' + payload.latitude.toFixed(6) + ':' + payload.longitude.toFixed(6)
      const exists = this.tripHistory.some(function (pt) { return pt.key === pointKey })
      if (!exists) {
        this.trail.push([payload.latitude, payload.longitude])
        if (this.trail.length > 120) this.trail.shift()
        this.tripHistory.unshift({
          id: this.nextEventId++,
          key: pointKey,
          latitude: payload.latitude,
          longitude: payload.longitude,
          speed: payload.speed,
          distance: payload.distance,
          locked: payload.locked,
          time: this.formatTime(ts)
        })
        if (this.tripHistory.length > 20) this.tripHistory.pop()
      }
      this.syncVehicleMap()
    },
    consumeMessage: function (message) {
      const payload = message && message.payload
      if (!payload || typeof payload !== 'object') return

      if (payload.kind === 'snapshot' && payload.state) {
        const s = payload.state
        if (s.mqtt && s.mqtt.text) {
          this.mqtt = {
            text: String(s.mqtt.text).toUpperCase(),
            connected: Boolean(s.mqtt.connected),
            source: String(s.mqtt.source || '')
          }
        }
        if (Array.isArray(s.tripHistory) && s.tripHistory.length) {
          const self = this
          this.tripHistory = []
          this.trail = []
          const ordered = s.tripHistory.slice().reverse()
          ordered.forEach(function (item) {
            self.trail.push([item.latitude, item.longitude])
          })
          if (this.trail.length > 120) this.trail = this.trail.slice(this.trail.length - 120)
          this.tripHistory = s.tripHistory.slice(0, 20).map(function (item) {
            return {
              id: self.nextEventId++,
              key: item.ts + ':' + item.latitude.toFixed(6) + ':' + item.longitude.toFixed(6),
              latitude: item.latitude,
              longitude: item.longitude,
              speed: Number.isFinite(item.speed) ? item.speed : 0,
              distance: item.distance,
              locked: Boolean(item.locked),
              time: self.formatTime(item.ts)
            }
          })
        }
        if (Array.isArray(s.alerts)) {
          const self = this
          this.alerts = s.alerts.slice(0, 10).map(function (item) {
            return {
              id: self.nextEventId++,
              text: item.text,
              time: self.formatTime(item.ts),
              cleared: Boolean(item.cleared)
            }
          })
        }
        if (typeof s.alertActive === 'boolean') {
          this.alertActive = s.alertActive
        }
        if (s.location) {
          this.applyLocation(s.location, s.location.ts, true)
        }
        return
      }

      if (payload.kind === 'location') {
        this.applyLocation(payload, payload.ts, false)
        return
      }

      if (payload.kind === 'alert') {
        if (typeof payload.text !== 'string' || !payload.text.trim()) return
        const text = payload.text.trim()
        const cleared = text.toUpperCase().indexOf('ALERT CLEARED') !== -1
        this.alertActive = !cleared
        const ts = Number.isFinite(payload.ts) ? payload.ts : Date.now()
        this.alerts.unshift({
          id: this.nextEventId++,
          text: text,
          time: this.formatTime(ts),
          cleared: cleared
        })
        if (this.alerts.length > 10) this.alerts.pop()
        this.syncVehicleMap()
        return
      }

      if (payload.kind === 'mqtt') {
        const raw = String(payload.text || 'UNKNOWN')
        let label = raw.toUpperCase()
        if (label.indexOf('COMMON.STATUS.CONNECTED') !== -1) label = 'CONNECTED'
        else if (label.indexOf('COMMON.STATUS.CONNECTING') !== -1) label = 'CONNECTING'
        else if (label.indexOf('COMMON.STATUS.DISCONNECTED') !== -1) label = 'DISCONNECTED'
        const normalized = label.toLowerCase()
        this.mqtt = {
          text: label,
          connected: normalized.indexOf('connected') !== -1 && normalized.indexOf('disconnected') === -1,
          source: String(payload.source || '')
        }
      }
    },
    formatCoordinate: function (value) {
      return Number.isFinite(value) ? value.toFixed(6) : '—'
    },
    formatSpeed: function (value) {
      return Number.isFinite(value) ? value.toFixed(1) + ' km/h' : '—'
    },
    formatDistance: function (value) {
      if (!Number.isFinite(value)) return '—'
      return value >= 1000 ? (value / 1000).toFixed(2) + ' km' : value.toFixed(1) + ' m'
    },
    formatTime: function (value) {
      return new Date(value).toLocaleTimeString([], { hour12: false })
    },
    sendCommand: function (command) {
      if (['LOCK', 'UNLOCK', 'CLEAR_ALERT'].indexOf(command) === -1) return
      this.lastCommand = { name: command, time: this.formatTime(Date.now()) }
      this.send({ topic: 'vehicle123/control', payload: command })
    },
    focusIndia: function () {
      if (!this.map) return
      this.map.fitBounds([[6.4, 68.1], [35.5, 97.4]], { padding: [18, 18] })
    },
    focusVehicle: function () {
      if (!this.map || !this.trail.length) return
      const latest = this.trail[this.trail.length - 1]
      this.map.setView(latest, 16, { animate: true })
    },
    ensureLeafletAssets: function () {
      if (!document.getElementById('vt-leaflet-css')) {
        const link = document.createElement('link')
        link.id = 'vt-leaflet-css'
        link.rel = 'stylesheet'
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        document.head.appendChild(link)
      }
      if (!window.L && !document.getElementById('vt-leaflet-js')) {
        const script = document.createElement('script')
        script.id = 'vt-leaflet-js'
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
        script.async = true
        script.onerror = () => {
          this.mapError = 'Map library failed to load from unpkg CDN. Check internet connection.'
        }
        document.head.appendChild(script)
      }
    },
    waitForLeaflet: function () {
      this.ensureLeafletAssets()
      let attempts = 0
      this.leafletTimer = window.setInterval(() => {
        attempts += 1
        if (window.L) {
          window.clearInterval(this.leafletTimer)
          this.leafletTimer = null
          this.mapError = ''
          this.initializeMap()
        } else if (attempts >= 120) {
          window.clearInterval(this.leafletTimer)
          this.leafletTimer = null
          this.mapError = 'Map library could not load. Check browser access to unpkg.com.'
        }
      }, 100)
    },
    initializeMap: function () {
      if (!this.$refs.mapElement || !window.L || this.map) return
      const L = window.L
      this.map = L.map(this.$refs.mapElement, {
        zoomControl: true,
        scrollWheelZoom: true,
        preferCanvas: true
      })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'vt-neon-tiles',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(this.map)
      this.map.fitBounds([[6.4, 68.1], [35.5, 97.4]], { padding: [18, 18] })
      this.homeCircle = L.circle([this.home.latitude, this.home.longitude], {
        radius: this.geofenceRadius,
        color: '#b5ff5a',
        weight: 2,
        opacity: 0.95,
        fillColor: '#74ff42',
        fillOpacity: 0.09,
        dashArray: '5 5'
      }).addTo(this.map)
      L.marker([this.home.latitude, this.home.longitude], {
        icon: L.divIcon({ className: 'vt-home-icon', html: '<div class="vt-home-marker"></div>', iconSize: [18, 18], iconAnchor: [9, 9] })
      }).addTo(this.map).bindPopup('<strong>HOME LOCATION</strong><br>' + this.home.latitude.toFixed(6) + ', ' + this.home.longitude.toFixed(6) + '<br>' + this.geofenceRadius + ' m geofence')

      if (this.trail.length) this.syncVehicleMap()
      this.$nextTick(() => this.map && this.map.invalidateSize())
    },
    syncVehicleMap: function () {
      if (!this.map || !window.L || !this.trail.length) return
      const L = window.L
      const latest = this.trail[this.trail.length - 1]
      const inAlert = Boolean(this.isPerimeterAlert || this.alertActive)
      const markerClass = inAlert ? 'vt-vehicle-marker is-alert' : 'vt-vehicle-marker'
      const lineColor = inAlert ? '#ff5b67' : '#9dff42'

      if (this.homeCircle) {
        this.homeCircle.setStyle({
          color: this.isPerimeterAlert ? '#ff5b67' : '#b5ff5a',
          fillColor: this.isPerimeterAlert ? '#ff5b67' : '#74ff42'
        })
      }

      if (!this.vehicleMarker) {
        this.vehicleMarker = L.marker(latest, {
          icon: L.divIcon({ className: 'vt-vehicle-icon', html: '<div class="' + markerClass + '">V</div>', iconSize: [35, 35], iconAnchor: [17, 17] }),
          zIndexOffset: 1000
        }).addTo(this.map)
      } else {
        this.vehicleMarker.setLatLng(latest)
        this.vehicleMarker.setIcon(L.divIcon({ className: 'vt-vehicle-icon', html: '<div class="' + markerClass + '">V</div>', iconSize: [35, 35], iconAnchor: [17, 17] }))
      }

      const speedInfo = this.telemetry ? '<br>Speed: ' + this.telemetry.speed.toFixed(1) + ' km/h' : ''
      const distInfo = this.telemetry ? '<br>Dist: ' + this.formatDistance(this.telemetry.distance) : ''
      const lockInfo = this.telemetry ? '<br>Lock (sim): ' + (this.telemetry.locked ? 'LOCKED' : 'UNLOCKED') : ''
      this.vehicleMarker.bindPopup('<strong>VEHICLE (SIM)</strong><br>' + latest[0].toFixed(6) + ', ' + latest[1].toFixed(6) + speedInfo + distInfo + lockInfo)

      if (!this.routeLine) {
        this.routeLine = L.polyline(this.trail, {
          color: lineColor,
          weight: 3,
          opacity: 0.85,
          dashArray: '7 6',
          lineCap: 'round'
        }).addTo(this.map)
      } else {
        this.routeLine.setLatLngs(this.trail)
        this.routeLine.setStyle({ color: lineColor })
      }

      if (this.firstVehicleFix) {
        this.map.setView(latest, 16, { animate: false })
        this.firstVehicleFix = false
      }
      this.$nextTick(() => this.map && this.map.invalidateSize())
    }
  },
  mounted() {
    this.clockTimer = window.setInterval(() => { this.now = Date.now() }, 1000)
    this.waitForLeaflet()
    if (this.msg) this.consumeMessage(this.msg)
    // Request cached snapshot from Node-RED when view mounts
    this.send({ topic: 'vt/request_snapshot', payload: 'REQUEST_SNAPSHOT' })
  },
  unmounted() {
    if (this.clockTimer) window.clearInterval(this.clockTimer)
    if (this.leafletTimer) window.clearInterval(this.leafletTimer)
    if (this.map) {
      this.map.remove()
      this.map = null
    }
  }
}
