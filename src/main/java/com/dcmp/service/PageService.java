package com.dcmp.service;

import com.dcmp.dto.PageDto;
import com.dcmp.dto.ReorderRequest;
import com.dcmp.entity.Category;
import com.dcmp.entity.Page;
import com.dcmp.exception.ConflictException;
import com.dcmp.exception.NotFoundException;
import com.dcmp.store.DataStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PageService {

    private final DataStore dataStore;
    private final BlockService blockService;
    private final SlugUtil slugUtil;

    public List<PageDto> getByCategoryId(Long categoryId) {
        return dataStore.getPages().stream()
                .filter(p -> p.getCategoryId().equals(categoryId) && p.getDeletedAt() == null)
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(p -> toDto(p, false))
                .collect(Collectors.toList());
    }

    public List<PageDto> getPublishedByCategorySlug(String slug) {
        Category cat = findCategoryBySlug(slug);
        return dataStore.getPages().stream()
                .filter(p -> p.getCategoryId().equals(cat.getId())
                        && "published".equals(p.getStatus())
                        && p.getDeletedAt() == null)
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(p -> toDto(p, false))
                .collect(Collectors.toList());
    }

    public PageDto getById(Long id, boolean includeBlocks) {
        return toDto(findActivePage(id), includeBlocks);
    }

    public PageDto getBySlug(String slug, boolean includeBlocks) {
        Page page = dataStore.getPages().stream()
                .filter(p -> slug.equals(p.getSlug()) && p.getDeletedAt() == null)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Page not found"));
        return toDto(page, includeBlocks);
    }

    public PageDto create(Long categoryId, String title, String customSlug) {
        Category cat = findActiveCategory(categoryId);
        String base = (customSlug != null && !customSlug.isBlank())
                ? slugUtil.toSlug(customSlug)
                : cat.getSlug() + "-" + slugUtil.toSlug(title);
        String slug = uniqueSlug(base);
        long count = getByCategoryId(categoryId).size();
        Page page = new Page();
        page.setId(dataStore.nextPageId());
        page.setCategoryId(categoryId);
        page.setTitle(title);
        page.setSlug(slug);
        page.setStatus("draft");
        page.setOrderIndex((int) count);
        dataStore.addPage(page);
        return toDto(page, false);
    }

    public PageDto update(Long id, String title, String slug, String status) {
        Page page = findActivePage(id);
        if (title != null) page.setTitle(title);
        if (slug != null && !slug.equals(page.getSlug())) {
            if (slugExists(slug)) throw new ConflictException("Slug already in use");
            page.setSlug(slug);
        }
        if (status != null) page.setStatus(status);
        page.setUpdatedAt(LocalDateTime.now());
        dataStore.updatePage(page);
        return toDto(page, false);
    }

    public void delete(Long id) {
        Page page = findActivePage(id);
        page.setDeletedAt(LocalDateTime.now());
        dataStore.updatePage(page);
        dataStore.deleteBlocksByPage(id); // cascade: orphaned blocks serve no purpose
    }

    /** Cascade from a category deletion: soft-delete every active page in it and drop their blocks. */
    public void deleteByCategory(Long categoryId) {
        dataStore.getPages().stream()
                .filter(p -> p.getCategoryId().equals(categoryId) && p.getDeletedAt() == null)
                .map(Page::getId)
                .toList()
                .forEach(this::delete);
    }

    public List<PageDto> reorder(ReorderRequest req) {
        List<Page> all = dataStore.getPages();
        for (int i = 0; i < req.getIds().size(); i++) {
            final int order = i;
            long targetId = req.getIds().get(i);
            all.stream().filter(p -> p.getId().equals(targetId)).findFirst()
                    .ifPresent(p -> p.setOrderIndex(order));
        }
        dataStore.saveAllPages(all);
        if (req.getIds().isEmpty()) return List.of();
        Page first = all.stream().filter(p -> p.getId().equals(req.getIds().get(0))).findFirst().orElse(null);
        return first != null ? getByCategoryId(first.getCategoryId()) : List.of();
    }

    private Page findActivePage(Long id) {
        return dataStore.getPages().stream()
                .filter(p -> p.getId().equals(id) && p.getDeletedAt() == null)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Page not found"));
    }

    private Category findActiveCategory(Long id) {
        return dataStore.getCategories().stream()
                .filter(c -> c.getId().equals(id) && c.getDeletedAt() == null)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Category not found"));
    }

    private Category findCategoryBySlug(String slug) {
        return dataStore.getCategories().stream()
                .filter(c -> slug.equals(c.getSlug()) && c.getDeletedAt() == null)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Category not found"));
    }

    private boolean slugExists(String slug) {
        return dataStore.getPages().stream().anyMatch(p -> slug.equals(p.getSlug()));
    }

    private String uniqueSlug(String base) {
        if (!slugExists(base)) return base;
        int i = 1;
        while (slugExists(base + "-" + i)) i++;
        return base + "-" + i;
    }

    public PageDto toDto(Page p, boolean includeBlocks) {
        Category cat = dataStore.getCategories().stream()
                .filter(c -> c.getId().equals(p.getCategoryId()))
                .findFirst().orElse(null);
        PageDto dto = new PageDto();
        dto.setId(p.getId());
        dto.setCategoryId(p.getCategoryId());
        dto.setCategorySlug(cat != null ? cat.getSlug() : null);
        dto.setTitle(p.getTitle());
        dto.setSlug(p.getSlug());
        dto.setStatus(p.getStatus());
        dto.setOrderIndex(p.getOrderIndex());
        dto.setCreatedAt(p.getCreatedAt());
        dto.setUpdatedAt(p.getUpdatedAt());
        if (includeBlocks) dto.setBlocks(blockService.getByPageId(p.getId()));
        return dto;
    }

    public List<PageDto> search(String query) {
        if (query == null || query.isBlank()) return List.of();
        String lower = query.toLowerCase().trim();
        return dataStore.getPages().stream()
                .filter(p -> p.getDeletedAt() == null
                        && "published".equals(p.getStatus())
                        && p.getTitle().toLowerCase().contains(lower))
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(p -> toDto(p, false))
                .collect(Collectors.toList());
    }
}
