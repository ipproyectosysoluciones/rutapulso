---
title: Telemetry — Critical Flows
owner: telemetry-team
sources:
  - apps/backend-go/internal/telemetry/application/
  - apps/frontend/src/app/features/telemetry/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Telemetry — Critical Flows

## Flow 1: Device Registration & Installation

```mermaid
sequenceDiagram
    actor Tech as Field Technician
    participant FE as Frontend (Mobile App)
    participant API as Telemetry API
    participant NATS as NATS
    participant Device as GPS Device
    
    Tech->>FE: Scan device QR/IMEI
    FE->>API: POST /devices/register\n{imei, iccid, model, vehicle_id}
    API->>API: Validate IMEI unique\nValidate vehicle exists & unassigned
    API->>API: Create device (status: UNREGISTERED)
    API-->>FE: 201 Created {device_id, pairing_code}
    FE-->>Tech: Pairing code + config
    
    Tech->>Device: Physical install + Power on
    Device->>API: TCP/UDP/MQTT connect + Auth (IMEI + pairing_code)
    API->>API: Validate pairing code\nUpdate device → ACTIVE\nPush initial config
    API->>NATS: Publish DeviceRegisteredEvent
    API-->>Device: Config + ACK
    Device->>API: First reading
    API->>NATS: Publish ReadingReceivedEvent
```

### Installation Checklist (Mobile App)

| Step | Validation |
|------|------------|
| 1. Scan IMEI/ICCID QR | Valid format, not registered |
| 2. Select vehicle | Vehicle exists, no active device |
| 3. Verify power | Device LED indicators |
| 4. Verify GPS | Position accuracy < 10m |
| 5. Verify engine data | RPM, coolant temp, fuel level |
| 6. Test alerts | Trigger test geofence |
| 7. Sign off | Tech + Driver signatures |

---

## Flow 2: Real-Time Ingestion Pipeline

```mermaid
flowchart TB
    subgraph Devices["Devices (10k+)"]
        D1[GPS/CanBus\nTCP/UDP]
        D2[MQTT Devices\nMQTT]
        D3[Modern Devices\nHTTP/WS]
    end
    
    subgraph Ingestion["Ingestion Layer"]
        LB[Load Balancer\nNGINX/HAProxy]
        TCP[TCP Server\nGo net]
        UDP[UDP Server\nGo net]
        MQTT[MQTT Broker\nEMQX/Mosquitto]
        HTTP[HTTP Server\nGo chi/fasthttp]
    end
    
    subgraph Processing["Processing (Go)"]
        Parser[Protocol Parser\nJ1939/OBDII/Propietary]
        Validator[Schema Validator\nProtobuf/JSON]
        Enricher[Device Enricher\nDevice→Vehicle mapping]
        Normalizer[Data Normalizer\nUnits, precision, bounds]
    end
    
    subgraph Streaming["Event Streaming"]
        NATS[NATS JetStream\nStream: TELEMETRY_READINGS]
        Stream1[Readings Subject\ntelemetry.readings.raw]
        Stream2[Events Subject\ntelemetry.events.*]
    end
    
    subgraph Storage["Storage"]
        TSDB[(TimescaleDB\nreadings hypertable)]
        PG[(PostgreSQL\ndevices, alerts, trips)]
        Redis[(Redis\nCache + Session)]
    end
    
    Devices --> LB
    LB --> TCP
    LB --> UDP
    LB --> MQTT
    LB --> HTTP
    
    TCP --> Parser
    UDP --> Parser
    MQTT --> Parser
    HTTP --> Parser
    
    Parser --> Validator
    Validator --> Enricher
    Enricher --> Normalizer
    
    Normalizer --> Stream1
    Normalizer --> Stream2
    
    Stream1 --> TSDB
    Stream2 --> PG
    Stream1 --> Redis
```

### Protocol Adapters

| Protocol | Port | Parser | Use Case |
|----------|------|--------|----------|
| **TCP** | 8080 | Custom binary | Legacy GPS trackers |
| **UDP** | 8081 | Custom binary | High-frequency trackers |
| **MQTT** | 1883/8883 | JSON/Protobuf | Modern devices, IoT |
| **HTTP/WS** | 8082 | JSON/Protobuf | Web-integrated, mobile |

