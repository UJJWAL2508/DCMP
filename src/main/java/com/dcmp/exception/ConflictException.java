package com.dcmp.exception;

/** Thrown when a request conflicts with current state (e.g. a slug already in use). Maps to HTTP 409. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
