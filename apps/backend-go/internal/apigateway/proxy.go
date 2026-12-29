package apigateway

import (
	"net/http"
	"net/http/httputil"
	"net/url"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"go.uber.org/zap"
)

// ProxyHandler handles reverse proxying to backend services
type ProxyHandler struct {
	proxies map[string]*httputil.ReverseProxy
	logger  *zap.Logger
}

// NewProxyHandler creates a new proxy handler
func NewProxyHandler(cfg ProxyConfig) *ProxyHandler {
	logger, _ := zap.NewProduction()
	ph := &ProxyHandler{
		proxies: make(map[string]*httputil.ReverseProxy),
		logger:  logger,
	}

	for name, route := range cfg.Routes {
		targetURL, err := url.Parse(route.Target)
		if err != nil {
			logger.Warn("Invalid target URL", zap.String("route", name), zap.Error(err))
			continue
		}

		proxy := httputil.NewSingleHostReverseProxy(targetURL)

		// Customize director to handle path stripping and headers
		originalDirector := proxy.Director
		proxy.Director = func(req *http.Request) {
			originalDirector(req)

			// Strip path prefix if configured
			if route.StripPrefix {
				req.URL.Path = strings.TrimPrefix(req.URL.Path, route.PathPrefix)
				if req.URL.Path == "" || !strings.HasPrefix(req.URL.Path, "/") {
					req.URL.Path = "/" + req.URL.Path
				}
			}

			// Add custom headers
			for k, v := range route.Headers {
				req.Header.Set(k, v)
			}

			// Forward correlation ID
			if correlationID := req.Header.Get("X-Correlation-ID"); correlationID != "" {
				req.Header.Set("X-Correlation-ID", correlationID)
			}

			// Add X-Forwarded headers
			req.Header.Set("X-Forwarded-Host", req.Host)
			req.Header.Set("X-Forwarded-Proto", "http")
		}

		// Customize error handler
		proxy.ErrorHandler = func(w http.ResponseWriter, r *http.Request, err error) {
			logger.Error("Proxy error",
				zap.String("route", name),
				zap.String("target", route.Target),
				zap.Error(err),
			)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadGateway)
			w.Write([]byte(`{"error":"bad gateway"}`))
		}

		// Customize transport for timeouts and retries
		proxy.Transport = &http.Transport{
			Proxy:                 http.ProxyFromEnvironment,
			DialContext:           proxy.Transport.(*http.Transport).DialContext,
			MaxIdleConns:          100,
			IdleConnTimeout:       90 * time.Second,
			TLSHandshakeTimeout:   10 * time.Second,
			ExpectContinueTimeout: 1 * time.Second,
			ResponseHeaderTimeout: route.Timeout,
		}

		ph.proxies[name] = proxy
	}

	return ph
}

// ServeHTTP implements http.Handler
func (ph *ProxyHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// Find matching route
	for name, proxy := range ph.proxies {
		routePrefix := "/" + name // Simple routing by name prefix
		if strings.HasPrefix(r.URL.Path, routePrefix) {
			ph.logger.Debug("Proxying request", zap.String("route", name), zap.String("path", r.URL.Path))
			proxy.ServeHTTP(w, r)
			return
		}
	}

	// No matching route
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNotFound)
	w.Write([]byte(`{"error":"route not found"}`))
}

// RouteHandler returns a chi.Router with all proxy routes mounted
func (ph *ProxyHandler) RouteHandler(cfg ProxyConfig) chi.Router {
	r := chi.NewRouter()

	for name, route := range cfg.Routes {
		if proxy, ok := ph.proxies[name]; ok {
			// Mount the proxy at the path prefix
			r.Mount(route.PathPrefix, http.StripPrefix(route.PathPrefix, proxy))
		}
	}

	return r
}

// RetryableProxy adds retry logic to a proxy
func RetryableProxy(proxy *httputil.ReverseProxy, maxRetries int, retryInterval time.Duration) *httputil.ReverseProxy {
	retryProxy := *proxy
	originalTransport := retryProxy.Transport

	retryProxy.Transport = &retryTransport{
		transport:     originalTransport,
		maxRetries:    maxRetries,
		retryInterval: retryInterval,
	}

	return &retryProxy
}

type retryTransport struct {
	transport     http.RoundTripper
	maxRetries    int
	retryInterval time.Duration
}

func (rt *retryTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	var lastErr error
	for i := 0; i <= rt.maxRetries; i++ {
		resp, err := rt.transport.RoundTrip(req)
		if err == nil && resp.StatusCode < 500 {
			return resp, nil
		}
		lastErr = err
		if i < rt.maxRetries {
			time.Sleep(rt.retryInterval)
		}
	}
	return nil, lastErr
}

// Context keys
const (
	ProxyTargetKey = contextKey("proxy_target")
)

type contextKey string
