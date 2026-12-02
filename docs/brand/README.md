# FIO: arquivos oficiais da marca

Conjunto de referência dos arquivos de logotipo do FIO, recuperados do pacote oficial `FIO_Entrega.zip` (exportação de 08/10/2026) e organizados em 02/12/2026. A identidade segue a **Proposta 05**, descrita no Brand Book como "Logo System FIO: identidade autoral com destaque no 'i'".

Os arquivos desta pasta são originais. Não editar, redesenhar, recriar o lettering com texto ou fontes, nem substituir um SVG por PNG. Uma nova versão deve ser exportada do arquivo Figma oficial e documentada aqui com seu hash.

## Construção da marca

| Regra | Especificação oficial |
| --- | --- |
| Lettering | `fio`, sempre em minúsculas, desenhado em DM Serif Display Regular e convertido em curvas vetoriais |
| Cor | `f` e `o` em Ink #173B37 (ou branco/Paper no negativo); `i` em Orange #E97845, sempre destacado na versão colorida |
| Monocromática | Cor única, sem destaque no `i` |
| Altura de linha | 1,05 × o tamanho da fonte |
| Área de proteção | 1 × a altura do ponto do `i` |
| Tamanho mínimo | 14 px no digital, 8 mm no impresso |
| Espaçamento de letras | Display (64 a 96 px): −4 a −5 px. Header (28 a 48 px): −1,5 a −3 px. Compact (14 a 24 px): −0,5 a −1,5 px |
| Fundos oficiais | White #FFFFFF, Paper #F7F7F4, Ink #173B37, Black #111111 |

Interface: Inter. DM Serif Display é exclusiva da marca e de títulos editoriais; não usar em tabelas ou formulários.

## Arquivos

| Arquivo | Versão | Dimensões | Cores | Uso indicado no Brand Book |
| --- | --- | --- | --- | --- |
| `logos/svg/fio-logo-principal.svg` | Principal | 51 × 50 | Ink, Orange | Versão prioritária: landing page, sistema e comunicação institucional, sobre fundos claros |
| `logos/svg/fio-logo-negativa.svg` | Negativa | 51 × 50 | Paper, Orange | Fundos escuros, como Ink ou Black |
| `logos/svg/fio-logo-compacta.svg` | Compacta | 26 × 25 | Ink, Orange | Cabeçalho do sistema, sidebar e espaços horizontais reduzidos (34, 28, 24, 18 e 14 px) |
| `logos/svg/fio-logo-monocromatica.svg` | Monocromática Ink | 52 × 50 | Ink | Aplicações sem cor de acento |
| `logos/svg/fio-logo-estendida.svg` | Estendida | 1440 × 180 | Ink, Orange, Paper | Assinatura horizontal com descritor em Inter Medium |
| `logos/png/fio-logo-principal.png` | Principal | 102 × 100 | Ink, Orange | Raster @2x para contextos que não aceitam SVG |
| `logos/png/fio-logo-negativa.png` | Negativa | 102 × 100 | Paper, Orange | Raster @2x, fundo transparente |
| `favicon/favicon.ico` | Favicon | 16, 32, 48 e 64 | Ink, Orange | Ícone do navegador; ver a seção Favicon |

Observações:

- `fio-logo-estendida.svg` é a prancha exportada do Brand Book: duas assinaturas ("Gestão têxtil" e "CRM para confecções") sobre cartões Paper com cantos arredondados, além de uma área transparente à direita. Preservá-la como veio. Para usar uma assinatura isolada, exportar o recorte correspondente do Figma; não recortar ou editar este arquivo.
- `fio-logo-principal.svg` é idêntico, byte a byte, a `frontend/src/assets/brand/fio-logo-principal.svg`, a cópia consumida pela aplicação. O Git armazena ambos no mesmo objeto, sem duplicar espaço.
- Os PNGs têm o dobro das dimensões do SVG principal. Para tamanhos maiores, usar sempre o SVG.

## Integridade

SHA-256 dos arquivos originais, como estão armazenados no repositório (fim de linha LF):

| Arquivo | SHA-256 |
| --- | --- |
| `logos/svg/fio-logo-principal.svg` | `45b93072178fbf0378187ebeaa8d78d2f71c0435f66c415308f8600bd3d39760` |
| `logos/svg/fio-logo-negativa.svg` | `180f9092074d5518356b337ae24f9098b2688dc5902c33131e6de26277bdbbb8` |
| `logos/svg/fio-logo-compacta.svg` | `9c143ff290f9b9aeb4047cada2510da8e260bd6f6df4e5f62fe0893e6ce15e6e` |
| `logos/svg/fio-logo-monocromatica.svg` | `ab0c3e5c03b02f8accae8cccb248211f5b4ca9e379c20baee09e74c9baf66914` |
| `logos/svg/fio-logo-estendida.svg` | `b9af4152430f79d1e9182a68ca5480912afb8eaa721b042be1449676b16554dc` |
| `logos/png/fio-logo-principal.png` | `6a5cc79ac18edff1c4587812103d000ab6e5556af22ab6a298ac7543a083b10d` |
| `logos/png/fio-logo-negativa.png` | `fe4d8b89d13762e7bb9ff763c06b75a8dc3a296ba0be5bd12a83bd47a9a3a8e5` |
| `favicon/favicon.ico` | `30432257c4d3205b0d196e6c976bf9e6b8c26b91efb1d1301ae8d8853760fc29` |

