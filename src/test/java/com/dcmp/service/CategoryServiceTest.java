package com.dcmp.service;

import com.dcmp.dto.BlockDto;
import com.dcmp.dto.CategoryDto;
import com.dcmp.dto.PageDto;
import com.dcmp.store.DataStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class CategoryServiceTest {

    private CategoryService categoryService;
    private PageService pageService;
    private BlockService blockService;

    @BeforeEach
    void setUp(@TempDir Path dir) {
        DataStore store = new DataStore();
        ReflectionTestUtils.setField(store, "dataDir", dir.toString());
        store.load();
        SlugUtil slugUtil = new SlugUtil();
        blockService = new BlockService(store);
        pageService = new PageService(store, blockService, slugUtil);
        categoryService = new CategoryService(store, slugUtil, pageService);
    }

    @Test
    void generatesUniqueSlugsForDuplicateNames() {
        CategoryDto first = categoryService.create("Tech");
        CategoryDto second = categoryService.create("Tech");
        assertEquals("tech", first.getSlug());
        assertEquals("tech-1", second.getSlug());
    }

    @Test
    void deletingCategoryCascadesToPagesAndBlocks() {
        CategoryDto cat = categoryService.create("Tech");
        PageDto page = pageService.create(cat.getId(), "Hello", null);
        BlockDto block = blockService.create(page.getId(), "paragraph", "{\"text\":\"hi\"}");

        categoryService.delete(cat.getId());

        assertTrue(pageService.getByCategoryId(cat.getId()).isEmpty(), "pages should be soft-deleted");
        assertTrue(blockService.getByPageId(page.getId()).isEmpty(), "blocks should be removed");
        assertNotNull(block.getId());
    }
}
