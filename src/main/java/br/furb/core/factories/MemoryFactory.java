package br.furb.core.factories;

import br.furb.core.model.CoalescingPolicy;
import br.furb.core.model.Memory;
import br.furb.core.model.PartitioningType;
import java.util.List;

public final class MemoryFactory {
    private MemoryFactory() {
    }

    public static Memory create(int totalSize, PartitioningType partitioningType,
                                CoalescingPolicy coalescingPolicy, List<Integer> fixedPartitionSizes) {
        return new Memory(totalSize, partitioningType, coalescingPolicy, fixedPartitionSizes);
    }
}
