# EDUVOTAÇÃO — Documentação Técnica e Jurídica para Registro e Patenteabilidade no INPI

> **Titular Requerente:** ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA  
> **Autores / Criadores:** ALUNOS EPT DO 3º ANO (Educação Profissional e Tecnológica)  
> **Supervisão Técnica e Orientação:** Instrutor DOUGLAS DE LEON SILVEIRA DA CRUZ  
> **Coordenação Geral e Direção Escolar:** Sr. Diretor ROSIVALDO LIMA  
> **Versão do Dossiê:** 1.0 • **Data de Emissão:** 11 de dezembro de 2026  
> **Documento em PDF:** [`DOCUMENTACAO_PATENTE_EDUVOTACAO.pdf`](./DOCUMENTACAO_PATENTE_EDUVOTACAO.pdf)

---

## 1. Ficha Técnica e Identificação Institucional

| Campo | Especificação Oficial |
| :--- | :--- |
| **Título do Programa / Sistema** | **EDUVOTAÇÃO** — Sistema Integrado de Votação Eletrônica Escolar, Controle de Frequência e Apuração Analítica em Tempo Real |
| **Instituição Titular (Requerente)** | **ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA** |
| **Equipe Autora (Desenvolvedores)** | **ALUNOS EPT DO 3º ANO** (Turma de Educação Profissional e Tecnológica) |
| **Supervisão Técnica / Orientador** | **DOUGLAS DE LEON SILVEIRA DA CRUZ** (Instrutor EPT) |
| **Coordenação Institucional** | **ROSIVALDO LIMA** (Sr. Diretor Escolar) |
| **Natureza da Proteção Pretendida** | Registro de Programa de Computador (RPC — Lei nº 9.609/1998), Análise de Patenteabilidade de Método Técnico (LPI — Lei nº 9.279/1996) e Registro de Marca |
| **Linguagens e Tecnologias Core** | TypeScript, React 19, Vite 6, Tailwind CSS, Recharts, Firebase Cloud Firestore & Firebase Authentication |
| **Plataforma de Execução** | Aplicação Web Progressiva Multiplataforma (Desktop, Tablet e Smartphone via navegador) |
| **Campo de Aplicação** | Gestão Educacional, Democracia Participativa Escolar, Planejamento de Alimentação Escolar e Auditoria Discente |

---

## 2. Sumário Executivo e Visão de Gerência de Projetos

### 2.1 Contextualização e Justificativa do Projeto
No cotidiano das instituições públicas e privadas de ensino, processos decisórios democráticos — tais como eleições de Grêmio Estudantil, escolha de Representantes de Turma, consultas sobre Cardápio da Merenda Escolar (Alimentação) e deliberações sobre projetos e festivais — historicamente enfrentam gargalos operacionais severos:
1. **Morosidade e custo material** com impressão de cédulas físicas e apuração manual sujeita a falhas humanas.
2. **Vulnerabilidade a fraudes ou votos duplicados** pela ausência de autenticação vinculada ao registro oficial de matrícula.
3. **Desconexão com a frequência diária**: em sistemas convencionais ou formulários genéricos online, estudantes ausentes da escola podem votar remotamente ou influenciar decisões presenciais (como a estimativa diária de merenda escolar).
4. **Dificuldade de consolidação analítica**: gestores não dispõem de indicadores em tempo real por turno, série e turma, nem de cálculo percentual rigoroso sobre o total de alunos matriculados.

O sistema **EDUVOTAÇÃO**, concebido e desenvolvido pelos **ALUNOS EPT DO 3º ANO** sob supervisão técnica do Instrutor **DOUGLAS DE LEON SILVEIRA DA CRUZ** e coordenação do Sr. Diretor **ROSIVALDO LIMA**, na **ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA**, resolve integralmente esses gargalos por meio de uma arquitetura web unificada, auditável, responsiva e de baixo consumo de recursos de rede.

### 2.2 Estrutura Analítica do Projeto (EAP / WBS) e Governança
Sob a ótica de Gerenciamento de Projetos (alinhado às práticas do PMBOK / ISO 21500), o projeto foi organizado nos seguintes pacotes de trabalho:

1. **1.0 Iniciação e Governança Escolar**
   - 1.1 Levantamento de requisitos pedagógicos e administrativos junto à Direção Escolar (**Sr. Diretor ROSIVALDO LIMA**).
   - 1.2 Definição do escopo multi-institucional e política de proteção de dados discentes (conformidade com princípios da LGPD).
2. **2.0 Engenharia de Software e Arquitetura em Nuvem**
   - 2.1 Modelagem de entidades relacionais/documentais (`School`, `AdminUser`, `Student`, `MealOption`, `VotingSession`, `Selection`, `AttendanceRecord`).
   - 2.2 Implementação da camada de persistência sanitizada e listeners em tempo real (`Firebase Firestore` + `Cache TTL`).
   - 2.3 Regras declarativas de validação e controle de integridade (`firestore.rules`).
3. **3.0 Módulos Funcionais e Interface Sob medida**
   - 3.1 Portal Institucional de Divulgação (`LandingPage`) com simulador de impacto e demonstrações.
   - 3.2 Urna Eletrônica Discente (`StudentVotingDashboard`) com trava de presença e agendamento por horário.
   - 3.3 Painel de Gestão Administrativa (`AdminDashboard`, `VotingManagement`, `UserManagementDashboard`).
   - 3.4 Módulo de Chamada Inteligente (`IntelligentAttendanceDashboard`) integrado à urna.
   - 3.5 Inteligência Analítica e Exportação Auditável (`IntelligentVotingDashboard`).
   - 3.6 Consolidação Multi-Escolas (`MasterDashboard`).
4. **4.0 Qualidade, Testes e Propriedade Intelectual**
   - 4.1 Validação de compilação estática, testes de fluxo de votação e auditoria de persistência.
   - 4.2 Elaboração do Dossiê Técnico-Jurídico para protocolo no **INPI** em nome da **ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA**.

---

## 3. Enquadramento Jurídico para Registro e Patenteamento (INPI — Brasil)

De acordo com a legislação brasileira de Propriedade Intelectual, um aplicativo de software possui mecanismos específicos e complementares de proteção jurídica junto ao **Instituto Nacional da Propriedade Industrial (INPI)**:

### 3.1 Modalidade Principal: Registro de Programa de Computador (RPC)
- **Base Legal:** Lei nº 9.609/1998 (Lei de Software), Lei nº 9.610/1998 (Direitos Autorais) e Decreto nº 2.556/1998.
- **Objeto Protegido:** O código-fonte completo em TypeScript/React, arquitetura lógica, módulos de controle, regras de validação e interface do sistema **EDUVOTAÇÃO**.
- **Vigência e Abrangência:** Proteção válida por **50 anos** (a partir de 1º de janeiro do ano subsequente à publicação/criação) com reconhecimento internacional nos países signatários da Convenção de Berna e do Acordo TRIPS (OMC).
- **Sigilo do Código-Fonte:** O depósito no sistema **e-Software** do INPI exige apenas o **Resumo Digital Hash (algoritmo SHA-512)** gerado sobre o pacote do código-fonte e a documentação comprobatória, preservando o sigilo estratégico do código da escola.

### 3.2 Modalidade Complementar: Patente de Processo Técnico / Invenção Implementada por Computador (IIC)
- **Base Legal:** Lei nº 9.279/1996 (Lei da Propriedade Industrial — LPI, Art. 8º e Art. 10, V) e Diretrizes de Exame do INPI para Invenções Implementadas em Computador.
- **Nota de Gerência de Projetos:** Conforme o Art. 10, inciso V da LPI, programas de computador *em si* não são considerados invenções patenteáveis pelo rito tradicional de patente de invenção, sendo protegidos via **Registro de Programa de Computador (item 3.1)**. Contudo, processos e métodos técnicos que produzam **efeito técnico novo, atividade inventiva e aplicação industrial/institucional** (como o protocolo de travamento de urna eletrônica em tempo real condicionado à matriz de frequência escolar com cache híbrido de baixa largura de banda) podem ser pleiteados por meio de **Relatório Descritivo e Quadro Reivindicatório** (Seção 5 deste documento).