### Data Flow: TCP Ingestion Example

```go
// apps/backend-go/internal/telemetry/infrastructure/ingestion/tcp_server.go
func (s *TCPServer) HandleConnection(conn net.Conn) {
    defer conn.Close()
    
    // 1. Read device identification (first packet)
    imei, pairingCode, err := s.readDeviceIdentity(conn)
    if err != nil { return }
    
    // 2. Validate device
    device, err := s.deviceRepo.GetByIMEI(ctx, imei)
    if err != nil || device.PairingCode != pairingCode {
        conn.Write([]byte("AUTH_FAILED"))
        return
    }
    
    conn.Write([]byte("AUTH_OK"))
    
    // 3. Start reading loop
    scanner := bufio.NewScanner(conn)
    for scanner.Scan() {
        data := scanner.Bytes()
        
        // Parse protocol (J1939, OBDII, proprietary)
        reading, err := s.protocolAdapter.Parse(data, device)
        if err != nil {
            log.Warn("Parse failed", "device", device.ID, "error", err)
            continue
        }
        
        // Validate bounds
        if err := s.validateReading(reading); err != nil {
            continue
        }
        
        // Publish to NATS
        s.js.Publish("telemetry.readings.raw", reading)
        
        // ACK to device
        conn.Write([]byte("OK"))
    }
}
```

---

## Flow 3: Protocol Adapters (J1939, OBDII, TPMS, Proprietary)

```mermaid
sequenceDiagram
    participant Parser as Protocol Parser
    participant Adapter as Protocol Adapter
    participant Registry as Device Registry
    participant NATS as NATS
    
    Parser->>Registry: Get device protocol (by IMEI/model)
    Registry-->>Parser: Protocol: J1939/OBDII/TPMS/Concox/Queclink
    
    alt J1939
        Parser->>Adapter: Parse J1939 PGN\nExtract SPN/FMI values
        Adapter-->>Parser: {spn: 100, fmi: 3, value: 85.5} // Engine temp
    else OBDII
        Parser->>Adapter: Parse PID response\nMode 01 PIDs
        Adapter-->>Parser: {pid: 0x0C, value: 2200} // RPM
    else TPMS
        Parser->>Adapter: Parse TPMS frame\nPosition + Pressure + Temp
        Adapter-->>Parser: [{pos: "FL", pressure: 110, temp: 35}, ...]
    else Proprietary (Concox)
        Parser->>Adapter: Decode Concox protocol\n0x78 0x78 header
        Adapter-->>Parser: Standard reading format
    end
    
    Parser->>NATS: Publish normalized reading
    NATS-->>Processor: Normalized data
```

### Supported Protocols & PGNs

| Protocol | Key PGNs/PIDs | Parsed Fields |
|----------|---------------|---------------|
| **J1939** | 65262 (Engine Temp), 65263 (Fuel), 65274 (Dash), 61444 (Electronic Brake) | Coolant temp, fuel level, RPM, speed, brake pressure |
| **OBDII** | PID 0x0C (RPM), 0x0D (Speed), 0x2F (Fuel %), 0x05 (Coolant) | RPM, speed, fuel, temp |
| **TPMS** | Proprietary frames | Position, pressure (PSI/kPa), temp (°C) |
| **Concox** | 0x01 (Location), 0x13 (Heartbeat), 0x15 (Alarm) | GPS, speed, heading, alarms |
| **Queclink** | @GTRTO, @GTRAL | Location, alerts, config |
| **Coban** | TRACK, ALARM | Location, SOS, geo-fence |

### Adapter Interface

