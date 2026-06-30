package com.dcmp.controller;

import com.dcmp.dto.BlockDto;
import com.dcmp.dto.ReorderRequest;
import com.dcmp.service.BlockService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blocks")
@RequiredArgsConstructor
public class BlockController {

    private final BlockService blockService;

    @PostMapping
    public ResponseEntity<BlockDto> create(@RequestBody Map<String, Object> body) {
        Long pageId = Long.valueOf(body.get("pageId").toString());
        String type = (String) body.get("type");
        String content = (String) body.get("content");
        return ResponseEntity.ok(blockService.create(pageId, type, content));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BlockDto> update(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(blockService.update(id, body.get("type"), body.get("content")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        blockService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/reorder/{pageId}")
    public ResponseEntity<List<BlockDto>> reorder(@PathVariable Long pageId, @RequestBody ReorderRequest req) {
        return ResponseEntity.ok(blockService.reorder(pageId, req));
    }
}
