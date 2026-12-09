# Protótipo real — simulador da bancada (`prototipo.html`)

Página separada do simulador idealizado (`index.html`, núcleo em C). Reproduz a bancada montada: 2 bobinas AWG 20 com
núcleo **aberto** (barra I de lâminas de aço-Si), uma de cada lado de um disco de aço, eixos paralelos ao eixo do motor;
motor CC 12 V no berço impresso → luva → eixo de extensão M8 → torre com 608-2Z → cubo → disco.

## Onde ficam os números

| Arquivo | Conteúdo |
|---|---|
| `js/proto/params.js` | **única** fonte de medidas: premissas e bobinas das planilhas, geometria (mm), motor |
| `js/proto/coil.js` | ficha da bobina — porte das fórmulas de `Bobina_*_AWG20_Unificado.xlsx` |
| `js/proto/brake.js` | física: circuito magnético do par, elétrico (Φ como estado), freio, mecânica, térmico |
| `js/proto/model3d.js` | modelo 3D paramétrico (tudo derivado de `params.js` + ficha) |
| `js/proto/textures.js` | texturas procedurais e materiais PBR |
| `js/proto/app.js` | cena, painel, gráficos |
| `tests/proto.test.mjs` | 15 testes: fichas contra as 3 planilhas, transitório RL, CA, fonte de corrente, freio, motor, térmico |

## Origem das medidas

| Item | Valor | Origem |
|---|---|---|
| Bobina A | 11,34 mH · 2,7 Ω · N ≈ 418 · cobre exposto | planilha 11.34mH + etiqueta da bobina |
| Bobina B | 11,76 mH · 2,4 Ω · N ≈ 372 · coberta com fita | planilha 11.76mH + etiqueta da bobina |
| Referência | 12 mH · 2,8 Ω · N ≈ 434 (τ 4,29 ms, FMM 674 A·esp) | planilha 12mH (selecionável) |
| P_méd, janela b, AWG, premissas | 190 mm · 67,6 mm · 20 · α, R_th, J_proj… | planilhas |
| Motor CC 12 V | Ø75 × 108, eixo Ø8, 3 abas M5 (PCD 86); k = 0,0372 V·s/rad, Ra = 0,4 Ω, Rs = 0,02 Ω, J = 2,5·10⁻⁴ kg·m², T_c = 0,02 N·m, b = 1,8·10⁻⁴ N·m·s | `motor/aren/projeto/src/lib/{geometry,motorModel}.ts` |
| Eixo a 160 mm, luva Ø20 × 40, eixo de extensão Ø8 M8, torre 25 mm c/ 608-2Z, cubo Ø44 × 26 + flange Ø70 | | `geometry.ts` (BENCH) |
| Disco Ø280 × 3 mm, aço | | protótipo |
| Polo a r = 100 mm, −31°; entreferro 3 mm/lado | | protótipo |
| Pacote de lâminas 35 × 42 mm, lâmina 0,5 mm | | premissa da planilha |
| Carretel: aba 95 mm, 4 mm; bases | | protótipo |

Para mudar uma medida: edite `GEOM` em `params.js` ou use GEOMETRIA → APLICAR no painel.

## Modelo físico (resumo)

- **Ficha da bobina**: idêntica às planilhas (N por R/(r(T_med)·P_méd), R(T) com α₂₀ = 0,00393, I_nom = J·A, ΔT = P_quente·R_th, B = L·I/(N·A_fe), Wheeler, I_sat…).
- **Circuito do par**: ℜ_par = ℜ_gap + ℜ_Fe + ℜ_ret. ℜ_ret é **calibrada pela L medida** de cada bobina sozinha
  (ℜ₁ = N²/L, média de A e B) e escalada para a haste núcleo–disco–núcleo pelo fator de desmagnetização.
  Medindo a **L das duas bobinas montadas em série** e digitando no painel, ℜ_par = (N_A + N_B)²/L_série e nada é estimado.
- **Elétrico**: fluxo Φ como estado; vale para série, paralelo ou uma bobina. Série: τ = L_par/(R_A + R_B).
  Fontes: CC tensão, CC corrente regulada (com complacência), CA senoidal. Desligar = roda-livre (descarga com τ).
- **Freio**: Schieber/Wouterse com polo equivalente a_ef, borda do disco (K_G), efeito pelicular no aço, histerese.
- **Motor**: T = k(V − kω)/(Ra + Rs) − T_c·tanh(ω/3) − b·ω (corrente quase-estática: L/R ≈ 1,2 ms).
- **Térmico**: 1 nó por bobina (C = cobre + núcleo, R_th da planilha) e 1 nó no disco; “acelerar o térmico” só afeta o térmico.

## Limitações conhecidas

- Modelo magnético linear (B ≪ B_sat; I_sat ≈ 70 A pela planilha). O espalhamento do fluxo no plano do disco de aço não é modelado.
- Em CA não há perda de transformador no disco nem perdas no ferro do núcleo (planilha: modelo RL série).
- N vem de R medida: 0,3 Ω de ponta de prova muda N em ~10 % (aba Diagnostico_e_Notas). Medir a 4 fios melhora tudo.

## Executar

```bash
python -m http.server 8000      # abrir http://localhost:8000/prototipo.html
node --test tests/proto.test.mjs
```