```go
// apps/backend-go/internal/telemetry/infrastructure/adapters/adapter.go
type ProtocolAdapter interface {
    Parse(data []byte, device *domain.Device) (*domain.TelemetryReading, error)
    GetSupportedProtocols() []string
    ValidateFrame(data []byte) bool
}

type J1939Adapter struct{}

func (a *J1939Adapter) Parse(data []byte, device *domain.Device) (*domain.TelemetryReading, error) {
    // 1. Validate checksum
    if !a.validateChecksum(data) {
        return nil, errors.New("checksum mismatch")
    }
    
    // 2. Extract PGN
    pgn := a.extractPGN(data)
    
    // 3. Parse based on PGN
    switch pgn {
    case 65262: // Engine Temperature
        return a.parseEngineTemp(data)
    case 65263: // Fuel Level
        return a.parseFuelLevel(data)
    case 65274: // Dash Display
        return a.parseDashDisplay(data)
    case 61444: // Electronic Brake
        return a.parseBrakePressure(data)
    default:
        return nil, errors.New("unsupported PGN")
    }
}
```

---

## Flow 4: Stream Processing & Alert Generation

```mermaid
flowchart TB
    subgraph NATS["NATS JetStream"]
        Raw[telemetry.readings.raw]
    end
    
    subgraph Processor["Stream Processor (Go Workers)"]
        Consumer[Pull Consumer\nDurable: telemetry-processor]
        Enrich[Device→Vehicle Enrichment]
        Geofence[Geofence Evaluator]
        Driving[Driving Event Detector]
        Anomaly[Anomaly Detector\nRules Engine]
        Trip[Trip Builder]
    end
    
    subgraph Outputs["Output Streams"]
        Readings[telemetry.readings.normalized]
        Events[telemetry.events.*]
        Alerts[telemetry.alerts.*]
        Trips[telemetry.trips.*]
    end
    
    subgraph Storage["Storage"]
        TSDB[(TimescaleDB)]
        PG[(PostgreSQL)]
        Redis[(Redis)]
    end
    
    Raw --> Consumer
    Consumer --> Enrich
    Enrich --> Geofence
    Enrich --> Driving
    Enrich --> Anomaly
    Enrich --> Trip
    
    Geofence --> Events
    Driving --> Events
    Anomaly --> Alerts
    Trip --> Trips
    Enrich --> Readings
    
    Readings --> TSDB
    Events --> PG
    Alerts --> PG
    Trips --> PG
    Events --> Redis
```

### Geofence Evaluation

```go
// apps/backend-go/internal/telemetry/application/geofence_evaluator.go
func (e *GeofenceEvaluator) Evaluate(ctx context.Context, reading domain.TelemetryReading) error {
    // 1. Get active geofences for tenant
    geofences, err := e.geofenceRepo.GetActiveByTenant(ctx, reading.TenantID)
    if err != nil { return err }
    
    point := geom.Point{reading.Position.Lon, reading.Position.Lat}
    
    for _, gf := range geofences {
        // 2. Check if point in geofence
        inside := e.pointInGeometry(point, gf.Geometry)
        wasInside := e.deviceWasInside(ctx, reading.DeviceID, gf.ID)
        
        // 3. Evaluate transitions
        switch {
        case inside && !wasInside && gf.AlertOnEntry:
            e.fireAlert(ctx, GeofenceEntryAlert{DeviceID: reading.DeviceID, GeofenceID: gf.ID, Position: reading.Position})
            e.setDeviceInside(ctx, reading.DeviceID, gf.ID, true)
            
        case !inside && wasInside && gf.AlertOnExit:
            e.fireAlert(ctx, GeofenceExitAlert{DeviceID: reading.DeviceID, GeofenceID: gf.ID, Position: reading.Position})
            e.setDeviceInside(ctx, reading.DeviceID, gf.ID, false)
            
        case inside && gf.MaxTimeInside > 0:
            // Check time inside
            duration := e.getTimeInside(ctx, reading.DeviceID, gf.ID)
            if duration > gf.MaxTimeInside {
                e.fireAlert(ctx, GeofenceTimeExceededAlert{DeviceID: reading.DeviceID, GeofenceID: gf.ID, Duration: duration})
            }
        }
    }
    return nil
}
```

### Driving Event Detection