### 3.3 Modalidade Complementar: Registro de Marca ("EDUVOTAÇÃO")
- **Base Legal:** Lei nº 9.279/1996 (Art. 122 e seguintes).
- **Classes Recomendadas (Classificação de Nice — NCL):**
  - **Classe 41:** Educação, ensino, atividades escolares e organização de processos educativos.
  - **Classe 42:** Software como Serviço (SaaS), concepção e desenvolvimento de sistemas computacionais.

### 3.4 Titularidade Patrimonial e Direitos Morais de Autoria
Nos termos do Art. 4º da Lei nº 9.609/1998 e das normas de projetos educacionais de Pesquisa, Inovação e EPT:
- **Titular dos Direitos Patrimoniais:** **ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA**, representada pelo **Sr. Diretor ROSIVALDO LIMA**, detentora exclusiva dos direitos de uso, licenciamento, cessão institucional e exploração não onerosa ou institucional da plataforma.
- **Autores / Inventores (Direitos Morais Inalienáveis):** **ALUNOS EPT DO 3º ANO** (conforme listagem nominal anexa no Termo de Autoria da turma) e **Instrutor DOUGLAS DE LEON SILVEIRA DA CRUZ** (Supervisor Técnico e Orientador de Desenvolvimento).

---

## 4. Memorial Descritivo Técnico do Software (Arquitetura e Engenharia)

### 4.1 Stack Tecnológica e Dependências Core
- **Interface & Motor de Renderização:** React `19.2.4` com tipagem estrita em TypeScript `5.8.2`.
- **Empacotador (Build Tool):** Vite `6.2.0` gerando artefatos SPA otimizados para dispositivos móveis, tablets (totens de votação) e computadores de secretaria.
- **Estilização e Design System:** Tailwind CSS com paleta institucional sóbria de alto contraste (grafite `slate-900`, branco e escalas neutras) voltada à legibilidade e acessibilidade em ambientes escolares.
- **Visualização de Dados e Gráficos Analíticos:** Recharts `3.7.0` (gráficos de barras horizontais proporcionais, distribuição por séries/turnos e evolução temporal).
- **Banco de Dados e Sincronização:** Firebase SDK `12.11.0` (Cloud Firestore em tempo real via `onSnapshot` + consultas otimizadas).

### 4.2 Arquitetura Lógica do Sistema

```text
+-----------------------------------------------------------------------------+
|                    CAMADA DE APRESENTACAO (SPA / React 19)                  |
|  +-----------------+  +--------------------+  +--------------------------+  |
|  |  LandingPage    |  | Portal do Aluno    |  | Painel Gestor & Master   |  |
|  |  (Divulgacao)   |  | (Urna Eletronica)  |  | (Gestao, Chamada, BI)    |  |
|  +--------+--------+  +---------+----------+  +------------+-------------+  |
+-----------|---------------------|--------------------------|----------------+
            |                     |                          |
            v                     v                          v
+-----------------------------------------------------------------------------+
|             CAMADA DE REGRAS DE NEGOCIO E SANITIZACAO (Client)              |
|  - Validacao de Elegibilidade (Presenca Diaria + Janela Data/Horario)       |
|  - Trava de Unicidade de Voto por Matricula e Sessao/Categoria              |
|  - Sanitizacao de Payload (sanitizeForFirestore - remocao de undefined)     |
|  - Estrategia Cache-First com TTL localStorage + Deduplicacao por Chave     |
+-------------------------------------+---------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
|            CAMADA DE SERVICOS E PERSISTENCIA (Firebase Cloud)               |
|  - services/databaseService.ts  (CRUD centralizado e sincronizacao)         |
|  - Listeners em Tempo Real (onSnapshot seletivo por perfil e escola)        |
|  - Seguranca Declarativa no Servidor (firestore.rules por colecao)          |
+-----------------------------------------------------------------------------+
```

### 4.3 Modelo de Dados Estruturado (`types.ts`)
O sistema opera com sete coleções documentais principais no Cloud Firestore, isoladas logicamente pelo identificador institucional `schoolId`:

1. **`schools` (`School`):** Unidades escolares cadastradas (`id`, `name`, `createdAt`).
2. **`admins` (`AdminUser`):** Gestores escolares vinculados a uma unidade (`id`, `login`, `name`, `password`, `schoolId`).
3. **`students` (`Student`):** Corpo discente (`matricula` como chave primária, `name`, `password`, `turno`, `sala`, `turma`, `email`, `responsibleName`, `responsibleEmail`, `responsiblePhone`, `schoolId`).
4. **`meals` (`MealOption`):** Cédulas/opções de votação em quaisquer categorias (`id`, `name`, `description`, `category`, `calories`, `active`, `mealType`, `schoolId`).
5. **`voting_sessions` (`VotingSession`):** Sessões agendadas e configuradas (`id`, `title`, `description`, `category`, `date`, `closingTime`, `optionIds`, `active`, `schoolId`, `createdAt`, `recurringDates`).
6. **`attendance` (`AttendanceRecord`):** Registro diário de chamada escolar por unidade e data (`id`, `date`, `schoolId`, `presentMatriculas[]`, `updatedAt`).
7. **`selections` (`Selection`):** Registro auditável dos votos computados (`matricula`, `mealId`, `category`, `timestamp`, `turno`, `sala`, `turma`, `schoolId`, `votingSessionId`).

### 4.4 Mecanismos de Integridade e Redução de Consumo em Nuvem
Para viabilizar a operação em escolas públicas com infraestrutura de rede limitada e planos gratuitos/econômicos em nuvem:
- **Cache Local com TTL (`CACHE_KEYS`):** Armazenamento temporizado no navegador (10 a 30 minutos conforme volatilidade da coleção) evitando leituras repetitivas ao recarregar páginas.
- **Filtragem por Escola na Origem:** Consultas `query(..., where('schoolId', '==', activeSchoolId))` garantem que cada gestor carregue apenas os registros da própria unidade.
- **Higienização Recursiva (`sanitizeForFirestore`):** Remoção automática de propriedades `undefined` antes de cada operação `setDoc`, prevenindo falhas silenciosas ou rejeições pelo SDK do Firestore.
- **Regras Declarativas (`firestore.rules`):** Validação de tipos obrigatórios na borda do banco de dados (`name`, `login`, `matricula`, `title`, `mealId`, `date`) e bloqueio padrão (`allow read, write: false`) para coleções não autorizadas.

---

## 5. Relatório Descritivo em Formato de Patente (Método Técnico Implementado)

### 5.1 Título da Invenção / Processo Técnico
**SISTEMA E MÉTODO COMPUTACIONAL PARA VOTAÇÃO ESCOLAR AUDITÁVEL CONDICIONADA À FREQUÊNCIA DISCENTE EM TEMPO REAL COM APURAÇÃO ANALÍTICA PROPORCIONAL E CACHE HÍBRIDO**

### 5.2 Campo de Aplicação
A presente invenção situa-se no campo da engenharia de software aplicada à gestão educacional, especificamente em sistemas de votação eletrônica institucional, controle de elegibilidade baseado em presença física e inteligência analítica escolar multi-tenant.

### 5.3 Estado da Técnica e Deficiências Superadas
As soluções encontradas no estado da técnica dividem-se em:
- **Urnas físicas ou formulários web genéricos (ex.: Google Forms):** Não possuem vínculo em tempo real com a matrícula escolar nem bloqueiam votos de alunos faltosos no dia letivo; exigem consolidação manual posterior para separar votos por turno, série e turma.
- **Sistemas corporativos de votação:** Possuem alto custo de licenciamento, exigem servidores dedicados e não oferecem módulo integrado de chamada escolar ou métricas proporcionais ao total de matriculados (que distinguem abstenção de rejeição).

### 5.4 Descrição Detalhada da Solução Técnica
O processo técnico implementado no sistema **EDUVOTAÇÃO** compreende as seguintes etapas encadeadas e executadas em tempo real:

