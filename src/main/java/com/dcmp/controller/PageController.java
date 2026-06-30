package com.dcmp.controller;

import com.dcmp.dto.PageDto;
import com.dcmp.dto.ReorderRequest;
import com.dcmp.service.PageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PageController {

    private final PageService pageService;

    @GetMapping("/categories/{categoryId}/pages")
    public List<PageDto> getByCategoryId(@PathVariable Long categoryId) {
        return pageService.getByCategoryId(categoryId);
    }

    @GetMapping("/pages/{id}")
    public PageDto getById(@PathVariable Long id,
                           @RequestParam(defaultValue = "true") boolean includeBlocks) {
        return pageService.getById(id, includeBlocks);
    }

    @PostMapping("/pages")
    public ResponseEntity<PageDto> create(@RequestBody Map<String, Object> body) {
        Long categoryId = Long.valueOf(body.get("categoryId").toString());
        String title = (String) body.get("title");
        String slug = (String) body.get("slug");
        return ResponseEntity.ok(pageService.create(categoryId, title, slug));
    }

    @PutMapping("/pages/{id}")
    public ResponseEntity<PageDto> update(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(pageService.update(id, body.get("title"), body.get("slug"), body.get("status")));
    }

    @DeleteMapping("/pages/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        pageService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/pages/reorder")
    public ResponseEntity<List<PageDto>> reorder(@RequestBody ReorderRequest req) {
        return ResponseEntity.ok(pageService.reorder(req));
    }

    // Public API
    @GetMapping("/public/categories/{slug}/pages")
    public List<PageDto> getPublishedByCategorySlug(@PathVariable String slug) {
        return pageService.getPublishedByCategorySlug(slug);
    }

    @GetMapping("/public/pages/{slug}")
    public PageDto getPublicBySlug(@PathVariable String slug) {
        return pageService.getBySlug(slug, true);
    }

    @GetMapping("/public/search")
    public List<PageDto> search(@RequestParam(defaultValue = "") String q) {
        return pageService.search(q);
    }
}