```go
// apps/backend-go/internal/telemetry/application/driving_detector.go
func (d *DrivingDetector) Detect(ctx context.Context, current, previous domain.TelemetryReading) []domain.DrivingEvent {
    var events []domain.DrivingEvent
    
    // 1. Harsh Braking
    decel := previous.Speed - current.Speed
    timeDiff := current.Timestamp.Sub(previous.Timestamp).Seconds()
    deceleration := decel / timeDiff
    if deceleration > d.config.HarshBrakingThreshold { // -3.5 m/s²
        events = append(events, domain.DrivingEvent{
            Type:       "HARSH_BRAKING",
            Severity:   d.calculateSeverity(deceleration, d.config.HarshBrakingThreshold),
            Position:   current.Position,
            Speed:      current.Speed,
            Value:      deceleration,
            Threshold:  d.config.HarshBrakingThreshold,
            Timestamp:  current.Timestamp,
        })
    }
    
    // 2. Harsh Acceleration
    accel := current.Speed - previous.Speed
    acceleration := accel / timeDiff
    if acceleration > d.config.HarshAccelThreshold { // 3.0 m/s²
        events = append(events, domain.DrivingEvent{
            Type:       "HARSH_ACCELERATION",
            Severity:   d.calculateSeverity(acceleration, d.config.HarshAccelThreshold),
            Position:   current.Position,
            Speed:      current.Speed,
            Value:      acceleration,
            Threshold:  d.config.HarshAccelThreshold,
            Timestamp:  current.Timestamp,
        })
    }
    
    // 3. Harsh Corner (lateral acceleration estimation)
    headingChange := math.Abs(current.Heading - previous.Heading)
    if headingChange > 180 { headingChange = 360 - headingChange }
    lateralG := (current.Speed / 3.6) * (headingChange * math.Pi / 180) / timeDiff
    if lateralG > d.config.HarshCornerThreshold { // 0.4 G
        events = append(events, domain.DrivingEvent{
            Type:       "HARSH_CORNER",
            Severity:   d.calculateSeverity(lateralG, d.config.HarshCornerThreshold),
            Position:   current.Position,
            Speed:      current.Speed,
            Value:      lateralG,
            Threshold:  d.config.HarshCornerThreshold,
            Timestamp:  current.Timestamp,
        })
    }
    
    // 4. Speeding
    speedLimit := d.getSpeedLimit(ctx, current.Position)
    if current.Speed > speedLimit + d.config.SpeedingTolerance {
        events = append(events, domain.DrivingEvent{
            Type:       "SPEEDING",
            Severity:   d.calculateSeverity(current.Speed - speedLimit, d.config.SpeedingTolerance),
            Position:   current.Position,
            Speed:      current.Speed,
            Value:      current.Speed - speedLimit,
            Threshold:  speedLimit + d.config.SpeedingTolerance,
            Timestamp:  current.Timestamp,
        })
    }
    
    // 5. Excessive Idling
    if current.Speed == 0 && previous.Speed == 0 {
        idleDuration := current.Timestamp.Sub(previous.Timestamp)
        if idleDuration > d.config.IdlingThreshold { // 10 min
            events = append(events, domain.DrivingEvent{
                Type:       "EXCESSIVE_IDLING",
                Severity:   "WARNING",
                Position:   current.Position,
                Speed:      0,
                Value:      idleDuration.Minutes(),
                Threshold:  d.config.IdlingThreshold.Minutes(),
                Timestamp:  current.Timestamp,
            })
        }
    }
    
    return events
}
```

### Anomaly Rules Engine (DSL)

