package protocols

import (
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
)

// ConcoxDecoder implements ProtocolDecoder for Concox GPS tracker protocol
// Reference: Concox GT06/GT06N protocol specification
type ConcoxDecoder struct{}

// NewConcoxDecoder creates a new Concox decoder
func NewConcoxDecoder() *ConcoxDecoder {
	return &ConcoxDecoder{}
}

// ProtocolName returns the protocol name
func (d *ConcoxDecoder) ProtocolName() string {
	return "concox"
}

// CanDecode checks if payload matches Concox protocol format
func (d *ConcoxDecoder) CanDecode(payload []byte) bool {
	if len(payload) < 10 {
		return false
	}
	// Concox packets start with 0x78 0x78 (short) or 0x79 0x79 (extended)
	return (payload[0] == 0x78 && payload[1] == 0x78) ||
		(payload[0] == 0x79 && payload[1] == 0x79)
}

// Decode decodes Concox binary payload into telemetry readings
func (d *ConcoxDecoder) Decode(deviceIDStr, tenantIDStr string, payload []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(payload) < 10 {
		return nil, fmt.Errorf("payload too short for Concox protocol")
	}

	if err := uuid.Validate(deviceIDStr); err != nil {
		return nil, fmt.Errorf("invalid device ID: %w", err)
	}

	if err := uuid.Validate(tenantIDStr); err != nil {
		return nil, fmt.Errorf("invalid tenant ID: %w", err)
	}

	var readings []DecodedTelemetry

	// Determine packet type
	isExtended := payload[0] == 0x79
	headerSize := 4
	if isExtended {
		headerSize = 5
	}

	if len(payload) < headerSize+2 {
		return nil, fmt.Errorf("packet too short")
	}

	// Extract protocol number (message type)
	protocolNum := payload[headerSize-1]

	// Extract data length
	var dataLen int
	if isExtended {
		dataLen = int(binary.BigEndian.Uint16(payload[headerSize-3 : headerSize-1]))
	} else {
		dataLen = int(payload[headerSize-2])
	}

	dataStart := headerSize
	dataEnd := dataStart + dataLen
	if len(payload) < dataEnd+2 {
		return nil, fmt.Errorf("packet data incomplete")
	}

	// Extract data portion
	data := payload[dataStart:dataEnd]

	// Verify checksum (last 2 bytes before 0x0D 0x0A)
	checksum := binary.BigEndian.Uint16(payload[dataEnd : dataEnd+2])
	calculated := calculateCRC16(payload[2:dataEnd])
	if checksum != calculated {
		return nil, fmt.Errorf("checksum mismatch: got %04X, expected %04X", checksum, calculated)
	}

	// Decode based on protocol number
	var readingsDecoded []DecodedTelemetry
	var err error

	switch protocolNum {
	case 0x01: // Login message
		readingsDecoded, err = d.decodeLogin(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x12: // GPS location data
		readingsDecoded, err = d.decodeLocation(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x13: // Heartbeat
		readingsDecoded, err = d.decodeHeartbeat(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x16: // Alarm data
		readingsDecoded, _ = d.decodeAlarm(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x17: // GPS + LBS data
		readingsDecoded, err = d.decodeGPSLBS(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x22: // String information (IMEI, etc)
		readingsDecoded, err = d.decodeStringInfo(deviceIDStr, tenantIDStr, data, timestamp)
	case 0x26: // Bluetooth data
		readingsDecoded, err = d.decodeBluetooth(deviceIDStr, tenantIDStr, data, timestamp)
	default:
		// Unknown protocol, create generic reading
		readings = d.createGenericReading(deviceIDStr, tenantIDStr, data, protocolNum, timestamp)
	}

	if err != nil {
		return nil, err
	}

	for i := range readingsDecoded {
		readingsDecoded[i].Metadata["protocol"] = "concox"
		readingsDecoded[i].Metadata["protocol_num"] = fmt.Sprintf("0x%02X", protocolNum)
		readings = append(readings, readingsDecoded[i])
	}

	return readings, nil
}

// decodeLogin decodes 0x01 login message
func (d *ConcoxDecoder) decodeLogin(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(data) < 8 {
		return nil, fmt.Errorf("login data too short")
	}

	// Terminal ID (IMEI) - 8 bytes BCD
	imei := bcdToString(data[0:8])

	reading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		StringValue: imei,
		Value:       0,
		Timestamp:   time.Now().UTC(),
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":    "login",
			"imei":        imei,
			"protocol_num": "0x01",
		},
		DecodedAt: time.Now().UTC(),
	}

	return []DecodedTelemetry{reading}, nil
}

// decodeLocation decodes 0x12 GPS location data
func (d *ConcoxDecoder) decodeLocation(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(data) < 28 {
		return nil, fmt.Errorf("location data too short")
	}

	// Date/Time: 6 bytes BCD (YYMMDDhhmmss)
	dateTime := bcdToTime(data[0:6])

	// GPS info: 1 byte
	_ = data[6]

	// Latitude: 4 bytes (signed, * 1000000)
	latRaw := int32(binary.BigEndian.Uint32(data[7:11]))
	lat := float64(latRaw) / 1000000.0
	if data[6]&0x02 == 0 { // South
		lat = -lat
	}

	// Longitude: 4 bytes (signed, * 1000000)
	lngRaw := int32(binary.BigEndian.Uint32(data[11:15]))
	lng := float64(lngRaw) / 1000000.0
	if data[6]&0x01 == 0 { // West
		lng = -lng
	}

	// Speed: 2 bytes (km/h * 10)
	speed := float64(binary.BigEndian.Uint16(data[15:17])) / 10.0

	// Course: 2 bytes (degrees * 10)
	course := float64(binary.BigEndian.Uint16(data[17:19])) / 10.0

	// Create GPS location
	loc, err := domain.NewGPSLocation(lat, lng)
	if err != nil {
		return nil, err
	}
	loc.Altitude = 0
	loc.Speed = speed
	loc.Heading = course
	loc.Timestamp = dateTime

	// Create readings
	var readings []DecodedTelemetry

	locReading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "location",
		Location: &GPSLocation{
			Latitude:  loc.Latitude,
			Longitude: loc.Longitude,
			Altitude:  loc.Altitude,
			Accuracy:  loc.Accuracy,
			Speed:     loc.Speed,
			Heading:   loc.Heading,
			Timestamp: loc.Timestamp,
		},
		Timestamp: dateTime,
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":     "location",
			"gps_fixed":    fmt.Sprintf("%d", data[6]&0x04),
			"gps_real":     fmt.Sprintf("%d", (data[6]>>2)&0x01),
			"protocol_num": "0x12",
		},
		DecodedAt: time.Now().UTC(),
	}

	readings = append(readings, locReading)

	// Speed reading
	if speed > 0 {
		speedReading := DecodedTelemetry{
			ID:          uuid.New().String(),
			TenantID:    tenantIDStr,
			DeviceID:    deviceIDStr,
			ReadingType: "speed",
			Value:       speed,
			Timestamp:   dateTime,
			Metadata: map[string]string{
				"protocol":     "concox",
				"msg_type":     "speed",
				"protocol_num": "0x12",
			},
			DecodedAt: time.Now().UTC(),
		}
		readings = append(readings, speedReading)
	}

	// Heading reading
	if course > 0 {
		headingReading := DecodedTelemetry{
			ID:          uuid.New().String(),
			TenantID:    tenantIDStr,
			DeviceID:    deviceIDStr,
			ReadingType: "heading",
			Value:       course,
			Timestamp:   dateTime,
			Metadata: map[string]string{
				"protocol":     "concox",
				"msg_type":     "heading",
				"protocol_num": "0x12",
			},
			DecodedAt: time.Now().UTC(),
		}
		readings = append(readings, headingReading)
	}

	return readings, nil
}

// decodeHeartbeat decodes 0x13 heartbeat
func (d *ConcoxDecoder) decodeHeartbeat(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(data) < 10 {
		return nil, fmt.Errorf("heartbeat data too short")
	}

	// Terminal info
	voltage := float64(data[0]) / 10.0       // Battery voltage
	gsmSignal := int(data[1])                // GSM signal strength
	alarmLang := data[2]                     // Alarm/language
	voltageLevel := (data[3] >> 4) & 0x0F    // Voltage level
	gpsStatus := data[3] & 0x0F              // GPS status

	reading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		Value:       voltage,
		Timestamp:   time.Now().UTC(),
		Metadata: map[string]string{
			"protocol":       "concox",
			"msg_type":       "heartbeat",
			"voltage":        fmt.Sprintf("%.1f", voltage),
			"gsm_signal":     strconv.Itoa(gsmSignal),
			"alarm_lang":     fmt.Sprintf("0x%02X", alarmLang),
			"voltage_level":  strconv.Itoa(int(voltageLevel)),
			"gps_status":     strconv.Itoa(int(gpsStatus)),
			"protocol_num":   "0x13",
		},
		DecodedAt: time.Now().UTC(),
	}

	return []DecodedTelemetry{reading}, nil
}

