package com.dcmp.dto;

import lombok.Data;

@Data
public class BlockDto {
    private Long id;
    private Long pageId;
    private String type;
    private String content;
    private Integer orderIndex;
}
