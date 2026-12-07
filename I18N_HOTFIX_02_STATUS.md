# OCULAR — I18N HOTFIX 02 STATUS

## Problema
A interface continuava renderizando **translation keys cruas** (`app.name`,
`landing.hero.title`, `landing.problem.step.devices`, ...) mesmo após o hotfix
anterior, apesar de os dicionários terem paridade (618 chaves em `en-US` e 618
em `pt-BR`) e o build passar.

## Causa raiz
As chaves apareciam cruas porque **os resources chegavam VAZIOS ao i18next em
runtime**. O loader usava `import.meta.glob('./*/*.ts')` e extraía o idioma com
um regex que exigia o prefixo `./` (ex.: `./en-US/translation.ts`). Quando
`import.meta.glob` devolve as chaves em outro formato (comportamento que variou
entre versões do Vite — o projeto usa Vite 8), o regex não casa, o objeto de
resources fica ``, e o i18next **devolve a própria chave** para `t(...)`.

Isso explica por que o hotfix anterior não resolveu: definir
`keySeparator: false` só funciona se os resources **existirem** no runtime.
Como estavam vazios, todas as chaves (de todas as camadas) falhavam.

## Correção
1. **Loader à prova de formato** (`src/i18n/local/index.ts`): o idioma é
   detectado por qualquer segmento do caminho que seja um código suportado
   (`en-US` / `pt-BR`), independente do formato das chaves do glob.
2. **Fallback estático**: se o glob retornar vazio, os dicionários conhecidos
   são importados estaticamente — os resources nunca ficam vazios.
3. **Resources aninhados** (`{ app: { name: "OCULAR" } }`) em vez de chaves
   flat com pontos. Assim a resolução usa o **`keySeparator` padrão** do
   i18next e não depende mais de `keySeparator: false`.
4. **Auditoria** (`src/i18n/audit.ts`) passou a "achatar" a estrutura aninhada
   para continuar comparando chaves-folha entre idiomas.
5. **Teste de resolução em runtime** (`src/i18n/index.ts`, dev): chama
   `i18n.t()` para chaves críticas nos dois idiomas e faz `console.error` se
   alguma retornar a própria chave. Também loga `language`, `resolvedLanguage`,
   `isInitialized` e a estrutura do `resourceStore`.

## Correções responsivas (mesmo hotfix)
- **Seção Problem** (`JourneySections.tsx`): a linha de passos usava
  `min-w-[860px]` + `overflow-x-auto`, gerando overflow horizontal. Trocada por
  um **grid responsivo** (2/3/4/7 colunas) sem scroll horizontal.
- **Navbar** (`Navbar.tsx`): espaçamentos reduzidos (`gap-4 xl:gap-6`, CTA com
  `px-3.5`) para caber tudo (logo, itens, idioma, login e CTA) em 1366×768 sem
  corte.

## Arquivos alterados
- `src/i18n/local/index.ts`
- `src/i18n/index.ts`
- `src/i18n/audit.ts`
- `src/pages/landing/components/JourneySections.tsx`
- `src/pages/landing/components/Navbar.tsx`

## Resultado
- Build: **successful**.
- Resources: carregados via loader à prova de formato + fallback estático.
- Resolução: aninhada + separador padrão do i18next.

Backend, auth, RLS, multi-tenant, Gateway, Imaging Core, DICOM, storage e
contratos de API **não foram tocados**.