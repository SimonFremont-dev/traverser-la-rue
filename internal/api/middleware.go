package api

import (
	"net/http"
	"slices"
	"strings"
)

// CORSMiddleware adds CORS headers to responses.
// This middleware enables cross-origin requests from the React frontend
// during development (Vite dev server on port 5173) and production.
func CORSMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, req *http.Request) {
		origin := req.Header.Get("Origin")

		// Allowed origins for development and production
		// These origins are permitted to make cross-origin requests to the API
		allowedOrigins := []string{
			"http://localhost:5173", // Vite dev server (primary)
			"http://localhost:3000", // Alternative React dev port
			"http://127.0.0.1:5173", // Vite dev server (IP address)
			"http://127.0.0.1:3000", // Alternative React dev port (IP address)
		}

		// Check if the incoming origin is in the allowed list
		originAllowed := slices.Contains(allowedOrigins, origin)

		// Handle OPTIONS preflight requests
		// These are sent by browsers before actual requests to check CORS permissions
		if req.Method == http.MethodOptions {
			// Only set CORS headers if origin is allowed
			if originAllowed {
				writer.Header().Set("Access-Control-Allow-Origin", origin)
				writer.Header().Set("Access-Control-Allow-Credentials", "true")
			}

			// Always set these headers for preflight
			writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
			writer.Header().Set("Access-Control-Max-Age", "86400")

			// Return 200 OK for preflight requests
			writer.WriteHeader(http.StatusOK)

			return
		}

		// Set CORS headers for actual requests (GET, POST, PUT, DELETE, etc.)
		// Only set origin if it's in the allowed list
		if originAllowed {
			writer.Header().Set("Access-Control-Allow-Origin", origin)
			writer.Header().Set("Access-Control-Allow-Credentials", "true")
		}

		// Always set allowed headers
		writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		// Call the next handler in the chain
		next.ServeHTTP(writer, req)
	})
}

// CacheMiddleware adds cache headers to static assets.
// This middleware sets appropriate Cache-Control headers for static files
// to improve performance and reduce server load.
func CacheMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, req *http.Request) {
		// Cache static assets for 1 year (immutable)
		// These files have unique hashes in their names, so they can be cached indefinitely
		staticExtensions := []string{
			".js", ".css", ".png", ".jpg", ".jpeg", ".gif", ".svg",
			".woff", ".woff2", ".ttf", ".eot", ".ico",
		}

		for _, ext := range staticExtensions {
			if strings.HasSuffix(req.URL.Path, ext) {
				writer.Header().Set("Cache-Control", "public, max-age=31536000, immutable")

				break
			}
		}

		// For HTML files, use shorter cache or no-cache
		// to ensure users get the latest version
		if strings.HasSuffix(req.URL.Path, ".html") || req.URL.Path == "/" {
			writer.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
			writer.Header().Set("Pragma", "no-cache")
			writer.Header().Set("Expires", "0")
		}

		// Call the next handler in the chain
		next.ServeHTTP(writer, req)
	})
}
