package com.dcmp.exception;

/** Thrown when a requested entity does not exist (or is soft-deleted). Maps to HTTP 404. */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
