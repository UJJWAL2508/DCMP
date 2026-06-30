package com.dcmp.controller;

import com.dcmp.security.AuthInterceptor;
import com.dcmp.security.TokenStore;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final TokenStore tokenStore;

    @Value("${dcmp.admin.username:admin}")
    private String adminUsername;

    @Value("${dcmp.admin.password:admin}")
    private String adminPassword;

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String username = body.getOrDefault("username", "");
        String password = body.getOrDefault("password", "");
        if (constantTimeEquals(adminUsername, username) && constantTimeEquals(adminPassword, password)) {
            String token = tokenStore.issue();
            return ResponseEntity.ok(Map.of("success", true, "token", token));
        }
        return ResponseEntity.status(401).body(Map.of("success", false, "error", "Invalid credentials"));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        tokenStore.revoke(AuthInterceptor.extractToken(request));
        return ResponseEntity.noContent().build();
    }

    /** Lets the frontend confirm a stored token is still valid (reaches here only if the interceptor passed). */
    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me() {
        return ResponseEntity.ok(Map.of("authenticated", true));
    }

    /** Constant-time compare so login timing can't leak the credentials. */
    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8));
    }
}
