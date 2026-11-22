import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AllocationType, CoalescingPolicy, MemoryBlockResponse, PartitioningType, SimulationApiService, SimulationResponse } from './simulation-api.service';
import { UiSelectComponent, UiSelectOption } from './ui-select.component';

type Theme = 'light' | 'dark';
type Palette = 'lilas' | 'oceano' | 'terminal';
type Activity = { title: string; detail: string; time: string };
type SimulationState = Record<AllocationType, SimulationResponse | null>;
type StrategyErrors = Record<AllocationType, string | null>;
type LogicalProcess = {
  key: string;
  name: string;
  size: number;
  processIds: Partial<Record<AllocationType, string>>;
};
type StrategyResult = {
  strategy: AllocationType;
  simulation?: SimulationResponse;
  error?: string;
  activeProcessIds?: Record<string, string>;
};
type SeedProcess = { key: string; name: string; size: number; keep: boolean };

const allocationTypes: AllocationType[] = ['BEST_FIT', 'WORST_FIT', 'FIRST_FIT', 'NEXT_FIT'];

@Component({
  selector: 'app-root',
  imports: [FormsModule, DecimalPipe, UiSelectComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly api = inject(SimulationApiService);
  @ViewChild('processSizeInput') private processSizeInput?: ElementRef<HTMLInputElement>;
  readonly simulations = signal<SimulationState>(this.emptySimulations());
  readonly strategyErrors = signal<StrategyErrors>(this.emptyStrategyErrors());
  readonly processes = signal<LogicalProcess[]>([]);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly activity = signal<Activity[]>([]);
  readonly theme = signal<Theme>('light');
  readonly palette = signal<Palette>('lilas');
  readonly paletteOptions: { id: Palette; name: string; color: string }[] = [
    { id: 'lilas', name: 'Lavanda', color: '#8468c4' },
    { id: 'oceano', name: 'Oceano', color: '#4b95ab' },
    { id: 'terminal', name: 'Terminal', color: '#498e79' }
  ];
  readonly strategies: { id: AllocationType; name: string; description: string }[] = [
    { id: 'BEST_FIT', name: 'Best Fit', description: 'Escolhe o menor espaço livre que comporta o processo.' },
    { id: 'WORST_FIT', name: 'Worst Fit', description: 'Escolhe o maior espaço livre que comporta o processo.' },
    { id: 'FIRST_FIT', name: 'First Fit', description: 'Escolhe o primeiro espaço livre suficiente.' },
    { id: 'NEXT_FIT', name: 'Next Fit', description: 'Continua a busca de onde ocorreu a última alocação.' }
  ];
  memorySize = 1024;
  partitioningType: PartitioningType = 'RELOCATABLE';
  coalescingPolicy: CoalescingPolicy = 'MERGE_ADJACENT';
  fixedPartitionSizesText = '120, 200, 120, 300, 284';
  startMode: 'empty' | 'demo' = 'demo';
  readonly partitioningOptions: UiSelectOption[] = [
    { value: 'RELOCATABLE', label: 'Partições variáveis com realocação' },
    { value: 'FIXED', label: 'Partições fixas' }
  ];
  readonly coalescingOptions: UiSelectOption[] = [
    { value: 'MERGE_ADJACENT', label: 'Unir espaços livres adjacentes' },
    { value: 'KEEP_SEPARATE', label: 'Manter espaços livres separados' }
  ];
  processSize: number | null = null;
  private nextProcessNumber = 0;

  constructor() {
    const savedTheme = localStorage.getItem('memory-simulator-theme');
    const savedPalette = localStorage.getItem('memory-simulator-palette');
    this.setTheme(savedTheme === 'dark' ? 'dark' : 'light');
    this.setPalette(savedPalette === 'oceano' || savedPalette === 'terminal' ? savedPalette : 'lilas');
  }

  hasSimulations(): boolean {
    return allocationTypes.some(strategy => this.simulations()[strategy] !== null);
  }

  simulationCount(): number {
    return allocationTypes.filter(strategy => this.simulations()[strategy] !== null).length;
  }

  simulationFor(strategy: AllocationType): SimulationResponse | null {
    return this.simulations()[strategy];
  }

  nextProcessName(): string {
    return `P${this.nextProcessNumber + 1}`;
  }

  errorFor(strategy: AllocationType): string | null {
    return this.strategyErrors()[strategy];
  }

  canStartDemo(): boolean {
    if (this.partitioningType === 'RELOCATABLE') {
      return Number.isInteger(this.memorySize) && this.memorySize >= 128;
    }
    return this.canStartEmpty() && this.fixedPartitionSizes().length >= 3;
  }

  fixedPartitionSizes(): number[] {
    return this.fixedPartitionSizesText.split(',').map(value => Number(value.trim()));
  }

  canStartEmpty(): boolean {
    if (!Number.isInteger(this.memorySize) || this.memorySize < 1) return false;
    return this.partitioningType !== 'FIXED' ||
      (this.fixedPartitionSizes().length > 0 && this.fixedPartitionSizes().every(size => Number.isInteger(size) && size > 0)
        && this.fixedPartitionSizes().reduce((sum, size) => sum + size, 0) === this.memorySize);
  }

  canStart(): boolean {
    return this.canStartEmpty() && (this.startMode === 'empty' || this.canStartDemo());
  }

  get startModeOptions(): UiSelectOption[] {
    return [
      { value: 'empty', label: 'Memória vazia' },
      { value: 'demo', label: 'Cenário de teste', disabled: !this.canStartDemo() }
    ];
  }

  setPartitioningType(type: string): void {
    if (type !== 'FIXED' && type !== 'RELOCATABLE') return;
    this.partitioningType = type;
    if (!this.canStartDemo()) this.startMode = 'empty';
  }

  setCoalescingPolicy(policy: string): void {
    this.coalescingPolicy = policy === 'KEEP_SEPARATE' ? 'KEEP_SEPARATE' : 'MERGE_ADJACENT';
  }

  setStartMode(mode: string): void {
    this.startMode = mode === 'demo' && this.canStartDemo() ? 'demo' : 'empty';
  }

  setMemorySize(size: number): void {
    this.memorySize = size;
    if (!this.canStartDemo()) this.startMode = 'empty';
  }

  async createSimulation(mode: 'empty' | 'demo'): Promise<void> {
    await this.run(async () => {
      this.simulations.set(this.emptySimulations());
      this.strategyErrors.set(this.emptyStrategyErrors());
      this.processes.set([]);
      this.activity.set([]);
      this.nextProcessNumber = 0;

      const results = await Promise.all(this.strategies.map(async strategy => {
        try {
          const simulation = await firstValueFrom(this.api.create({
            tamanhoMemoria: this.memorySize,
            estrategia: strategy.id,
            tipoParticionamento: this.partitioningType,
            coalescencia: this.coalescingPolicy,
            tamanhosParticoes: this.partitioningType === 'FIXED' ? this.fixedPartitionSizes() : []
          }));
          return { strategy: strategy.id, simulation } satisfies StrategyResult;
        } catch (error) {
          return { strategy: strategy.id, error: this.api.errorMessage(error) } satisfies StrategyResult;
        }
      }));

      let completedResults: StrategyResult[] = results;
      if (mode === 'demo') {
        const seeds = this.demoSeedProcesses();
        completedResults = await Promise.all(results.map(async (result): Promise<StrategyResult> => {
          if (!result.simulation) return result;
          return this.seedDemo(result, seeds);
        }));
        this.setDemoProcesses(seeds, completedResults);
      }

      this.applyResults(completedResults);
      const created = completedResults.filter(result => result.simulation).length;
      if (created === 0) {
        this.error.set(completedResults[0]?.error ?? 'Não foi possível iniciar as simulações.');
        return;
      }
      if (mode === 'demo') this.nextProcessNumber = this.demoSeedProcesses().length;
      this.record(mode === 'demo' ? 'Cenário inicial preparado' : 'Comparação iniciada', `${created} de 4 estratégias · ${this.memorySize} KB`);
      if (completedResults.some(result => result.error)) this.error.set('Algumas estratégias não puderam ser preparadas completamente. Confira os avisos nos mapas.');
    });
  }

  async allocate(): Promise<void> {
    if (!this.hasSimulations() || !this.processSize || this.processSize < 1) return;
    const name = `P${this.nextProcessNumber + 1}`;
    const size = this.processSize;
    let allocationSucceeded = false;

    const succeeded = await this.run(async () => {
      const current = this.simulations();
      const results = await Promise.all(this.strategies.map(async strategy => {
        const simulation = current[strategy.id];
        if (!simulation) return { strategy: strategy.id, error: 'Esta simulação não está disponível.' } satisfies StrategyResult;
        try {
          const updated = await firstValueFrom(this.api.allocate(simulation.id, { nome: name, tamanho: size }));
          return { strategy: strategy.id, simulation: updated } satisfies StrategyResult;
        } catch (error) {
          return { strategy: strategy.id, error: this.api.errorMessage(error) } satisfies StrategyResult;
        }
      }));

      this.applyResults(results);
      const processIds: Partial<Record<AllocationType, string>> = {};
      for (const result of results) {
        if (!result.simulation) continue;
        const previousIds = new Set(current[result.strategy]?.processos.map(process => process.id) ?? []);
        const allocated = result.simulation.processos.find(process => !previousIds.has(process.id));
        if (allocated) processIds[result.strategy] = allocated.id;
      }

      const successfulCount = Object.keys(processIds).length;
      if (successfulCount === 0) {
        this.error.set(results.find(result => result.error)?.error ?? 'O processo não pôde ser alocado.');
        return;
      }

      this.processes.update(items => [...items, {
        key: crypto.randomUUID(),
        name,
        size,
        processIds
      }]);
      allocationSucceeded = true;
      this.nextProcessNumber++;
      this.record('Processo enviado às estratégias', `${name} · ${size} KB · alocado em ${successfulCount} de 4`);
      this.processSize = null;
      if (successfulCount < 4) this.error.set(`O processo foi alocado em ${successfulCount} de 4 estratégias. Veja os avisos nos mapas.`);
    });

    if (succeeded && allocationSucceeded) this.processSizeInput?.nativeElement.focus();
  }

  async release(logicalProcess: LogicalProcess): Promise<void> {
    await this.run(async () => {
      const current = this.simulations();
      const results: (StrategyResult | null)[] = await Promise.all(this.strategies.map(async (strategy): Promise<StrategyResult | null> => {
        const simulation = current[strategy.id];
        const processId = logicalProcess.processIds[strategy.id];
        if (!simulation || !processId) return null;
        try {
          return { strategy: strategy.id, simulation: await firstValueFrom(this.api.release(simulation.id, processId)) } satisfies StrategyResult;
        } catch (error) {
          return { strategy: strategy.id, error: this.api.errorMessage(error) } satisfies StrategyResult;
        }
      }));
      const completed = results.filter((result): result is StrategyResult => result !== null);
      this.applyResults(completed);

      const succeeded = new Set(completed.filter(result => result.simulation).map(result => result.strategy));
      this.processes.update(items => items
        .map(process => {
          if (process.key !== logicalProcess.key) return process;
          const processIds = { ...process.processIds };
          for (const strategy of succeeded) delete processIds[strategy];
          return { ...process, processIds };
        })
        .filter(process => Object.keys(process.processIds).length > 0));

      if (succeeded.size > 0) this.record('Processo liberado', `${logicalProcess.name} · liberado em ${succeeded.size} estratégia(s)`);
      if (succeeded.size === 0 && completed.length > 0) this.error.set(completed.find(result => result.error)?.error ?? 'Não foi possível liberar o processo.');
      else if (succeeded.size < completed.length) this.error.set('A liberação foi parcial. Confira os avisos nos mapas.');
    });
  }

  async reset(): Promise<void> {
    await this.run(async () => {
      const current = this.simulations();
      const results = await Promise.all(this.strategies.map(async strategy => {
        const simulation = current[strategy.id];
        if (!simulation) return { strategy: strategy.id, error: 'Esta simulação não está disponível.' } satisfies StrategyResult;
        try {
          return { strategy: strategy.id, simulation: await firstValueFrom(this.api.reset(simulation.id)) } satisfies StrategyResult;
        } catch (error) {
          return { strategy: strategy.id, error: this.api.errorMessage(error) } satisfies StrategyResult;
        }
      }));
      this.applyResults(results);
      const resetStrategies = new Set(results.filter(result => result.simulation).map(result => result.strategy));
      this.processes.update(items => items
        .map(process => {
          const processIds = { ...process.processIds };
          for (const strategy of resetStrategies) delete processIds[strategy];
          return { ...process, processIds };
        })
        .filter(process => Object.keys(process.processIds).length > 0));
      if (resetStrategies.size === 4) this.nextProcessNumber = 0;
      this.record('Memórias reiniciadas', `${resetStrategies.size} de 4 estratégias`);
    });
  }

  async compact(): Promise<void> {
    if (this.partitioningType !== 'RELOCATABLE') return;
    await this.run(async () => {
      const current = this.simulations();
      const results = await Promise.all(this.strategies.map(async strategy => {
        const simulation = current[strategy.id];
        if (!simulation) return { strategy: strategy.id, error: 'Esta simulação não está disponível.' } satisfies StrategyResult;
        try {
          return { strategy: strategy.id, simulation: await firstValueFrom(this.api.compact(simulation.id)) } satisfies StrategyResult;
        } catch (error) {
          return { strategy: strategy.id, error: this.api.errorMessage(error) } satisfies StrategyResult;
        }
      }));
      this.applyResults(results);
      this.record('Memórias compactadas', `${results.filter(result => result.simulation).length} de 4 estratégias`);
    });
  }

  newSimulation(): void {
    this.simulations.set(this.emptySimulations());
    this.strategyErrors.set(this.emptyStrategyErrors());
    this.processes.set([]);
    this.activity.set([]);
    this.nextProcessNumber = 0;
    this.error.set('');
  }

  async run(operation: () => Promise<void>): Promise<boolean> {
    this.busy.set(true);
    this.error.set('');
    try {
      await operation();
      return true;
    } catch (error) {
      this.error.set(this.api.errorMessage(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  setTheme(theme: Theme): void {
    this.theme.set(theme);
    document.documentElement.dataset['theme'] = theme;
    localStorage.setItem('memory-simulator-theme', theme);
  }

  setPalette(palette: Palette): void {
    this.palette.set(palette);
    document.documentElement.dataset['palette'] = palette;
    localStorage.setItem('memory-simulator-palette', palette);
  }

  occupied(block: MemoryBlockResponse): boolean {
    return block.processo !== null;
  }

  blockLabel(block: MemoryBlockResponse): string {
    return `${block.processo?.nome ?? 'Livre'}: ${block.tamanho} KB a partir de ${block.enderecoInicial} KB`;
  }

  processStatus(process: LogicalProcess): string {
    const active = this.strategies
      .filter(strategy => process.processIds[strategy.id])
      .map(strategy => strategy.name);
    return active.length > 0 ? active.join(', ') : 'Nenhuma estratégia';
  }

  private applyResults(results: StrategyResult[]): void {
    const simulations = { ...this.simulations() };
    const errors = { ...this.strategyErrors() };
    for (const result of results) {
      if (result.simulation) simulations[result.strategy] = result.simulation;
      errors[result.strategy] = result.error ?? null;
    }
    this.simulations.set(simulations);
    this.strategyErrors.set(errors);
  }

  private demoSeedProcesses(): SeedProcess[] {
    if (this.partitioningType === 'FIXED') {
      return [...this.fixedPartitionSizes()]
        .sort((first, second) => second - first)
        .map((size, index) => ({
          key: String(index + 1),
          name: `P${index + 1}`,
          size,
          keep: index % 2 === 0
        }));
    }
    const scaledSize = (size: number) => Math.floor(size * this.memorySize / 1024);
    return [
      { key: '1', name: 'P1', size: scaledSize(120), keep: true },
      { key: '2', name: 'P2', size: scaledSize(200), keep: false },
      { key: '3', name: 'P3', size: scaledSize(120), keep: true },
      { key: '4', name: 'P4', size: scaledSize(300), keep: false },
      { key: '5', name: 'P5', size: scaledSize(120), keep: true }
    ];
  }

  private async seedDemo(result: StrategyResult, seeds: SeedProcess[]): Promise<StrategyResult> {
    let simulation = result.simulation!;
    const seedIds: Record<string, string> = {};
    const activeProcessIds: Record<string, string> = {};
    try {
      for (const seed of seeds) {
        const previousIds = new Set(simulation.processos.map(process => process.id));
        simulation = await firstValueFrom(this.api.allocate(simulation.id, { nome: seed.name, tamanho: seed.size }));
        const createdProcess = simulation.processos.find(process => !previousIds.has(process.id));
        if (!createdProcess) throw new Error('O backend não retornou o processo do cenário.');
        seedIds[seed.key] = createdProcess.id;
        if (seed.keep) activeProcessIds[seed.key] = createdProcess.id;
      }

      for (const seed of seeds.filter(item => !item.keep)) {
        simulation = await firstValueFrom(this.api.release(simulation.id, seedIds[seed.key]));
      }

      return { strategy: result.strategy, simulation, activeProcessIds };
    } catch (error) {
      return { strategy: result.strategy, simulation, error: this.api.errorMessage(error), activeProcessIds };
    }
  }

  private setDemoProcesses(seeds: SeedProcess[], results: StrategyResult[]): void {
    this.processes.set(seeds.filter(seed => seed.keep).map(seed => {
      const processIds: Partial<Record<AllocationType, string>> = {};
      for (const result of results) {
        const processId = result.activeProcessIds?.[seed.key];
        if (processId) processIds[result.strategy] = processId;
      }
      return { key: seed.key, name: seed.name, size: seed.size, processIds };
    }).filter(process => Object.keys(process.processIds).length > 0));
  }

  private emptySimulations(): SimulationState {
    return { BEST_FIT: null, WORST_FIT: null, FIRST_FIT: null, NEXT_FIT: null };
  }

  private emptyStrategyErrors(): StrategyErrors {
    return { BEST_FIT: null, WORST_FIT: null, FIRST_FIT: null, NEXT_FIT: null };
  }

  private record(title: string, detail: string): void {
    const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
    this.activity.update(items => [{ title, detail, time }, ...items].slice(0, 12));
  }
}