```go
// apps/backend-go/internal/telemetry/domain/rules_engine.go
type RuleEngine struct {
    rules []Rule
}

type Rule struct {
    ID          string
    Name        string
    Condition   string  // DSL: "fuel_drop > 10% IN 5min"
    Severity    string  // INFO, WARNING, CRITICAL
    Actions     []Action
}

type Action struct {
    Type   string // CREATE_ALERT, CREATE_WO, BLOCK_CARD, NOTIFY
    Params map[string]interface{}
}

// Example rules
var DefaultRules = []Rule{
    {
        ID:        "fuel_theft",
        Name:      "Fuel Theft Detection",
        Condition: "fuel_level_drop > 10% AND time_window < 5min AND vehicle_moving == false",
        Severity:  "CRITICAL",
        Actions: []Action{
            {Type: "CREATE_ALERT", Params: map[string]interface{}{"type": "FUEL_THEFT"}},
            {Type: "CREATE_WO", Params: map[string]interface{}{"type": "CORRECTIVE", "priority": "CRITICAL"}},
            {Type: "BLOCK_FUEL_CARD", Params: map[string]interface{}{"vehicle_id": "{{vehicle_id}}"}},
        },
    },
    {
        ID:        "engine_overheat",
        Name:      "Engine Overheating",
        Condition: "coolant_temp > 105 AND duration > 10min",
        Severity:  "CRITICAL",
        Actions: []Action{
            {Type: "CREATE_ALERT", Params: map[string]interface{}{"type": "ENGINE_OVERHEAT"}},
            {Type: "CREATE_WO", Params: map[string]interface{}{"type": "PREDICTIVE", "priority": "CRITICAL"}},
        },
    },
    {
        ID:        "low_tire_pressure",
        Name:      "Low Tire Pressure",
        Condition: "ANY(tpms.pressure < target * 0.8) AND duration > 30min",
        Severity:  "WARNING",
        Actions: []Action{
            {Type: "CREATE_ALERT", Params: map[string]interface{}{"type": "TPMS_LOW"}},
            {Type: "CREATE_WO", Params: map[string]interface{}{"type": "PREDICTIVE", "priority": "HIGH"}},
        },
    },
    {
        ID:        "battery_low",
        Name:      "Low Battery Voltage",
        Condition: "battery_voltage < 22V AND duration > 1h", // 24V system
        Severity:  "WARNING",
        Actions: []Action{
            {Type: "CREATE_ALERT", Params: map[string]interface{}{"type": "BATTERY_LOW"}},
            {Type: "CREATE_WO", Params: map[string]interface{}{"type": "PREDICTIVE", "priority": "HIGH"}},
        },
    },
    {
        ID:        "harsh_driving_pattern",
        Name:      "Aggressive Driving Pattern",
        Condition: "COUNT(harsh_events) > 5 IN 1h",
        Severity:  "WARNING",
        Actions: []Action{
            {Type: "CREATE_ALERT", Params: map[string]interface{}{"type": "DRIVING_BEHAVIOR"}},
            {Type: "NOTIFY", Params: map[string]interface{}{"channel": "OPS_MANAGER"}},
        },
    },
}
```

---

## Flow 5: Trip Building & Replay

```mermaid
sequenceDiagram
    participant Processor as Trip Processor
    participant NATS as NATS
    participant TSDB as TimescaleDB
    participant PG as PostgreSQL
    
    Processor->>NATS: Consume telemetry.readings.normalized
    
    loop Per Reading
        Processor->>Processor: Check if new trip start\n(ignition on + movement > 500m)
        Processor->>Processor: Check if trip end\n(ignition off + stopped > 5min)
        
        alt New Trip
            Processor->>PG: INSERT trip (status: IN_PROGRESS)
            Processor->>NATS: Publish TripStartedEvent
        else Trip Continuing
            Processor->>Processor: Accumulate metrics\n- Distance (GPS)\n- Fuel (level diff)\n- Events (harsh, speeding, idle)
        else Trip End
            Processor->>PG: UPDATE trip (COMPLETED, metrics)
            Processor->>NATS: Publish TripEndedEvent
        end
    end
    
    par Async
        NATS-->>Analytics: Trip events for ML/reporting
    end
```

### Trip Replay API

```go
// GET /api/v1/telemetry/trips/{id}/replay
func (h *TripHandler) GetReplay(c *gin.Context) {
    tripID := c.Param("id")
    
    // 1. Get trip metadata
    trip, err := h.tripRepo.GetByID(ctx, tripID)
    if err != nil { c.JSON(404, gin.H{"error": "trip_not_found"}); return }
    
    // 2. Get readings for replay (1min aggregate for performance)
    readings, err := h.readingRepo.GetForReplay(ctx, tripID, c.Query("interval"))
    if err != nil { c.JSON(500, gin.H{"error": "readings_failed"}); return }
    
    // 3. Build replay frames
    frames := buildReplayFrames(trip, readings)
    
    c.JSON(200, gin.H{
        "trip": trip,
        "frames": frames,
        "stats": calculateTripStats(frames),
    })
}
```

