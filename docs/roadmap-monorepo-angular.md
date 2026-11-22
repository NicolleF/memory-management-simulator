# Estado do MVP e próximos passos

Este documento registra o que está implementado no simulador e o que ainda vale completar para a V1.

## Implementado

### Núcleo e backend

- Representação de memória, blocos, processos e simulações.
- Estratégias First Fit, Best Fit, Worst Fit e Next Fit selecionadas pela `AllocationFactory`.
- Partições fixas configuráveis e partições variáveis relocáveis.
- Política de coalescência configurável no modo relocável e compactação explícita da memória.
- Serviço e repositório em memória para criar, consultar, alocar, liberar e reiniciar simulações.
- API REST em `/api/simulacoes`, com validação, respostas de erro e CORS para o frontend local.
- O backend gera os identificadores dos processos. Os nomes enviados pela interface seguem a sequência P1, P2, P3…

### Frontend

- Aplicação Angular em `frontend/` conectada à API.
- Comparação das quatro estratégias: cada operação é enviada às simulações correspondentes.
- Mapas de memória, resumo de ocupação, lista de processos, alocação, liberação, reinício e compactação.
- Início com memória vazia ou cenário fragmentado para testar diferenças entre estratégias.
- Tema claro/escuro, paletas persistidas no navegador, layout responsivo e dicas visuais nos blocos.

## Pendências recomendadas

1. Adicionar testes automatizados para partições fixas, coalescência habilitada/desabilitada, compactação e validação da configuração.
2. Adicionar testes do serviço e dos endpoints para criação, alocação, liberação, reinício, compactação, validação e formatos de erro.
3. Validar manualmente no navegador cenários com alocação parcial e diferenças entre partições fixas e relocáveis.
4. Se o projeto for executado fora do ambiente local, tornar o endereço do backend configurável por ambiente.

O teste `MemoryManagementSimulatorApplicationTests` ainda não valida regras de negócio. Os testes unitários das quatro estratégias cobrem escolha de bloco, alocação exata, sobra, falha e busca circular do Next Fit; os novos modos de particionamento e as operações de memória, serviço e API precisam de cobertura própria.

## Limites atuais

- As simulações ficam em memória no backend e são removidas quando o processo é reiniciado.
- A interface guarda tema e paleta, mas não restaura uma comparação ativa após recarregar a página.
- O endereço HTTP do backend está definido para execução local em `http://localhost:8080`.

O armazenamento em banco de dados e a gestão de usuários não fazem parte do fluxo local atual do MVP.
