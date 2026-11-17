# Frontend

Aplicação Angular do simulador de alocação de memória. O frontend consome a API Spring Boot para criar simulações Best Fit, Worst Fit, First Fit e Next Fit, alocar e liberar processos, consultar o mapa e reiniciar a memória. Uma comparação pode começar com memórias vazias ou com um cenário inicial fragmentado para facilitar os testes dos algoritmos.

## Requisitos

- Node.js 20.19+ ou 22.12+.
- npm 10+.
- Backend Spring Boot disponível em `http://localhost:8080`.

## Executar

Em um terminal, inicie o backend na raiz do repositório:

```bash
mvn spring-boot:run
```

Em outro terminal, inicie o frontend:

```bash
cd frontend
npm install
npm start
```

Abra `http://localhost:4200`. As simulações ficam em memória no backend; reiniciá-lo remove as simulações existentes. A interface oferece tema claro/escuro e as paletas Lavanda, Oceano e Terminal.
