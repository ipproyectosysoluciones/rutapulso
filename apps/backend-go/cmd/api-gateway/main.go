package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/apigateway"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"github.com/spf13/viper"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.26.0"
	"go.uber.org/zap"
)

func main() {
	// Initialize logger
	logger, err := zap.NewProduction()
	if err != nil {
		panic(err)
	}
	defer func() { _ = logger.Sync() }()

	// Load configuration
	cfg := loadConfig()
	if cfg == nil {
		logger.Fatal("Failed to load configuration")
	}

	// Initialize OpenTelemetry
	if cfg.OTEL.Enabled {
		tp, err := initTracer(cfg)
		if err != nil {
			logger.Warn("Failed to initialize tracer", zap.Error(err))
		} else {
			defer func() {
				if err := tp.Shutdown(context.Background()); err != nil {
					logger.Warn("Failed to shutdown tracer provider", zap.Error(err))
				}
			}()
		}
	}

	// Create router
	r := chi.NewRouter()

	// Middleware
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(shared.CorrelationMiddleware)
	r.Use(middleware.Timeout(60 * time.Second))

	// CORS
	if cfg.CORS.Enabled {
		r.Use(cors.Handler(cors.Options{
			AllowedOrigins: cfg.CORS.AllowedOrigins,
			AllowedMethods: cfg.CORS.AllowedMethods,
			AllowedHeaders: cfg.CORS.AllowedHeaders,
			ExposedHeaders: cfg.CORS.ExposedHeaders,
			MaxAge:         cfg.CORS.MaxAge,
		}))
	}

	// Metrics
	if cfg.Metrics.Enabled {
		r.Handle(cfg.Metrics.Path, promhttp.Handler())
	}

	// Health check (no auth required)
	r.Get("/health", healthHandler)
	r.Get("/ready", readyHandler)

	// API routes (with auth)
	r.Group(func(r chi.Router) {
		if cfg.Auth.Enabled {
			r.Use(apigateway.AuthMiddleware(cfg.Auth))
		}
		// Mount proxy routes
		proxyHandler := apigateway.NewProxyHandler(cfg.Proxy)
		proxyRouter := proxyHandler.RouteHandler(cfg.Proxy)
		r.Mount("/", proxyRouter)
	})

	// Create HTTP server
	server := &http.Server{
		Addr:         cfg.Server.Addr(),
		Handler:      r,
		ReadTimeout:  cfg.Server.ReadTimeout,
		WriteTimeout: cfg.Server.WriteTimeout,
		IdleTimeout:  cfg.Server.IdleTimeout,
	}

	// Start server in a goroutine
	go func() {
		logger.Info("Starting API Gateway",
			zap.String("address", server.Addr),
		)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Server failed", zap.Error(err))
		}
	}()

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down server...")

	// Graceful shutdown
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		logger.Fatal("Server forced to shutdown", zap.Error(err))
	}

	logger.Info("Server exited")
}

func loadConfig() *apigateway.Config {
	v := viper.New()

	// Set defaults
	defaultCfg := apigateway.DefaultConfig()
	v.SetDefault("server.host", defaultCfg.Server.Host)
	v.SetDefault("server.port", defaultCfg.Server.Port)
	v.SetDefault("server.read_timeout", defaultCfg.Server.ReadTimeout.String())
	v.SetDefault("server.write_timeout", defaultCfg.Server.WriteTimeout.String())
	v.SetDefault("server.idle_timeout", defaultCfg.Server.IdleTimeout.String())
	v.SetDefault("auth.enabled", defaultCfg.Auth.Enabled)
	v.SetDefault("auth.jwks_url", defaultCfg.Auth.JWKSURL)
	v.SetDefault("auth.issuer", defaultCfg.Auth.Issuer)
	v.SetDefault("auth.audience", defaultCfg.Auth.Audience)
	v.SetDefault("auth.token_header", defaultCfg.Auth.TokenHeader)
	v.SetDefault("otel.enabled", defaultCfg.OTEL.Enabled)
	v.SetDefault("otel.endpoint", defaultCfg.OTEL.Endpoint)
	v.SetDefault("otel.service_name", defaultCfg.OTEL.ServiceName)
	v.SetDefault("otel.sampler", defaultCfg.OTEL.Sampler)
	v.SetDefault("metrics.enabled", defaultCfg.Metrics.Enabled)
	v.SetDefault("metrics.path", defaultCfg.Metrics.Path)
	v.SetDefault("cors.enabled", defaultCfg.CORS.Enabled)
	v.SetDefault("cors.allowed_origins", defaultCfg.CORS.AllowedOrigins)
	v.SetDefault("cors.allowed_methods", defaultCfg.CORS.AllowedMethods)
	v.SetDefault("cors.allowed_headers", defaultCfg.CORS.AllowedHeaders)
	v.SetDefault("cors.exposed_headers", defaultCfg.CORS.ExposedHeaders)
	v.SetDefault("cors.max_age", defaultCfg.CORS.MaxAge)

	// Proxy defaults
	for name, route := range defaultCfg.Proxy.Routes {
		v.SetDefault("proxy.routes."+name+".target", route.Target)
		v.SetDefault("proxy.routes."+name+".path_prefix", route.PathPrefix)
		v.SetDefault("proxy.routes."+name+".strip_prefix", route.StripPrefix)
		v.SetDefault("proxy.routes."+name+".timeout", route.Timeout.String())
		v.SetDefault("proxy.routes."+name+".retry_enabled", route.RetryEnabled)
		v.SetDefault("proxy.routes."+name+".max_retries", route.MaxRetries)
	}

	// Config file
	v.SetConfigName("config")
	v.SetConfigType("yaml")
	v.AddConfigPath(".")
	v.AddConfigPath("./config")
	v.AddConfigPath("/etc/api-gateway")

	// Environment variables
	v.AutomaticEnv()
	v.SetEnvPrefix("APIGATEWAY")

	// Read config file
	if err := v.ReadInConfig(); err != nil {
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			zap.L().Warn("Error reading config file", zap.Error(err))
		}
	}

	cfg, err := apigateway.LoadConfig(v)
	if err != nil {
		zap.L().Fatal("Failed to unmarshal config", zap.Error(err))
	}

	return cfg
}

func initTracer(cfg *apigateway.Config) (*sdktrace.TracerProvider, error) {
	ctx := context.Background()

	exporter, err := otlptracegrpc.New(ctx,
		otlptracegrpc.WithEndpoint(cfg.OTEL.Endpoint),
		otlptracegrpc.WithInsecure(),
	)
	if err != nil {
		return nil, err
	}

	res, err := resource.New(ctx,
		resource.WithAttributes(
			semconv.ServiceName(cfg.OTEL.ServiceName),
		),
	)
	if err != nil {
		return nil, err
	}

	tp := sdktrace.NewTracerProvider(
		sdktrace.WithBatcher(exporter),
		sdktrace.WithResource(res),
	)
	otel.SetTracerProvider(tp)
	otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{},
		propagation.Baggage{},
	))

	return tp, nil
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(`{"status":"ok"}`))
}

func readyHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(`{"status":"ready"}`))
}
