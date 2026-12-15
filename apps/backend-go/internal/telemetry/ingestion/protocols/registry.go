package protocols

import (
	"sync"
)

// ProtocolDecoder defines the interface for protocol decoders
type ProtocolDecoder interface {
	// Decode decodes raw payload into telemetry readings
	Decode(deviceID string, tenantID string, payload []byte, timestamp int64) ([]DecodedTelemetry, error)

	// ProtocolName returns the protocol name
	ProtocolName() string

	// CanDecode checks if this decoder can handle the payload
	CanDecode(payload []byte) bool
}

// Registry manages protocol decoders
type Registry struct {
	mu        sync.RWMutex
	decoders  map[string]ProtocolDecoder
	byName    map[string]ProtocolDecoder
}

// NewRegistry creates a new protocol registry
func NewRegistry() *Registry {
	return &Registry{
		decoders: make(map[string]ProtocolDecoder),
		byName:   make(map[string]ProtocolDecoder),
	}
}

// Register registers a protocol decoder
func (r *Registry) Register(decoder ProtocolDecoder) {
	r.mu.Lock()
	defer r.mu.Unlock()

	name := decoder.ProtocolName()
	r.decoders[name] = decoder
	r.byName[name] = decoder
}

// Get returns a decoder by protocol name
func (r *Registry) Get(name string) (ProtocolDecoder, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	decoder, ok := r.byName[name]
	return decoder, ok
}

// GetByPayload attempts to find a decoder that can handle the payload
func (r *Registry) GetByPayload(payload []byte) (ProtocolDecoder, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, decoder := range r.decoders {
		if decoder.CanDecode(payload) {
			return decoder, true
		}
	}
	return nil, false
}

// List returns all registered decoder names
func (r *Registry) List() []string {
	r.mu.RLock()
	defer r.mu.RUnlock()

	names := make([]string, 0, len(r.byName))
	for name := range r.byName {
		names = append(names, name)
	}
	return names
}

// DefaultRegistry creates a registry with all built-in decoders
func DefaultRegistry() *Registry {
	r := NewRegistry()

	// Register built-in decoders
	r.Register(NewJSONDecoder())
	r.Register(NewConcoxDecoder())

	// TODO: Register other decoders when implemented
	// r.Register(NewQueclinkDecoder())
	// r.Register(NewCobanDecoder())
	// r.Register(NewJ1939Decoder())
	// r.Register(NewOBDIIDecoder())
	// r.Register(NewTPMSDecoder())

	return r
}