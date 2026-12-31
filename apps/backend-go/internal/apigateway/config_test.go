package apigateway

import (
	"testing"
	"time"

	"github.com/spf13/viper"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestDefaultConfig(t *testing.T) {
	cfg := DefaultConfig()

	assert.NotNil(t, cfg)
	assert.Equal(t, "0.0.0.0", cfg.Server.Host)
	assert.Equal(t, 8080, cfg.Server.Port)
	assert.Equal(t, 30*time.Second, cfg.Server.ReadTimeout)
	assert.Equal(t, 30*time.Second, cfg.Server.WriteTimeout)
	assert.Equal(t, 120*time.Second, cfg.Server.IdleTimeout)

	assert.True(t, cfg.Auth.Enabled)
	assert.Equal(t, "http://keycloak:8080/realms/rutapulso/protocol/openid-connect/certs", cfg.Auth.JWKSURL)
	assert.Equal(t, "http://keycloak:8080/realms/rutapulso", cfg.Auth.Issuer)
	assert.Equal(t, "rutapulso-api", cfg.Auth.Audience)
	assert.Equal(t, "Authorization", cfg.Auth.TokenHeader)

	assert.True(t, cfg.OTEL.Enabled)
	assert.Equal(t, "http://otel-collector:4317", cfg.OTEL.Endpoint)
	assert.Equal(t, "api-gateway", cfg.OTEL.ServiceName)

	assert.True(t, cfg.Metrics.Enabled)
	assert.Equal(t, "/metrics", cfg.Metrics.Path)

	assert.True(t, cfg.CORS.Enabled)
	assert.Contains(t, cfg.CORS.AllowedOrigins, "*")
	assert.Contains(t, cfg.CORS.AllowedMethods, "GET")
	assert.Contains(t, cfg.CORS.AllowedHeaders, "Authorization")

	assert.Len(t, cfg.Proxy.Routes, 3)
	assert.Contains(t, cfg.Proxy.Routes, "fleet")
	assert.Contains(t, cfg.Proxy.Routes, "maintenance")
	assert.Contains(t, cfg.Proxy.Routes, "telemetry")
}

func TestLoadConfig(t *testing.T) {
	v := viper.New()
	v.Set("server.host", "127.0.0.1")
	v.Set("server.port", 9090)
	v.Set("auth.enabled", false)

	cfg, err := LoadConfig(v)
	require.NoError(t, err)

	assert.Equal(t, "127.0.0.1", cfg.Server.Host)
	assert.Equal(t, 9090, cfg.Server.Port)
	assert.False(t, cfg.Auth.Enabled)
}

func TestServerConfigAddr(t *testing.T) {
	cfg := ServerConfig{
		Host: "0.0.0.0",
		Port: 8080,
	}
	assert.Equal(t, "0.0.0.0:8080", cfg.Addr())
}
