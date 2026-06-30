package com.dcmp.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;

/**
 * Enforces authentication on the admin API. Everything under /api/** requires a valid
 * bearer token EXCEPT the public allowlist below. This is the real access control —
 * the frontend route guard is only cosmetic.
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    private final TokenStore tokenStore;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        if (isPublic(request)) {
            return true;
        }
        String token = extractToken(request);
        if (tokenStore.isValid(token)) {
            return true;
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(),
                Map.of("error", "Authentication required"));
        return false;
    }

    /** Endpoints reachable without a token. */
    private boolean isPublic(HttpServletRequest request) {
        // CORS preflight must never be blocked
        if (HttpMethod.OPTIONS.matches(request.getMethod())) return true;

        String path = request.getRequestURI();
        if (path.equals("/api/auth/login")) return true;
        if (path.startsWith("/api/public/")) return true;
        // The public site reads the category list for navigation
        if (HttpMethod.GET.matches(request.getMethod()) && path.equals("/api/categories")) return true;

        return false;
    }

    public static String extractToken(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7).trim();
        }
        return null;
    }
}
