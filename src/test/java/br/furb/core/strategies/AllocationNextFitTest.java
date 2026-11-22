package br.furb.core.strategies;

import br.furb.core.model.Memory;
import br.furb.core.model.MemoryBlock;
import br.furb.core.model.Process;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AllocationNextFitTest {
    private final AllocationNextFit strategy = new AllocationNextFit();

    @Test
    void resumesSearchFromThePreviousAllocationPosition() {
        Memory memory = memoryWithFreeBlocks();
        Process requested = new Process("requested", 15);

        assertTrue(memory.alocar(requested, strategy));
        assertEquals(new MemoryBlock(60, 15, requested), memory.getBlocks().get(3));
        assertEquals(new MemoryBlock(75, 25, null), memory.getBlocks().get(4));
        assertEquals(new MemoryBlock(10, 20, null), memory.getBlocks().get(1));
    }

    @Test
    void wrapsToTheBeginningAfterReachingTheEndOfMemory() {
        Memory memory = memoryWithFreeBlocks();
        Process processAtLastHole = new Process("last-hole", 30);
        Process processAfterWrap = new Process("after-wrap", 15);

        assertTrue(memory.alocar(processAtLastHole, strategy));
        assertTrue(memory.alocar(processAfterWrap, strategy));
        assertEquals(new MemoryBlock(10, 15, processAfterWrap), memory.getBlocks().get(1));
        assertEquals(new MemoryBlock(25, 5, null), memory.getBlocks().get(2));
    }

    @Test
    void leavesSearchPositionUnchangedWhenAllocationFails() {
        Memory memory = memoryWithFreeBlocks();

        assertFalse(memory.alocar(new Process("too-large", 41), strategy));
        assertTrue(memory.alocar(new Process("requested", 15), strategy));
        assertEquals(60, memory.getBlocks().get(3).start());
    }

    @Test
    void allocatesExactFitWithoutCreatingRemainder() {
        Memory memory = new Memory(40);
        Process requested = new Process("requested", 40);

        assertTrue(memory.alocar(requested, strategy));
        assertEquals(1, memory.getBlocks().size());
        assertEquals(new MemoryBlock(0, 40, requested), memory.getBlocks().get(0));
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
