# Memory Management Simulator

Simulador de alocação de memória desenvolvido para a disciplina de Sistemas Operacionais da FURB, 2026/2.

## V1

A V1 permite criar e reiniciar simulações, alocar e liberar processos e comparar quatro estratégias: First Fit, Best Fit, Worst Fit e Next Fit. Na inicialização, escolha partições fixas com tamanhos definidos ou partições relocáveis com alocação dinâmica. No modo relocável, também é possível escolher se espaços livres adjacentes são unidos ao liberar processos e compactar a memória movendo os processos ocupados. O frontend Angular envia as mesmas operações para as quatro simulações e apresenta os mapas de memória lado a lado.

As simulações são mantidas em memória pelo backend e são perdidas quando ele é reiniciado. A interface oferece início vazio ou um cenário de teste fragmentado, tema claro/escuro e três paletas.

## Tecnologias

- Java 21, Spring Boot e Maven.
- Angular 21, Node.js e npm.

## Estrutura

- `src/`: backend Spring Boot e núcleo do simulador.
- `frontend/`: aplicação Angular.
- `docs/`: contrato REST, especificações dos algoritmos e estado de desenvolvimento.

## Executar

Na raiz do repositório, inicie o backend:

```bash
mvn spring-boot:run
```

Em outro terminal, inicie o frontend:

```bash
cd frontend
npm install
npm start
```

Abra `http://localhost:4200`. O frontend espera o backend em `http://localhost:8080`.

## Verificações

Execute os testes do backend:

```bash
mvn test
```

Compile o frontend:

```bash
cd frontend
npm run build
```

Consulte o [contrato da API](docs/api-rest.md), as [especificações dos algoritmos](docs/algoritmos-de-alocacao/) e o [estado do MVP](docs/roadmap-monorepo-angular.md).