1. **Autenticação Institucional e Isolamento Multi-Unidade:** O sistema identifica o perfil de acesso (`master`, `admin` ou `student`) e vincula a sessão do usuário ao `schoolId` correspondente, filtrando opções, sessões, alunos e registros de frequência.
2. **Orquestração de Sessões e Janelas Temporais (`VotingManagement` & `votingStatus.ts`):** O gestor cria sessões de votação selecionando categoria (normalizada independentemente de caixa alta/baixa), data (`YYYY-MM-DD`), horário limite de encerramento (`closingTime` no formato `HH:mm`) e conjunto de opções/cédulas (`optionIds`). A máquina de estados avalia dinamicamente o relógio local para bloquear o envio de votos após o horário limite configurado (`isVotingClosed`).
3. **Motor de Validação Presencial ("Chamada -> Urna"):** No instante em que um discente tenta registrar seu voto (`handleSelectMeal` / `StudentVotingDashboard`), o sistema executa verificação cruzada obrigatória contra a coleção `attendance` para a data corrente e unidade escolar:
   - Se houver registro de chamada para a data atual e a matrícula do discente **não** constar no vetor `presentMatriculas`, a transação de voto é bloqueada no cliente com notificação estruturada de inelegibilidade por ausência.
   - Se houver registro e a matrícula constar como presente (ou se a escola não houver ativado chamada para o dia), prossegue-se à validação de unicidade.
4. **Trava de Unicidade e Registro Imutável do Voto:** Verifica-se se já existe registro na coleção `selections` combinando a matrícula do aluno e a categoria/sessão vigente (`hasAlreadyVoted`). Aprovada a validação, o voto é sanitizado (`sanitizeForFirestore`) e persistido com carimbo temporal ISO-8601 e metadados escolares (`turno`, `sala`, `turma`, `votingSessionId`).
5. **Apuração Analítica Proporcional (`IntelligentVotingDashboard`):** Diferentemente de totalizadores simples que calculam percentuais apenas sobre votos válidos, o motor analítico calcula a taxa de adesão e o percentual de cada opção tendo como denominador o **número total de alunos matriculados na escola/recorte** (`totalStudentsCount`), permitindo à direção enxergar com precisão tanto a preferência das chapas/opções quanto o índice de participação real. Inclui ainda exportação completa auditável em formato **CSV com BOM UTF-8**.

### 5.5 Quadro Reivindicatório (Modelo para Depósito Técnico)
1. **Método computacional para votação escolar auditável em tempo real**, caracterizado por compreender as etapas de:
   - (a) autenticar um usuário discente ou gestor associando-o a um identificador de unidade escolar (`schoolId`);
   - (b) gerenciar sessões de votação associadas a uma categoria normalizada, uma data programada, um horário limite de encerramento (`closingTime`) e um conjunto de identificadores de opções válidas (`optionIds`);
   - (c) verificar em tempo real a elegibilidade presencial do discente mediante consulta cruzada entre sua matrícula e o vetor de presenças (`presentMatriculas`) da coleção de frequência diária (`attendance`) para a mesma unidade e data;
   - (d) bloquear a submissão do voto quando identificada ausência registrada na chamada do dia, expiração do horário limite ou voto prévio para a mesma sessão/categoria;
   - (e) persistir o registro de voto sanitizado em banco documental na nuvem sincronizado por listeners em tempo real e cache local com tempo de vida (TTL).
2. **Método, de acordo com a reivindicação 1**, caracterizado por calcular os indicadores percentuais de apuração das opções votadas sobre o denominador correspondente ao total de alunos cadastrados na unidade escolar, diferenciando adesão real de abstenção.
3. **Método, de acordo com a reivindicação 1**, caracterizado por normalizar dinamicamente categorias personalizadas e higienizar recursivamente campos indefinidos (`undefined`) antes da gravação em banco NoSQL, evitando falhas de integridade na persistência.
4. **Sistema computacional de votação escolar multi-institucional**, caracterizado por implementar o método definido nas reivindicações 1 a 3 por meio de aplicação web responsiva conectada a banco documental em nuvem com regras declarativas de validação por coleção.

### 5.6 Resumo (Abstract)
O presente documento descreve o sistema e método computacional **EDUVOTAÇÃO**, desenvolvido na Escola Estadual Dr. Miguel de Santa Brígida pelos Alunos EPT do 3º Ano sob supervisão técnica do Instrutor Douglas de Leon Silveira da Cruz e coordenação do Diretor Rosivaldo Lima. O sistema integra gestão de sessões de votação escolar, controle de frequência discente vinculado à urna eletrônica, validação temporal de encerramento, apuração analítica proporcional ao total de matriculados e sincronização em tempo real com cache híbrido de baixo consumo de leituras, oferecendo solução segura, gratuita, responsiva e auditável para processos democráticos escolares.

