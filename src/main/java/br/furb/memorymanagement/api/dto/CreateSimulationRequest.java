package br.furb.memorymanagement.api.dto;

import br.furb.core.strategies.AllocationType;
import br.furb.core.model.CoalescingPolicy;
import br.furb.core.model.PartitioningType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;

public record CreateSimulationRequest(
        @Positive(message = "deve ser maior que zero") int tamanhoMemoria,
        @NotNull(message = "é obrigatória") AllocationType estrategia,
        @NotNull(message = "é obrigatória") PartitioningType tipoParticionamento,
        @NotNull(message = "é obrigatória") CoalescingPolicy coalescencia,
        List<@Positive(message = "deve ser positivo") Integer> tamanhosParticoes) {
}
