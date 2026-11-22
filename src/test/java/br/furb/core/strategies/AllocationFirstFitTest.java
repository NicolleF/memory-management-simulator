package br.furb.core.strategies;

import br.furb.core.model.Memory;
import br.furb.core.model.MemoryBlock;
import br.furb.core.model.Process;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AllocationFirstFitTest {
    private final AllocationFirstFit strategy = new AllocationFirstFit();

    @Test
    void allocatesInFirstSuitableFreeBlockAndPreservesRemainder() {
        Memory memory = memoryWithFreeBlocks();
        Process requested = new Process("requested", 15);

        assertTrue(memory.alocar(requested, strategy));
        assertEquals(new MemoryBlock(10, 15, requested), memory.getBlocks().get(1));
        assertEquals(new MemoryBlock(25, 5, null), memory.getBlocks().get(2));
        assertEquals(new MemoryBlock(60, 40, null), memory.getBlocks().get(4));
    }

    @Test
    void allocatesExactFitWithoutCreatingRemainder() {
        Memory memory = new Memory(40);
        Process requested = new Process("requested", 40);

        assertTrue(memory.alocar(requested, strategy));
        assertEquals(1, memory.getBlocks().size());
        assertEquals(new MemoryBlock(0, 40, requested), memory.getBlocks().get(0));
    }

    @Test
    void skipsOccupiedAndInsufficientBlocks() {
        Memory memory = new Memory(100);
        memory.alocar(new Process("p1", 20), strategy);
        memory.alocar(new Process("small-hole", 10), strategy);
        memory.alocar(new Process("p3", 20), strategy);
        memory.alocar(new Process("large-hole", 50), strategy);
        memory.liberar("small-hole");
        memory.liberar("large-hole");
        Process requested = new Process("requested", 15);

        assertTrue(memory.alocar(requested, strategy));
        assertEquals(new MemoryBlock(50, 15, requested), memory.getBlocks().get(3));
        assertEquals(new MemoryBlock(65, 35, null), memory.getBlocks().get(4));
    }

    @Test
    void returnsFalseWhenNoFreeBlockIsLargeEnough() {
        Memory memory = memoryWithFreeBlocks();
        var blocksBeforeAllocation = memory.getBlocks();

        assertFalse(memory.alocar(new Process("requested", 41), strategy));
        assertEquals(blocksBeforeAllocation, memory.getBlocks());
    }

    private Memory memoryWithFreeBlocks() {
        Memory memory = new Memory(100);
        memory.alocar(new Process("p1", 10), strategy);
        memory.alocar(new Process("p2", 20), strategy);
        memory.alocar(new Process("p3", 30), strategy);
        memory.alocar(new Process("p4", 40), strategy);
        memory.liberar("p2");
        memory.liberar("p4");
        return memory;
    }
}