---

## 6. Inventário e Rastreabilidade dos Módulos do Código-Fonte

| Módulo / Arquivo | Responsabilidade Técnica no Sistema |
| :--- | :--- |
| `App.tsx` | Núcleo orquestrador de estado, autenticação por perfis (`master`, `admin`, `student`), listeners em tempo real (`onSnapshot`), estratégia de cache TTL e fluxos de gravação no Firestore. |
| `types.ts` | Contratos de tipagem estrita TypeScript para todas as 7 entidades do domínio escolar. |
| `firebase.ts` | Inicialização do SDK Firebase (`edumenu-7310d`) e diagnóstico de latência de rede (`testDatabaseConnection`). |
| `services/databaseService.ts` | Camada centralizada de persistência CRUD no Cloud Firestore e sincronização de categorias e opções. |
| `firestore.rules` | Política de segurança declarativa do banco de dados, com validação de campos obrigatórios e isolamento de coleções. |
| `utils/firestoreSanitize.ts` | Função recursiva de higienização de objetos antes do envio ao Firestore (`sanitizeForFirestore`). |
| `utils/votingStatus.ts` | Motor de verificação de janela temporal e encerramento automático por data e horário (`isVotingClosed`). |
| `components/LandingPage.tsx` | Página institucional de apresentação, demonstrações interativas de gráficos do sistema e calculadora de impacto escolar. |
| `components/StudentVotingDashboard.tsx` | Urna eletrônica discente com validação de presença diária, trava de voto único, filtros por categoria e atualização de perfil/senha. |
| `components/VotingManagement.tsx` | Cadastro e agendamento de votações, criação dinâmica de opções/categorias, ativação/encerramento e acompanhamento de status. |
| `components/IntelligentAttendanceDashboard.tsx` | Módulo de chamada diária por série/turma/turno com regra integrada de elegibilidade na urna eletrônica. |
| `components/IntelligentVotingDashboard.tsx` | Painel de apuração em tempo real com gráficos Recharts, percentuais calculados sobre o total de alunos, ranking, auditoria por discente e exportação CSV. |
| `components/UserManagementDashboard.tsx` | Gestão completa do corpo discente, turmas flexíveis, séries/turnos personalizáveis e contatos de responsáveis legais. |
| `components/MasterDashboard.tsx` | Painel de governança multi-escolas para cadastro de unidades escolares e gestores administradores. |
| `components/StudentProfileModal.tsx` & `StudentPasswordModal.tsx` | Modais seguros para o aluno atualizar seus dados de contato/responsável e senha de acesso à urna sem alterar registros acadêmicos oficiais. |

---

## 7. Roteiro Operacional de Gerência para Protocolo Oficial no INPI

Para efetivar o registro oficial do aplicativo **EDUVOTAÇÃO** em nome da **ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA**, a gerência do projeto deverá executar o seguinte checklist:

1. **Coleta Documental da Instituição Titular:**
   - Cartão CNPJ e Ato Oficial de Criação/Regimento da **Escola Estadual Dr. Miguel de Santa Brígida**.
   - Portaria/Termo de Posse do **Sr. Diretor ROSIVALDO LIMA** (para comprovação de legitimidade de representação legal).
   - Documentos de identificação (RG/CPF) do Instrutor **DOUGLAS DE LEON SILVEIRA DA CRUZ** e relação nominal com RG/CPF dos **ALUNOS EPT DO 3º ANO** participantes da criação.
2. **Assinatura do Termo de Cessão de Direitos Patrimoniais e Autoria (Seção 8):**
   - Para alunos menores de 18 anos, colher assinatura conjunta de seu respectivo responsável legal.
   - Recomenda-se assinatura eletrônica avançada/qualificada via **Gov.br** ou **ICP-Brasil**, ou assinatura física com guarda em arquivo escolar.
