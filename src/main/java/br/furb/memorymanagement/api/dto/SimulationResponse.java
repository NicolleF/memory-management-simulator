package br.furb.memorymanagement.api.dto;

import br.furb.core.strategies.AllocationType;
import br.furb.core.model.CoalescingPolicy;
import br.furb.core.model.PartitioningType;
import java.util.List;
import java.util.UUID;

public record SimulationResponse(
        UUID id,
        int tamanhoTotal,
        AllocationType estrategia,
        PartitioningType tipoParticionamento,
        CoalescingPolicy coalescencia,
        int memoriaOcupada,
        int memoriaLivre,
        List<MemoryBlockResponse> blocos,
        List<ProcessResponse> processos) {
    public SimulationResponse {
        blocos = List.copyOf(blocos);
        processos = List.copyOf(processos);
    }
}
