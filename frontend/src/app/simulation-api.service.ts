import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type AllocationType = 'BEST_FIT' | 'WORST_FIT' | 'FIRST_FIT' | 'NEXT_FIT';
export type PartitioningType = 'FIXED' | 'RELOCATABLE';
export type CoalescingPolicy = 'MERGE_ADJACENT' | 'KEEP_SEPARATE';

export interface CreateSimulationRequest {
  tamanhoMemoria: number;
  estrategia: AllocationType;
  tipoParticionamento: PartitioningType;
  coalescencia: CoalescingPolicy;
  tamanhosParticoes: number[];
}

export interface AllocateProcessRequest {
  nome: string;
  tamanho: number;
}

export interface ProcessResponse {
  id: string;
  nome: string;
  tamanho: number;
}

export interface MemoryBlockResponse {
  enderecoInicial: number;
  tamanho: number;
  processo: ProcessResponse | null;
}

export interface SimulationResponse {
  id: string;
  tamanhoTotal: number;
  estrategia: AllocationType;
  tipoParticionamento: PartitioningType;
  coalescencia: CoalescingPolicy;
  memoriaOcupada: number;
  memoriaLivre: number;
  blocos: MemoryBlockResponse[];
  processos: ProcessResponse[];
}

interface ApiErrorResponse {
  mensagem?: string;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class SimulationApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/simulacoes';

  create(request: CreateSimulationRequest): Observable<SimulationResponse> {
    return this.http.post<SimulationResponse>(this.baseUrl, request);
  }

  get(simulationId: string): Observable<SimulationResponse> {
    return this.http.get<SimulationResponse>(`${this.baseUrl}/${simulationId}`);
  }

  allocate(simulationId: string, request: AllocateProcessRequest): Observable<SimulationResponse> {
    return this.http.post<SimulationResponse>(`${this.baseUrl}/${simulationId}/processos`, request);
  }

  release(simulationId: string, processId: string): Observable<SimulationResponse> {
    return this.http.delete<SimulationResponse>(`${this.baseUrl}/${simulationId}/processos/${processId}`);
  }

  reset(simulationId: string): Observable<SimulationResponse> {
    return this.http.post<SimulationResponse>(`${this.baseUrl}/${simulationId}/reiniciar`, {});
  }

  compact(simulationId: string): Observable<SimulationResponse> {
    return this.http.post<SimulationResponse>(`${this.baseUrl}/${simulationId}/compactar`, {});
  }

  errorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const body = (error as { error?: ApiErrorResponse }).error;
      if (body?.mensagem) {
        return body.mensagem;
      }
      if (body?.message) {
        return body.message;
      }
    }

    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 0) {
      return 'Não foi possível conectar ao backend. Confira se ele está rodando em http://localhost:8080.';
    }

    return 'Não foi possível concluir a operação. Tente novamente.';
  }
}
