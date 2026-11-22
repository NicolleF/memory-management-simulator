package br.furb.core.model;

import br.furb.core.strategies.AllocationStrategy;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public class Memory {
    private final int totalSize;
    private final PartitioningType partitioningType;
    private final CoalescingPolicy coalescingPolicy;
    private final List<Integer> fixedPartitionSizes;
    private final List<MemoryBlock> blocks = new ArrayList<>();

    public Memory(int totalSize) {
        this(totalSize, PartitioningType.RELOCATABLE, CoalescingPolicy.MERGE_ADJACENT, List.of());
    }

    public Memory(int totalSize, PartitioningType partitioningType, CoalescingPolicy coalescingPolicy,
                  List<Integer> fixedPartitionSizes) {
        if (totalSize <= 0) {
            throw new IllegalArgumentException("O tamanho da memória deve ser positivo.");
        }
        this.totalSize = totalSize;
        this.partitioningType = Objects.requireNonNull(partitioningType);
        this.coalescingPolicy = Objects.requireNonNull(coalescingPolicy);
        this.fixedPartitionSizes = List.copyOf(fixedPartitionSizes);
        initializeBlocks();
    }

    public int getTotalSize() {
        return totalSize;
    }

    public PartitioningType getPartitioningType() {
        return partitioningType;
    }

    public CoalescingPolicy getCoalescingPolicy() {
        return coalescingPolicy;
    }

    public List<MemoryBlock> getBlocks() {
        return List.copyOf(blocks);
    }

    public boolean alocar(Process process, AllocationStrategy strategy) {
        Objects.requireNonNull(strategy, "A estratégia é obrigatória.");
        return strategy.alocarMemoria(this, process);
    }

    public boolean alocarNoBloco(Process process, MemoryBlock block) {
        Objects.requireNonNull(process, "O processo é obrigatório.");
        Objects.requireNonNull(block, "O bloco é obrigatório.");
        int index = blocks.indexOf(block);
        if (index < 0 || !block.isFree() || block.size() < process.size()) {
            return false;
        }

        int allocatedSize = partitioningType == PartitioningType.FIXED ? block.size() : process.size();
        blocks.set(index, new MemoryBlock(block.start(), allocatedSize, process));
        if (partitioningType == PartitioningType.FIXED) {
            return true;
        }
        int remainingSize = block.size() - process.size();
        if (remainingSize > 0) {
            blocks.add(index + 1, new MemoryBlock(block.start() + process.size(), remainingSize, null));
        }
        return true;
    }

    public boolean liberar(String processId) {
        Objects.requireNonNull(processId, "O identificador do processo é obrigatório.");
        int index = -1;
        for (int i = 0; i < blocks.size(); i++) {
            Process process = blocks.get(i).process();
            if (process != null && process.id().equals(processId)) {
                index = i;
                break;
            }
        }
        if (index < 0) {
            return false;
        }

        MemoryBlock released = blocks.get(index);
        blocks.set(index, new MemoryBlock(released.start(), released.size(), null));
        if (partitioningType == PartitioningType.RELOCATABLE
                && coalescingPolicy == CoalescingPolicy.MERGE_ADJACENT
                && index > 0 && blocks.get(index - 1).isFree()) {
            MemoryBlock previous = blocks.get(index - 1);
            released = new MemoryBlock(previous.start(), previous.size() + released.size(), null);
            blocks.set(index - 1, released);
            blocks.remove(index);
            index--;
        }
        if (partitioningType == PartitioningType.RELOCATABLE
                && coalescingPolicy == CoalescingPolicy.MERGE_ADJACENT
                && index + 1 < blocks.size() && blocks.get(index + 1).isFree()) {
            MemoryBlock next = blocks.get(index + 1);
            MemoryBlock current = blocks.get(index);
            blocks.set(index, new MemoryBlock(current.start(), current.size() + next.size(), null));
            blocks.remove(index + 1);
        }
        return true;
    }

    public void reiniciar() {
        blocks.clear();
        initializeBlocks();
    }

    public void compactar() {
        if (partitioningType != PartitioningType.RELOCATABLE) {
            throw new IllegalStateException("A compactação está disponível apenas para memória relocável.");
        }
        int address = 0;
        List<MemoryBlock> compacted = new ArrayList<>();
        for (MemoryBlock block : blocks) {
            if (!block.isFree()) {
                compacted.add(new MemoryBlock(address, block.size(), block.process()));
                address += block.size();
            }
        }
        if (address < totalSize) {
            compacted.add(new MemoryBlock(address, totalSize - address, null));
        }
        blocks.clear();
        blocks.addAll(compacted);
    }

    private void initializeBlocks() {
        if (partitioningType == PartitioningType.RELOCATABLE) {
            blocks.add(new MemoryBlock(0, totalSize, null));
            return;
        }
        int address = 0;
        for (int size : fixedPartitionSizes) {
            if (size <= 0 || address + size > totalSize) {
                throw new IllegalArgumentException("Os tamanhos das partições fixas devem ser positivos e caber na memória.");
            }
            blocks.add(new MemoryBlock(address, size, null));
            address += size;
        }
        if (address != totalSize) {
            throw new IllegalArgumentException("A soma das partições fixas deve corresponder ao tamanho da memória.");
        }
    }
}