No Windows com `core.autocrlf=true`, o checkout pode converter os SVGs para CRLF e alterar o hash da cópia de trabalho sem alterar o conteúdo versionado. Para conferir o original, usar `git show HEAD:docs/brand/logos/svg/<arquivo> | sha256sum`.

## Favicon

`favicon/favicon.ico` contém quatro quadros PNG (16, 32, 48 e 64 px) gerados a partir da logo compacta oficial, com fundo transparente. Foi produzido em 14/11/2026 e preservado aqui isoladamente; nenhum outro arquivo daquela proposta de Landing foi incorporado. O favicon SVG correspondente é idêntico a `logos/svg/fio-logo-compacta.svg` e por isso não foi duplicado.

O favicon ainda não está ligado à aplicação: `frontend/index.html` não o referencia e `/favicon.ico` continua respondendo 404. Antes de ligá-lo, decidir a versão: o Brand Book indica o símbolo "Ponto do i" para favicon, e a logo compacta em 16 px fica no limite do tamanho mínimo de 14 px.

## Paleta oficial

Os tokens ficam em `frontend/src/styles/tokens.css`.

| Nome | Hex | Token | Papel |
| --- | --- | --- | --- |
| Ink | #173B37 | `--ink` | Texto principal e fundos escuros |
| Ink Deep | #0F2C29 | `--ink-deep` | Variação escura do Design System |
| Orange | #E97845 | `--orange` | Acento principal e CTAs; não usar como texto pequeno sobre branco |
| Paper | #F7F7F4 | `--paper` | Fundo claro principal |
| White | #FFFFFF | `--surface` | Cartões e superfícies |
| Cream | #ECE8DD | `--cream` | Fundo neutro quente |
| Sand | #D8B57A | `--sand` | Acento terciário |
| Mint | #A8D4BB | `--mint` | Acento suave |
| Muted | #64716E | `--muted` | Texto secundário; não usar em texto pequeno sobre Cream |
| Line | #D9DDDA | `--line` | Bordas e divisores |

## Fontes

As fontes não são duplicadas nesta pasta. Os arquivos WOFF2 e as licenças SIL OFL estão em `frontend/src/assets/fonts/`: `dm-serif-display-latin-regular.woff2` com `DM-Serif-Display-OFL.txt` e `inter-latin-variable.woff2` com `Inter-OFL.txt`. As declarações ficam em `frontend/src/styles/fonts.css`.

## Usos corretos e incorretos

Correto: usar sempre em minúsculas; manter o destaque laranja no `i` na versão colorida; respeitar a área de proteção; usar sobre fundos com contraste suficiente; usar a versão monocromática quando necessário; manter a proporção original.

Incorreto: escrever FIO ou Fio no lugar do logotipo; distorcer ou esticar; alterar as cores; adicionar sombras, gradientes ou efeitos 3D; rotacionar em aplicações oficiais; usar o símbolo sozinho onde não for reconhecível; reduzir abaixo de 14 px ou 8 mm; usar fundos que comprometam a legibilidade.

## Materiais fora deste repositório

| Material | Onde está | Motivo |
| --- | --- | --- |
| `FIO_Brand_Book.pdf` e `FIO_CRM_Design_System.pdf` | Pacote `FIO_Entrega.zip`, mantido fora do repositório | Repositório público; publicação depende de autorização |
| Símbolos e monogramas (Ponto do i, Barra + ponto, Monograma fi, Bobina) | Brand Book e arquivo Figma | Não há exportação oficial em arquivo |
| Demais variações monocromáticas (Preto, Branco sobre Ink, Branco sobre Preto, Verde sobre Paper) e aplicações sobre fundos | Brand Book e arquivo Figma | Apenas a monocromática Ink foi exportada |
| Arquivo Figma oficial | `https://www.figma.com/design/Ujzyx1at6yeaDbB9R2NLrm` | Fonte editável da marca e do Design System |
| Plugin FIO Design Studio | Projeto separado, a ser versionado em repositório próprio | Não faz parte do código da aplicação |

Histórico e aprovação da autenticação: `docs/brand-pilot/README.md`. UI Kit e Design System: `docs/ui-kit/README.md`.
