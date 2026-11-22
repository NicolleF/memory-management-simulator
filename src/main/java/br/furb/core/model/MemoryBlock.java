package br.furb.core.model;

public record MemoryBlock(int start, int size, Process process) {
    public MemoryBlock {
        if (start < 0 || size <= 0) {
            throw new IllegalArgumentException("O início deve ser não negativo e o tamanho positivo.");
        }
    }

    public boolean isFree() {
        return process == null;
    }
}
