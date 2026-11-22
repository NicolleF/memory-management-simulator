package br.furb.memorymanagement.application;

import br.furb.core.factories.AllocationFactory;
import br.furb.core.factories.MemoryFactory;
import br.furb.core.model.CoalescingPolicy;
import br.furb.core.model.MemoryBlock;
import br.furb.core.model.Process;
import br.furb.core.model.Simulation;
import br.furb.core.model.PartitioningType;
import br.furb.core.repository.SimulationRepository;
import br.furb.core.strategies.AllocationStrategy;
import br.furb.core.strategies.AllocationType;
import br.furb.memorymanagement.application.exception.InsufficientMemoryException;
import br.furb.memorymanagement.application.exception.ProcessNotFoundException;
import br.furb.memorymanagement.application.exception.SimulationNotFoundException;
import br.furb.memorymanagement.api.dto.*;
import java.util.UUID;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class SimulationService {
    private final SimulationRepository repository;

    public SimulationService(SimulationRepository repository) { this.repository = repository; }

    public SimulationResponse create(CreateSimulationRequest request) {
        AllocationStrategy strategy = AllocationFactory.create(request.estrategia());
        List<Integer> partitions = request.tamanhosParticoes() == null ? List.of() : request.tamanhosParticoes();
        if (request.tipoParticionamento() == PartitioningType.FIXED && partitions.isEmpty()) {
            throw new IllegalArgumentException("Informe os tamanhos das partições fixas.");
        }
        if (request.tipoParticionamento() == PartitioningType.RELOCATABLE && !partitions.isEmpty()) {
            throw new IllegalArgumentException("Tamanhos de partição só podem ser informados no modo fixo.");
        }
        CoalescingPolicy coalescing = request.coalescencia() == null
                ? CoalescingPolicy.MERGE_ADJACENT : request.coalescencia();
        Simulation simulation = new Simulation(UUID.randomUUID(),
                MemoryFactory.create(request.tamanhoMemoria(), request.tipoParticionamento(), coalescing, partitions),
                request.estrategia(), strategy);
        repository.save(simulation);
        return response(simulation);
    }

    public SimulationResponse get(UUID id) { return response(find(id)); }

    public SimulationResponse allocate(UUID id, String name, int size) {
        Simulation simulation = find(id);
        Process process = new Process(UUID.randomUUID().toString(), name, size);
        if (!simulation.allocate(process)) throw new InsufficientMemoryException();
        return response(simulation);
    }

    public SimulationResponse release(UUID id, UUID processId) {
        Simulation simulation = find(id);
        if (!simulation.release(processId.toString())) throw new ProcessNotFoundException();
        return response(simulation);
    }

    public SimulationResponse reset(UUID id) {
        Simulation simulation = find(id);
        simulation.reset();
        return response(simulation);
    }

    public SimulationResponse compact(UUID id) {
        Simulation simulation = find(id);
        if (simulation.memory().getPartitioningType() != PartitioningType.RELOCATABLE) {
            throw new IllegalArgumentException("A compactação está disponível apenas para partições relocáveis.");
        }
        simulation.compactar();
        return response(simulation);
    }

    private Simulation find(UUID id) {
        return repository.findById(id).orElseThrow(SimulationNotFoundException::new);
    }

    private SimulationResponse response(Simulation simulation) {
        int occupied = 0;
        var blocks = simulation.memory().getBlocks();
        var blockResponses = new java.util.ArrayList<MemoryBlockResponse>();
        var processes = new java.util.ArrayList<ProcessResponse>();
        for (MemoryBlock block : blocks) {
            ProcessResponse processResponse = null;
            if (!block.isFree()) {
                Process process = block.process();
                occupied += block.size();
                processResponse = new ProcessResponse(UUID.fromString(process.id()), process.name(), process.size());
                processes.add(processResponse);
            }
            blockResponses.add(new MemoryBlockResponse(block.start(), block.size(), processResponse));
        }
        int total = simulation.memory().getTotalSize();
        return new SimulationResponse(simulation.id(), total, simulation.allocationType(),
                simulation.memory().getPartitioningType(), simulation.memory().getCoalescingPolicy(), occupied,
                total - occupied, blockResponses, processes);
    }
}
