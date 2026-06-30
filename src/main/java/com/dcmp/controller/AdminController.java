package com.dcmp.controller;

import com.dcmp.store.DataStore;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final DataStore dataStore;

    @GetMapping("/export")
    public ResponseEntity<DataStore.Snapshot> export() {
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=\"ujjwalblogs-backup.json\"")
                .body(dataStore.getSnapshot());
    }

    @PostMapping("/import")
    public ResponseEntity<Void> importData(@RequestBody DataStore.Snapshot snapshot) {
        dataStore.replaceAll(snapshot);
        return ResponseEntity.ok().build();
    }
}
