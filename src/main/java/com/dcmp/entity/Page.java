package com.dcmp.entity;

import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class Page {
    private Long id;
    private Long categoryId;
    private String title;
    private String slug;
    private String status = "draft";
    private Integer orderIndex = 0;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
    private LocalDateTime deletedAt;
}
