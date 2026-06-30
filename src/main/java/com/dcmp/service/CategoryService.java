package com.dcmp.service;

import com.dcmp.dto.CategoryDto;
import com.dcmp.dto.ReorderRequest;
import com.dcmp.entity.Category;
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
public class CategoryService {

    private final DataStore dataStore;
    private final SlugUtil slugUtil;
    private final PageService pageService;

    public List<CategoryDto> getAll() {
        return dataStore.getCategories().stream()
                .filter(c -> c.getDeletedAt() == null)
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public CategoryDto create(String name) {
        String slug = uniqueSlug(slugUtil.toSlug(name));
        long count = getAll().size();
        Category cat = new Category();
        cat.setId(dataStore.nextCategoryId());
        cat.setName(name);
        cat.setSlug(slug);
        cat.setOrderIndex((int) count);
        dataStore.addCategory(cat);
        return toDto(cat);
    }

    public CategoryDto update(Long id, String name, String slug) {
        Category cat = findActive(id);
        cat.setName(name);
        if (slug != null && !slug.equals(cat.getSlug())) {
            if (slugExists(slug)) throw new ConflictException("Slug already in use");
            cat.setSlug(slug);
        }
        cat.setUpdatedAt(LocalDateTime.now());
        dataStore.updateCategory(cat);
        return toDto(cat);
    }

    public void delete(Long id) {
        Category cat = findActive(id);
        cat.setDeletedAt(LocalDateTime.now());
        dataStore.updateCategory(cat);
        pageService.deleteByCategory(id); // cascade to pages + their blocks
    }

    public List<CategoryDto> reorder(ReorderRequest req) {
        List<Category> all = dataStore.getCategories();
        for (int i = 0; i < req.getIds().size(); i++) {
            final int order = i;
            long targetId = req.getIds().get(i);
            all.stream().filter(c -> c.getId().equals(targetId)).findFirst()
                    .ifPresent(c -> c.setOrderIndex(order));
        }
        dataStore.saveAllCategories(all);
        return getAll();
    }

    private Category findActive(Long id) {
        return dataStore.getCategories().stream()
                .filter(c -> c.getId().equals(id) && c.getDeletedAt() == null)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Category not found"));
    }

    private boolean slugExists(String slug) {
        return dataStore.getCategories().stream().anyMatch(c -> slug.equals(c.getSlug()));
    }

    private String uniqueSlug(String base) {
        if (!slugExists(base)) return base;
        int i = 1;
        while (slugExists(base + "-" + i)) i++;
        return base + "-" + i;
    }

    public CategoryDto toDto(Category c) {
        CategoryDto dto = new CategoryDto();
        dto.setId(c.getId());
        dto.setName(c.getName());
        dto.setSlug(c.getSlug());
        dto.setOrderIndex(c.getOrderIndex());
        dto.setCreatedAt(c.getCreatedAt());
        dto.setUpdatedAt(c.getUpdatedAt());
        return dto;
    }
}