// decodeAlarm decodes 0x16 alarm data
func (d *ConcoxDecoder) decodeAlarm(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(data) < 29 {
		return nil, fmt.Errorf("alarm data too short")
	}

	// Date/Time
	dateTime := bcdToTime(data[0:6])

	// GPS info
	_ = data[6]

	// Latitude/Longitude
	latRaw := int32(binary.BigEndian.Uint32(data[7:11]))
	lngRaw := int32(binary.BigEndian.Uint32(data[11:15]))
	lat := float64(latRaw) / 1000000.0
	lng := float64(lngRaw) / 1000000.0

	// Alarm type
	alarmType := data[28]

	// Create location
	loc, err := domain.NewGPSLocation(lat, lng)
	if err != nil {
		return nil, err
	}
	loc.Timestamp = bcdToTime(data[0:6])

	alarmNames := map[byte]string{
		0x01: "SOS",
		0x02: "Power Cut",
		0x03: "Low Battery",
		0x04: "Geo-fence",
		0x05: "Speed",
		0x09: "Movement",
		0x0A: "GPS Signal Lost",
		0x0B: "GPS Antenna Cut",
	}

	alarmName := "Unknown"
	if name, ok := alarmNames[alarmType]; ok {
		alarmName = name
	}

	var readings []DecodedTelemetry

	// Location reading
	locReading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "location",
		Location: &GPSLocation{
			Latitude:  loc.Latitude,
			Longitude: loc.Longitude,
			Altitude:  loc.Altitude,
			Accuracy:  loc.Accuracy,
			Speed:     loc.Speed,
			Heading:   loc.Heading,
			Timestamp: loc.Timestamp,
		},
		Timestamp: dateTime,
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":     "alarm_location",
			"alarm_type":   fmt.Sprintf("0x%02X", alarmType),
			"alarm_name":   alarmName,
			"protocol_num": "0x16",
		},
		DecodedAt: time.Now().UTC(),
	}
	readings = append(readings, locReading)

	// Alarm reading
	alarmReading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		StringValue: alarmName,
		Value:       float64(alarmType),
		Timestamp:   dateTime,
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":     "alarm",
			"alarm_type":   fmt.Sprintf("0x%02X", alarmType),
			"alarm_name":   alarmName,
			"protocol_num": "0x16",
		},
		DecodedAt: time.Now().UTC(),
	}
	readings = append(readings, alarmReading)

	return readings, nil
}

