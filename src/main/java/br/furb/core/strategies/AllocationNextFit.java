package br.furb.core.strategies;

import br.furb.core.model.Memory;
import br.furb.core.model.MemoryBlock;
import br.furb.core.model.Process;
import java.util.List;
import java.util.Objects;

public class AllocationNextFit implements AllocationStrategy {
    private int searchAddress;

    @Override
    public boolean alocarMemoria(Memory memory, Process process) {
        Objects.requireNonNull(memory, "A memória é obrigatória.");
        Objects.requireNonNull(process, "O processo é obrigatório.");

        List<MemoryBlock> blocks = memory.getBlocks();
        if (blocks.isEmpty()) {
            return false;
        }

        int startIndex = findStartIndex(blocks);
        for (int offset = 0; offset < blocks.size(); offset++) {
            MemoryBlock block = blocks.get((startIndex + offset) % blocks.size());
            if (block.isFree() && block.size() >= process.size()) {
                boolean allocated = memory.alocarNoBloco(process, block);
                if (allocated) {
                    searchAddress = block.start();
                }
                return allocated;
            }
        }
        return false;
    }

    private int findStartIndex(List<MemoryBlock> blocks) {
        for (int i = 0; i < blocks.size(); i++) {
            MemoryBlock block = blocks.get(i);
            if (block.start() <= searchAddress && searchAddress < block.start() + block.size()) {
                return i;
            }
            if (block.start() > searchAddress) {
                return i;
            }
        }
        return 0;
    }
}
