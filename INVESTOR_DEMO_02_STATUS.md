# OCULAR — INVESTOR DEMO 02 — STATUS

**Sprint:** Investor Demo 02 — Exams Experience, Patient Workspace, Imaging Workspace & Synthetic Clinical Dataset
**Escopo:** frontend apenas. Nenhuma alteração em Gateway, Imaging Core, Backend Functions, auth, tenant ou contratos de API.
**Estado:** concluída (build verde). E2E com Local Lab continua pendente (dependência de ambiente).

---

## 1. Objetivo da sprint

Entregar o fluxo clínico principal da apresentação internacional:

```
Patient → Clinical Timeline → Exam → Images → Compare → RetiSync → AI Analysis → Report
```

100% em EN-US (e disponível em PT-BR), com um dataset clínico **sintético** determinístico e rico.

---

## 2. Dataset sintético

| Item | Valor |
| --- | --- |
| Seed determinística | `ocular-investor-demo-2026` (PRNG mulberry32) |
| Pacientes sintéticos | **251** (3 curados + 248 genéricos) |
| Exames sintéticos | **≈ 1.050** (calculado em runtime; o KPI "Total Exams" mostra o valor exato) |
| Janela temporal | ~24 meses (2024–2026) |
| Proveniência | `provenance: "synthetic"` em 100% dos registros |

**Distribuição por modalidade (aproximada):** OCT (Macular + Optic Nerve) ~36%, Fundus/Ultra-Widefield ~28%,
Visual Field ~14%, Topography ~8%, Anterior Segment ~7%, Pachymetry ~7%.

**Equipamentos sintéticos:** ZEISS CIRRUS 6000, ZEISS CLARUS 700, Heidelberg SPECTRALIS, Optos California,
Topcon Triton, ZEISS HFA3, Oculus Pentacam, Haag-Streit BQ 900.

**Imagens:** miniaturas renderizadas localmente por `SyntheticScan` (CSS puro). **Sem** requisições externas
em runtime, **sem** PHI, **sem** fixture binária.

---

## 3. Pacientes de demonstração

| Paciente | MRN | Fluxo disponível |
| --- | --- | --- |
| **Michael Thompson** | 00293821 | Histórico de ~2 anos; múltiplos OCT + Fundus + Visual Field; Compare + RetiSync + AI + Report. **Fluxo principal.** |
| **Sarah Williams** | 00310457 | OCT + Fundus longitudinais; exames recentes em **Processing/Pending**. |
| **Robert Miller** | 00372210 | Múltiplos exames; laudos assinados; comparação longitudinal. |

Todos localizáveis pela busca (`Michael`, `Thompson`, `00293821`).

---

## 4. Arquitetura de dados (demo-aware)

```
DEMO_MODE = true   → dataset sintético determinístico
DEMO_MODE = false  → backend real (Readdy Backend), provenance "real"
```

- `src/mocks/synthetic/dataset.ts` — gerador + queries puras (search/filter/sort/paginate/KPI/timeline).
- `src/types/examRecord.ts` — view model `ExamRecord` (independente do banco).
- `src/services/examRecords.service.ts` — fronteira única demo vs. real.
- `src/lib/examRecordMapper.ts` — `Exam` (backend) → `ExamRecord`.
- `src/hooks/useExams.ts` — `useExamList`, `useExam`, `useExamKpis`, `useExamFilterOptions`.
- Hooks de paciente (`usePatients`, `usePatient`, `usePatientExams`, `usePatientTimeline`) agora são demo-aware.

**Regra crítica:** `DEMO_MODE === false` **não** carrega o dataset sintético em momento algum.

---

## 5. Exam Workspace — o que é funcional vs. visual

| Aba | Estado |
| --- | --- |
| Overview | **Funcional** (deriva de dados do exame) |
| Images | **Funcional visual** (séries determinísticas + preview local) |
| Compare | **Visual** (current vs. previous lado a lado; sem algoritmo real) |
| RetiSync | **Visual** (demo; algoritmo não é executado nesta sprint) |
| AI Analysis | **Visual** (indicadores de demonstração; sem diagnóstico) |
| Report | **Visual** (laudo demonstrativo sintético) |
| Metadata | **Funcional** (campos do exame + organização ativa) |

---

## 6. Segurança da demonstração

- Nenhuma PHI real; nenhum paciente identificável.
- `DEMO ENVIRONMENT` no header + selo `Synthetic Data` nos detalhes do exame.
- Nenhum resultado demonstrativo é apresentado como diagnóstico validado.
- Nenhuma afirmação de aprovação regulatória ou integração certificada com fabricantes.

---

## 7. Preservado (não alterado)

Rotas existentes, Backend Functions, contratos de API (Gateway/Viewer), autenticação,
contexto de organização e o caminho de dados do Imaging real. Apenas apresentação/dados de demo
foram adicionados; chamadas reais permanecem intactas quando o Demo Mode está desligado.

---

## 8. Limitações / pendências conhecidas

- Compare/RetiSync/AI/Report no Exam Workspace são demonstração visual.
- Miniaturas sintéticas são placeholders abstratos, não imagem médica.
- Telas profundas (Images/Studies do Patient Workspace, Devices/Settings/Portal) ainda em PT.
- E2E real com Local Lab permanece pendente (ver `READDY_IMAGING_MIGRATION_STATUS.md §22`).