// decodeGPSLBS decodes 0x17 GPS + LBS data
func (d *ConcoxDecoder) decodeGPSLBS(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	// Similar to location but with additional LBS (cell tower) data
	// For now, delegate to location decoder
	return d.decodeLocation(deviceIDStr, tenantIDStr, data, timestamp)
}

// decodeStringInfo decodes 0x22 string information
func (d *ConcoxDecoder) decodeStringInfo(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	if len(data) < 1 {
		return nil, fmt.Errorf("string info data too short")
	}

	content := string(data[1:])

	var readings []DecodedTelemetry

	switch data[0] {
	case 0x01:
		return []DecodedTelemetry{{
			ID:          uuid.New().String(),
			TenantID:    tenantIDStr,
			DeviceID:    deviceIDStr,
			ReadingType: "custom",
			StringValue: content,
			Value:       0,
			Timestamp:   time.Now().UTC(),
			Metadata: map[string]string{
				"protocol":     "concox",
				"msg_type":     "terminal_id",
				"protocol_num": "0x22",
			},
			DecodedAt: time.Now().UTC(),
		}}, nil
	case 0x02:
		return []DecodedTelemetry{{
			ID:          uuid.New().String(),
			TenantID:    tenantIDStr,
			DeviceID:    deviceIDStr,
			ReadingType: "custom",
			StringValue: content,
			Value:       0,
			Timestamp:   time.Now().UTC(),
			Metadata: map[string]string{
				"protocol":     "concox",
				"msg_type":     "software_version",
				"protocol_num": "0x22",
			},
			DecodedAt: time.Now().UTC(),
		}}, nil
	}

	readings = append(readings, DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		StringValue: fmt.Sprintf("type_%d: %s", data[0], content),
		Value:       0,
		Timestamp:   time.Now().UTC(),
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":     "string_info",
			"protocol_num": "0x22",
		},
		DecodedAt: time.Now().UTC(),
	})
	return readings, nil
}

