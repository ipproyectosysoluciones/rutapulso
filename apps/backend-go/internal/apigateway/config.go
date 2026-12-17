package apigateway

import (
	"strconv"
	"time"

	"github.com/spf13/viper"
)

// Config holds the API Gateway configuration
type Config struct {
	Server   ServerConfig   `mapstructure:"server"`
	Auth     AuthConfig     `mapstructure:"auth"`
	Proxy    ProxyConfig    `mapstructure:"proxy"`
	OTEL     OTELConfig     `mapstructure:"otel"`
	Metrics  MetricsConfig  `mapstructure:"metrics"`
	CORS     CORSConfig     `mapstructure:"cors"`
}

// ServerConfig holds HTTP server configuration
type ServerConfig struct {
	Host         string        `mapstructure:"host"`
	Port         int           `mapstructure:"port"`
	ReadTimeout  time.Duration `mapstructure:"read_timeout"`
	WriteTimeout time.Duration `mapstructure:"write_timeout"`
	IdleTimeout  time.Duration `mapstructure:"idle_timeout"`
}

// Addr returns the server address
func (s ServerConfig) Addr() string {
	return s.Host + ":" + strconv.Itoa(s.Port)
}

// AuthConfig holds authentication configuration
type AuthConfig struct {
	Enabled      bool   `mapstructure:"enabled"`
	JWKSURL      string `mapstructure:"jwks_url"`
	Issuer       string `mapstructure:"issuer"`
	Audience     string `mapstructure:"audience"`
	TokenHeader  string `mapstructure:"token_header"`
}

// ProxyConfig holds reverse proxy configuration
type ProxyConfig struct {
	Routes map[string]RouteConfig `mapstructure:"routes"`
}

// RouteConfig holds individual route configuration
type RouteConfig struct {
	Target       string            `mapstructure:"target"`
	PathPrefix   string            `mapstructure:"path_prefix"`
	StripPrefix  bool              `mapstructure:"strip_prefix"`
	Headers      map[string]string `mapstructure:"headers"`
	Timeout      time.Duration     `mapstructure:"timeout"`
	RetryEnabled bool              `mapstructure:"retry_enabled"`
	MaxRetries   int               `mapstructure:"max_retries"`
}

// OTELConfig holds OpenTelemetry configuration
type OTELConfig struct {
	Enabled     bool   `mapstructure:"enabled"`
	Endpoint    string `mapstructure:"endpoint"`
	ServiceName string `mapstructure:"service_name"`
	Sampler     string `mapstructure:"sampler"`
}

// MetricsConfig holds Prometheus metrics configuration
type MetricsConfig struct {
	Enabled bool   `mapstructure:"enabled"`
	Path    string `mapstructure:"path"`
}

// CORSConfig holds CORS configuration
type CORSConfig struct {
	Enabled        bool     `mapstructure:"enabled"`
	AllowedOrigins []string `mapstructure:"allowed_origins"`
	AllowedMethods []string `mapstructure:"allowed_methods"`
	AllowedHeaders []string `mapstructure:"allowed_headers"`
	ExposedHeaders []string `mapstructure:"exposed_headers"`
	MaxAge         int      `mapstructure:"max_age"`
}

// LoadConfig loads configuration from viper
func LoadConfig(v *viper.Viper) (*Config, error) {
	var cfg Config
	if err := v.Unmarshal(&cfg); err != nil {
		return nil, err
	}
	return &cfg, nil
}

// DefaultConfig returns a default configuration
func DefaultConfig() *Config {
	return &Config{
		Server: ServerConfig{
			Host:         "0.0.0.0",
			Port:         8080,
			ReadTimeout:  30 * time.Second,
			WriteTimeout: 30 * time.Second,
			IdleTimeout:  120 * time.Second,
		},
		Auth: AuthConfig{
			Enabled:     true,
			JWKSURL:     "http://keycloak:8080/realms/rutapulso/protocol/openid-connect/certs",
			Issuer:      "http://keycloak:8080/realms/rutapulso",
			Audience:    "rutapulso-api",
			TokenHeader: "Authorization",
		},
		Proxy: ProxyConfig{
			Routes: map[string]RouteConfig{
				"fleet": {
					Target:       "http://fleet-service:8080",
					PathPrefix:   "/api/v1/fleet",
					StripPrefix:  true,
					Timeout:      30 * time.Second,
					RetryEnabled: true,
					MaxRetries:   3,
				},
				"maintenance": {
					Target:       "http://maintenance-service:8080",
					PathPrefix:   "/api/v1/maintenance",
					StripPrefix:  true,
					Timeout:      30 * time.Second,
					RetryEnabled: true,
					MaxRetries:   3,
				},
				"telemetry": {
					Target:       "http://telemetry-service:8080",
					PathPrefix:   "/api/v1/telemetry",
					StripPrefix:  true,
					Timeout:      30 * time.Second,
					RetryEnabled: true,
					MaxRetries:   3,
				},
			},
		},
		OTEL: OTELConfig{
			Enabled:     true,
			Endpoint:    "http://otel-collector:4317",
			ServiceName: "api-gateway",
			Sampler:     "parentbased_traceidratio",
		},
		Metrics: MetricsConfig{
			Enabled: true,
			Path:    "/metrics",
		},
		CORS: CORSConfig{
			Enabled:        true,
			AllowedOrigins: []string{"*"},
			AllowedMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
			AllowedHeaders: []string{"Accept", "Authorization", "Content-Type", "X-Correlation-ID", "X-Request-ID"},
			ExposedHeaders: []string{"X-Correlation-ID", "X-Request-ID"},
			MaxAge:         86400,
		},
	}
}