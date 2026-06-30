package com.dcmp.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SlugUtilTest {

    private final SlugUtil slugUtil = new SlugUtil();

    @Test
    void lowercasesAndHyphenates() {
        assertEquals("hello-world", slugUtil.toSlug("Hello World"));
    }

    @Test
    void stripsDiacritics() {
        assertEquals("cafe-creme", slugUtil.toSlug("Café Crème"));
    }

    @Test
    void collapsesWhitespaceAndPunctuation() {
        assertEquals("a-b-c", slugUtil.toSlug("  a !!  b @@ c  "));
    }

    @Test
    void handlesNull() {
        assertEquals("", slugUtil.toSlug(null));
    }
}