// decodeBluetooth decodes 0x26 Bluetooth data
func (d *ConcoxDecoder) decodeBluetooth(deviceIDStr, tenantIDStr string, data []byte, timestamp int64) ([]DecodedTelemetry, error) {
	// Bluetooth beacon data - simplified
	return []DecodedTelemetry{{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		StringValue: "bluetooth_data",
		Value:       0,
		Timestamp:   time.Now().UTC(),
		Metadata: map[string]string{
			"protocol":     "concox",
			"msg_type":     "bluetooth",
			"protocol_num": "0x26",
		},
		DecodedAt: time.Now().UTC(),
	}}, nil
}

// createGenericReading creates a generic reading for unknown protocol numbers
func (d *ConcoxDecoder) createGenericReading(deviceIDStr, tenantIDStr string, data []byte, protocolNum byte, timestamp int64) []DecodedTelemetry {
	return []DecodedTelemetry{{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: "custom",
		Value:       0,
		StringValue: hex.EncodeToString(data),
		Timestamp:   time.Now().UTC(),
		Metadata: map[string]string{
			"protocol":      "concox",
			"msg_type":      "unknown",
			"protocol_num":  fmt.Sprintf("0x%02X", protocolNum),
			"data_hex":      hex.EncodeToString(data),
		},
		DecodedAt: time.Now().UTC(),
	}}
}

// Helper functions

func bcdToString(bcd []byte) string {
	var result strings.Builder
	for _, b := range bcd {
		high := (b >> 4) & 0x0F
		low := b & 0x0F
		if high <= 9 {
			result.WriteByte('0' + byte(high))
		}
		if low <= 9 {
			result.WriteByte('0' + byte(low))
		}
	}
	return result.String()
}

func bcdToTime(bcd []byte) time.Time {
	if len(bcd) != 6 {
		return time.Now().UTC()
	}

	year := 2000 + int(bcd[0]>>4)*10 + int(bcd[0]&0x0F)
	month := int(bcd[1]>>4)*10 + int(bcd[1]&0x0F)
	day := int(bcd[2]>>4)*10 + int(bcd[2]&0x0F)
	hour := int(bcd[3]>>4)*10 + int(bcd[3]&0x0F)
	min := int(bcd[4]>>4)*10 + int(bcd[4]&0x0F)
	sec := int(bcd[5]>>4)*10 + int(bcd[5]&0x0F)

	return time.Date(year, time.Month(month), day, hour, min, sec, 0, time.UTC)
}

func calculateCRC16(data []byte) uint16 {
	crc := uint16(0xFFFF)
	for _, b := range data {
		crc ^= uint16(b)
		for i := 0; i < 8; i++ {
			if crc&0x0001 != 0 {
				crc = (crc >> 1) ^ 0xA001
			} else {
				crc >>= 1
			}
		}
	}
	return crc
}