### Replay Frame Structure

```json
{
  "trip_id": "uuid",
  "frames": [
    {
      "timestamp": "2026-01-15T10:30:00Z",
      "position": {"lon": -74.0721, "lat": 4.7110},
      "speed": 85.5,
      "heading": 180,
      "fuel_level": 67.3,
      "engine_rpm": 2100,
      "coolant_temp": 92,
      "events": [
        {"type": "HARSH_BRAKING", "severity": "WARNING", "value": -4.2}
      ]
    }
  ],
  "stats": {
    "distance_km": 245.7,
    "duration_min": 312,
    "avg_speed": 47.2,
    "max_speed": 105,
    "fuel_consumed_l": 85.4,
    "harsh_events": 3,
    "idle_time_min": 25
  }
}
```

---

## Flow 6: OTA Firmware & Config Updates

```mermaid
sequenceDiagram
    actor Admin as Fleet Admin
    participant FE as Frontend
    participant API as Telemetry API
    participant NATS as NATS
    participant Device as GPS Device
    
    Admin->>FE: Create config update (interval, thresholds)
    FE->>API: POST /devices/{id}/config\n{interval_moving: 15, interval_stopped: 300}
    API->>API: Validate config\nCreate DeviceConfig (status: PENDING)
    API->>NATS: Publish ConfigUpdateEvent\n{device_id, config_version, payload}
    API-->>FE: 202 Accepted {config_id}
    
    Device->>API: Periodic check-in / MQTT subscribe
    API->>Device: Push config (MQTT/TCP)
    Device->>API: ACK config applied
    API->>API: Update DeviceConfig → APPLIED
    API->>NATS: Publish ConfigAppliedEvent
    
    alt Failure
        Device->>API: NACK / Timeout
        API->>API: Retry (max 3) / Mark FAILED
        NATS-->>Admin: ConfigFailedEvent
    end
```

### OTA Firmware Update

```mermaid
sequenceDiagram
    Admin->>FE: Upload firmware (.bin) + release notes
    FE->>API: POST /firmware\n{file, version, compatible_models[]}
    API->>API: Store in S3/MinIO\nCreate Firmware record
    
    Admin->>FE: Schedule rollout (staged: 5% → 25% → 100%)
    FE->>API: POST /firmware/{id}/deploy\n{stages: [{percent: 5, delay: 1h}, {percent: 25, delay: 24h}, {percent: 100}]}
    
    loop Per Stage
        API->>NATS: Publish FirmwareDeployEvent\n{device_ids[], firmware_url, version}
        NATS-->>Devices: OTA notification (MQTT/TCP)
        Devices->>API: Download + Verify + Install
        Devices->>API: Report result (success/failed)
        API->>API: Track progress
        
        alt Failure rate > 5%
            API->>API: Pause rollout\nAlert admin
        end
    end
    
    Admin->>FE: Monitor rollout dashboard
```

---

## Flow 7: Live Map & Dashboard Data Flow

```mermaid
flowchart LR
    subgraph Frontend["Frontend (Angular + MapLibre)"]
        Map[Live Map Component]
        Dash[Dashboard Widgets]
        WS[WebSocket Client\nTanStack Query]
    end
    
    subgraph Backend["Backend"]
        WS_Server[WebSocket Server\nSocket.io/NATS WS]
        Cache[Redis Cache\nVehicle positions]
        TSDB[TimescaleDB\nHistorical]
    end
    
    WS <--WebSocket--> WS_Server
    WS_Server --> Cache
    WS_Server --> TSDB
    
    Map -->|Subscriptions| WS
    Dash -->|REST + WS| WS
    
    Cache -.->|Pub/Sub| WS_Server
    TSDB -.->|Continuous Agg| WS_Server
```

### WebSocket Message Types

