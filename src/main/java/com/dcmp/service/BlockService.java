package com.dcmp.service;

import com.dcmp.dto.BlockDto;
import com.dcmp.dto.ReorderRequest;
import com.dcmp.entity.Block;
import com.dcmp.exception.NotFoundException;
import com.dcmp.store.DataStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BlockService {

    private final DataStore dataStore;

    public List<BlockDto> getByPageId(Long pageId) {
        return dataStore.getBlocks().stream()
                .filter(b -> b.getPageId().equals(pageId))
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public BlockDto create(Long pageId, String type, String content) {
        long count = getByPageId(pageId).size();
        Block block = new Block();
        block.setId(dataStore.nextBlockId());
        block.setPageId(pageId);
        block.setType(type);
        block.setContent(content);
        block.setOrderIndex((int) count);
        dataStore.addBlock(block);
        return toDto(block);
    }

    public BlockDto update(Long id, String type, String content) {
        Block block = dataStore.getBlocks().stream()
                .filter(b -> b.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Block not found"));
        if (type != null) block.setType(type);
        if (content != null) block.setContent(content);
        block.setUpdatedAt(LocalDateTime.now());
        dataStore.updateBlock(block);
        return toDto(block);
    }

    public void delete(Long id) {
        dataStore.deleteBlock(id);
    }

    public List<BlockDto> reorder(Long pageId, ReorderRequest req) {
        List<Block> all = dataStore.getBlocks();
        for (int i = 0; i < req.getIds().size(); i++) {
            final int order = i;
            long targetId = req.getIds().get(i);
            all.stream().filter(b -> b.getId().equals(targetId)).findFirst()
                    .ifPresent(b -> b.setOrderIndex(order));
        }
        dataStore.saveAllBlocks(all);
        return getByPageId(pageId);
    }

    public BlockDto toDto(Block b) {
        BlockDto dto = new BlockDto();
        dto.setId(b.getId());
        dto.setPageId(b.getPageId());
        dto.setType(b.getType());
        dto.setContent(b.getContent());
        dto.setOrderIndex(b.getOrderIndex());
        return dto;
    }
}
