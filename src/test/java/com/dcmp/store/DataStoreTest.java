package com.dcmp.store;

import com.dcmp.entity.Category;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DataStoreTest {

    private DataStore newStore(Path dir) {
        DataStore store = new DataStore();
        ReflectionTestUtils.setField(store, "dataDir", dir.toString());
        store.load();
        return store;
    }

    @Test
    void persistsAndReloadsFromDisk(@TempDir Path dir) {
        DataStore store = newStore(dir);
        Category c = new Category();
        c.setId(store.nextCategoryId());
        c.setName("Tech");
        c.setSlug("tech");
        store.addCategory(c);

        // A fresh instance over the same directory should see the saved data
        DataStore reloaded = newStore(dir);
        List<Category> cats = reloaded.getCategories();
        assertEquals(1, cats.size());
        assertEquals("Tech", cats.get(0).getName());
    }

    @Test
    void importBacksUpExistingDataAndRejectsGarbage(@TempDir Path dir) throws Exception {
        DataStore store = newStore(dir);
        Category c = new Category();
        c.setId(store.nextCategoryId());
        c.setName("Original");
        store.addCategory(c);

        // A valid import should snapshot the previous store first
        DataStore.Snapshot good = new DataStore.Snapshot(List.of(), List.of(), List.of(), 1, 1, 1);
        store.replaceAll(good);
        assertEquals(0, store.getCategories().size());
        try (var files = Files.list(dir)) {
            assertTrue(files.anyMatch(p -> p.getFileName().toString().startsWith("store-backup-")),
                    "expected a timestamped backup to be written before overwrite");
        }

        // A malformed import must be rejected, not silently wipe data
        DataStore.Snapshot bad = new DataStore.Snapshot();
        bad.setCategories(null);
        assertThrows(IllegalArgumentException.class, () -> store.replaceAll(bad));
    }
}
