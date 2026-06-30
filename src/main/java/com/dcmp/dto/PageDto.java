package com.dcmp.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class PageDto {
    private Long id;
    private Long categoryId;
    private String categorySlug;
    private String title;
    private String slug;
    private String status;
    private Integer orderIndex;
    private List<BlockDto> blocks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