```typescript
// Client → Server
interface ClientMessage {
  type: 'SUBSCRIBE' | 'UNSUBSCRIBE' | 'GET_HISTORY';
  payload: {
    vehicleIds?: string[];
    geofenceIds?: string[];
    bounds?: [[number, number], [number, number]];
    timeRange?: {from: string, to: string};
  };
}

// Server → Client
interface ServerMessage {
  type: 'VEHICLE_POSITION' | 'VEHICLE_STATUS' | 'ALERT' | 'TRIP_UPDATE' | 'HISTORY';
  payload: any;
}

// Vehicle Position (high frequency ~1-5s)
{
  "type": "VEHICLE_POSITION",
  "payload": {
    "vehicleId": "uuid",
    "position": {"lon": -74.0721, "lat": 4.7110},
    "speed": 85.5,
    "heading": 180,
    "status": "ACTIVE",
    "timestamp": "2026-01-15T10:30:45.123Z"
  }
}

// Alert (event-driven)
{
  "type": "ALERT",
  "payload": {
    "alertId": "uuid",
    "type": "GEOFENCE_ENTRY",
    "severity": "WARNING",
    "vehicleId": "uuid",
    "position": {"lon": -74.0721, "lat": 4.7110},
    "message": "Vehicle entered restricted zone",
    "timestamp": "2026-01-15T10:30:45.123Z"
  }
}
```

---

## Flow 8: Historical Queries & Analytics

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant API as Telemetry API
    participant TSDB as TimescaleDB
    participant PG as PostgreSQL
    
    FE->>API: GET /telemetry/history\n?vehicle_id=xxx&from=...&to=...&interval=1min
    API->>API: Validate permissions (tenant + vehicle)
    
    alt Raw readings
        API->>TSDB: SELECT * FROM readings_1min\nWHERE vehicle_id=... AND time BETWEEN ... AND ...
    else Aggregated
        API->>TSDB: SELECT * FROM continuous_aggregate\nWHERE vehicle_id=... AND bucket BETWEEN ... AND ...
    end
    
    TSDB-->>API: Time-series data
    API->>API: Transform to frontend format
    API-->>FE: 200 OK {series: [...]}
```

### Continuous Aggregates (Pre-computed)

```sql
-- 1-minute aggregate (for charts)
CREATE MATERIALIZED VIEW readings_1min
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 minute', time) AS bucket,
    tenant_id,
    device_id,
    vehicle_id,
    AVG(speed) AS avg_speed,
    MAX(speed) AS max_speed,
    LAST(odometer, time) AS last_odometer,
    AVG(fuel_level) AS avg_fuel,
    AVG(coolant_temp) AS avg_temp,
    COUNT(*) AS reading_count
FROM readings
GROUP BY bucket, tenant_id, device_id, vehicle_id;

-- 1-hour aggregate (for daily reports)
CREATE MATERIALIZED VIEW readings_1hour
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 hour', time) AS bucket,
    tenant_id,
    vehicle_id,
    AVG(speed) AS avg_speed,
    MAX(speed) AS max_speed,
    LAST(odometer, time) - FIRST(odometer, time) AS distance_km,
    FIRST(fuel_level, time) - LAST(fuel_level, time) AS fuel_consumed,
    COUNT(*) FILTER (WHERE tpms IS NOT NULL) AS tpms_readings
FROM readings
GROUP BY bucket, tenant_id, vehicle_id;

-- Refresh policies
SELECT add_continuous_aggregate_policy('readings_1min', 
    start_offset => INTERVAL '2 minutes',
    end_offset => INTERVAL '1 minute',
    schedule_interval => INTERVAL '1 minute');

SELECT add_continuous_aggregate_policy('readings_1hour',
    start_offset => INTERVAL '2 hours',
    end_offset => INTERVAL '1 hour', 
    schedule_interval => INTERVAL '1 hour');
```

---

## Related Decisions

- [Telemetry Data](data.md) — Hypertable, Events, Schema
- [Telemetry States](states.md) — Device, Trip, Alert states
- [ADR-0004](../../adr/0004-event-sourcing-telemetry.md): Event Sourcing Telemetry
- [Maintenance Flows](../maintenance/flows.md) — DTC → Predictive WO
- [Maintenance States](../maintenance/states.md) — Predictive WO states
- [Fuel Flows](../fuel/flows.md) — Tank level validation
- [Tires Flows](../tires/flows.md) — TPMS integration