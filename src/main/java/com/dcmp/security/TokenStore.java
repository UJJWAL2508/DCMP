package com.dcmp.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory store of opaque session tokens. Tokens are lost on restart (operators
 * simply log in again) which is acceptable for a single-admin personal CMS and avoids
 * the complexity of a signing-key / refresh-token scheme. Expired tokens are evicted
 * lazily on lookup.
 */
@Component
public class TokenStore {

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Long> tokens = new ConcurrentHashMap<>();

    /** Token lifetime in hours (default 12). */
    @Value("${dcmp.auth.token-ttl-hours:12}")
    private long ttlHours;

    public String issue() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.put(token, System.currentTimeMillis() + ttlHours * 3_600_000L);
        return token;
    }

    public boolean isValid(String token) {
        if (token == null) return false;
        Long expiry = tokens.get(token);
        if (expiry == null) return false;
        if (System.currentTimeMillis() > expiry) {
            tokens.remove(token);
            return false;
        }
        return true;
    }

    public void revoke(String token) {
        if (token != null) tokens.remove(token);
    }
}
