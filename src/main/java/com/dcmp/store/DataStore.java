package com.dcmp.store;

import com.dcmp.entity.Block;
import com.dcmp.entity.Category;
import com.dcmp.entity.Page;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.annotation.PostConstruct;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataStore {

    private final ObjectMapper mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    @Value("${dcmp.data-dir:data}")
    private String dataDir;

    private List<Category> categories = new ArrayList<>();
    private List<Page> pages = new ArrayList<>();
    private List<Block> blocks = new ArrayList<>();
    private long categorySeq = 1;
    private long pageSeq = 1;
    private long blockSeq = 1;

    private Path dataFile() {
        return Paths.get(dataDir, "store.json");
    }

    @PostConstruct
    public synchronized void load() {
        Path file = dataFile();
        try {
            Files.createDirectories(file.getParent());
            if (!Files.exists(file)) {
                // First run — write an empty snapshot so the file exists immediately
                save();
                return;
            }
            Snapshot snap = mapper.readValue(file.toFile(), Snapshot.class);
            categories = snap.getCategories();
            pages = snap.getPages();
            blocks = snap.getBlocks();
            categorySeq = snap.getCategorySeq();
            pageSeq = snap.getPageSeq();
            blockSeq = snap.getBlockSeq();
        } catch (IOException e) {
            throw new RuntimeException("Failed to initialise data store at " + file, e);
        }
    }

    public synchronized void save() {
        Path file = dataFile();
        Path tmp = file.resolveSibling(file.getFileName() + ".tmp");
        try {
            Files.createDirectories(file.getParent());
            Snapshot snap = new Snapshot(
                    new ArrayList<>(categories), new ArrayList<>(pages), new ArrayList<>(blocks),
                    categorySeq, pageSeq, blockSeq);
            mapper.writeValue(tmp.toFile(), snap);
            Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException e) {
            throw new RuntimeException("Failed to save data store", e);
        }
    }

    // ID generators
    public synchronized long nextCategoryId() { return categorySeq++; }
    public synchronized long nextPageId()     { return pageSeq++; }
    public synchronized long nextBlockId()    { return blockSeq++; }

    // Snapshot reads — return copies so callers can't mutate internal state
    public synchronized List<Category> getCategories() { return new ArrayList<>(categories); }
    public synchronized List<Page>     getPages()      { return new ArrayList<>(pages); }
    public synchronized List<Block>    getBlocks()     { return new ArrayList<>(blocks); }

    // Mutations — each replaces in-place then flushes to disk
    public synchronized void addCategory(Category c)    { categories.add(c); save(); }
    public synchronized void updateCategory(Category c) { categories.replaceAll(x -> x.getId().equals(c.getId()) ? c : x); save(); }

    public synchronized void addPage(Page p)    { pages.add(p); save(); }
    public synchronized void updatePage(Page p) { pages.replaceAll(x -> x.getId().equals(p.getId()) ? p : x); save(); }

    public synchronized void addBlock(Block b)    { blocks.add(b); save(); }
    public synchronized void updateBlock(Block b) { blocks.replaceAll(x -> x.getId().equals(b.getId()) ? b : x); save(); }
    public synchronized void deleteBlock(Long id) { blocks.removeIf(b -> b.getId().equals(id)); save(); }
    public synchronized void deleteBlocksByPage(Long pageId) { blocks.removeIf(b -> b.getPageId().equals(pageId)); save(); }

    // Bulk reorder — one save instead of N
    public synchronized void saveAllCategories(List<Category> updated) { categories = new ArrayList<>(updated); save(); }
    public synchronized void saveAllPages(List<Page> updated)          { pages = new ArrayList<>(updated); save(); }
    public synchronized void saveAllBlocks(List<Block> updated)        { blocks = new ArrayList<>(updated); save(); }

    // Export / Import
    public synchronized Snapshot getSnapshot() {
        return new Snapshot(new ArrayList<>(categories), new ArrayList<>(pages),
                new ArrayList<>(blocks), categorySeq, pageSeq, blockSeq);
    }

    public synchronized void replaceAll(Snapshot snapshot) {
        validate(snapshot);
        backupCurrent();
        this.categories = new ArrayList<>(snapshot.getCategories());
        this.pages      = new ArrayList<>(snapshot.getPages());
        this.blocks     = new ArrayList<>(snapshot.getBlocks());
        this.categorySeq = snapshot.getCategorySeq();
        this.pageSeq     = snapshot.getPageSeq();
        this.blockSeq    = snapshot.getBlockSeq();
        save();
    }

    /** Reject malformed imports before they can clobber good data. */
    private void validate(Snapshot s) {
        if (s == null) throw new IllegalArgumentException("Import payload is empty");
        if (s.getCategories() == null || s.getPages() == null || s.getBlocks() == null) {
            throw new IllegalArgumentException("Import is missing categories, pages, or blocks");
        }
        if (s.getCategorySeq() < 1 || s.getPageSeq() < 1 || s.getBlockSeq() < 1) {
            throw new IllegalArgumentException("Import has invalid ID sequence counters");
        }
    }

    /** Snapshot the current store to a timestamped file so a bad import is always recoverable. */
    private void backupCurrent() {
        Path file = dataFile();
        if (!Files.exists(file)) return; // nothing to back up yet
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
        Path backup = file.resolveSibling("store-backup-" + stamp + ".json");
        try {
            Files.copy(file, backup, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            // Never let a backup failure block recovery of the store itself; surface it loudly.
            throw new RuntimeException("Refusing to import: could not back up existing data at " + backup, e);
        }
    }

    @Data
    @NoArgsConstructor
    public static class Snapshot {
        private List<Category> categories = new ArrayList<>();
        private List<Page> pages = new ArrayList<>();
        private List<Block> blocks = new ArrayList<>();
        private long categorySeq = 1;
        private long pageSeq = 1;
        private long blockSeq = 1;

        public Snapshot(List<Category> categories, List<Page> pages, List<Block> blocks,
                        long categorySeq, long pageSeq, long blockSeq) {
            this.categories = categories;
            this.pages = pages;
            this.blocks = blocks;
            this.categorySeq = categorySeq;
            this.pageSeq = pageSeq;
            this.blockSeq = blockSeq;
        }
    }
}