3. **Empacotamento e Geração do Hash SHA-512 do Código-Fonte:**
   - Compactar o código-fonte final de produção (`zip` ou `tar.gz`, excluindo `node_modules` e `dist`).
   - Gerar o resumo digital criptográfico oficial via terminal:
     ```bash
     sha512sum eduvotacao-codigo-fonte-v1.0.zip
     ```
   - Guardar o arquivo compactado original em mídia segura e redundante da Escola (o arquivo compactado **não** deve ser alterado após a geração do hash, pois qualquer alteração de 1 byte invalida a correspondência com o certificado do INPI).
4. **Cadastro e Emissão da GRU no Portal do INPI:**
   - Acessar o portal oficial do INPI (`gov.br/inpi`) e cadastrar a **Escola Estadual Dr. Miguel de Santa Brígida** no sistema **e-INPI**.
   - Emitir a **Guia de Recolhimento da União (GRU)** referente ao serviço de *Pedido de Registro de Programa de Computador* (verificando enquadramento em tabela reduzida para instituição pública/ensino).
5. **Preenchimento do Formulário Eletrônico e-Software:**
   - Informar título (`EDUVOTAÇÃO`), tipo de programa (Aplicativo Web / Gestão Educacional), linguagem (`TypeScript / React`), data de criação/publicação (`11/12/2026`), titularidade (`ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA`), autores (`ALUNOS EPT DO 3º ANO` e `DOUGLAS DE LEON SILVEIRA DA CRUZ`), e colar o **Hash SHA-512** gerado no Passo 3.
   - Anexar a **Declaração de Veracidade (DV)** gerada pelo sistema e aguardar a emissão do Certificado de Registro na Revista da Propriedade Industrial (RPI).

---

## 8. Minuta de Termo Institucional de Autoria, Supervisão e Titularidade

```text
TERMO DE DECLARAÇÃO DE AUTORIA, SUPERVISÃO TÉCNICA E CESSÃO DE TITULARIDADE
DE PROGRAMA DE COMPUTADOR — "EDUVOTAÇÃO"

Pelo presente instrumento institucional, para fins de registro junto ao Instituto
Nacional da Propriedade Industrial (INPI), nos termos da Lei nº 9.609/1998 e da
Lei nº 9.610/1998, declaramos que o sistema computacional denominado "EDUVOTAÇÃO"
foi idealizado, projetado e desenvolvido no âmbito da Educação Profissional e
Tecnológica (EPT) pelos ALUNOS EPT DO 3º ANO, sob supervisão técnica e
orientação do Instrutor DOUGLAS DE LEON SILVEIRA DA CRUZ e coordenação geral do
Sr. Diretor ROSIVALDO LIMA, na unidade escolar ESCOLA ESTADUAL DR. MIGUEL DE
SANTA BRÍGIDA.

Fica estabelecido que:
1. Os direitos patrimoniais relativos ao software, arquitetura, interface e
   documentação técnica pertencem integralmente à titular requerente:
   ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA.
2. Ficam assegurados e preservados de forma irrevogável os direitos morais de
   autoria, crédito acadêmico e reconhecimento técnico aos ALUNOS EPT DO 3º ANO,
   ao Instrutor DOUGLAS DE LEON SILVEIRA DA CRUZ e ao Sr. Diretor ROSIVALDO LIMA.

Local e Data: ____________________________, 11 de dezembro de 2026.

__________________________________________________
ROSIVALDO LIMA
Diretor Escolar — Coordenação Geral
ESCOLA ESTADUAL DR. MIGUEL DE SANTA BRÍGIDA

__________________________________________________
DOUGLAS DE LEON SILVEIRA DA CRUZ
Instrutor Supervisor Técnico — Orientador do Projeto EPT

__________________________________________________
REPRESENTANTES DOS ALUNOS EPT DO 3º ANO
Equipe Autora e Desenvolvedora
(Anexar lista nominal com matrícula/CPF e assinatura dos discentes e responsáveis)
```

---

## 9. Execução Técnica Local e Auditoria do Sistema

### Pré-requisitos
- Node.js 18+ e npm

### Passos para Execução
1. Instalar dependências:
   ```bash
   npm install
   ```
2. Configurar variáveis de ambiente conforme `.env.example`.
3. Iniciar em ambiente de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Gerar pacote de compilação para produção e verificação de integridade:
   ```bash
   npm run build
   ```
