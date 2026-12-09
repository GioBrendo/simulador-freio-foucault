<div align="center">

# Freio de Foucault · Simulador 3D

**Simulador eletromecânico interativo de um freio por correntes parasitas**<br>
Conversão Eletromecânica de Energia · 6º semestre de Engenharia

[![Three.js](https://img.shields.io/badge/Three.js-0.160-111214?style=flat-square&logo=three.js&logoColor=white)](https://threejs.org/)
[![ES Modules](https://img.shields.io/badge/ES%20modules-zero--build-e8a05a?style=flat-square&logo=javascript&logoColor=white)](#-como-executar)
[![Testes](https://img.shields.io/badge/testes-node%20--test-63c7d6?style=flat-square&logo=node.js&logoColor=white)](#-testes)
[![GitHub Pages](https://img.shields.io/badge/demo-online-2ea043?style=flat-square&logo=github&logoColor=white)](https://giobrendo.github.io/simulador-freio-foucault/)

<br>

[**Simulador idealizado**](https://giobrendo.github.io/simulador-freio-foucault/) &nbsp;·&nbsp;
[**Protótipo real**](https://giobrendo.github.io/simulador-freio-foucault/prototipo.html) &nbsp;·&nbsp;
[**Motor CC 12 V**](https://giobrendo.github.io/simulador-freio-foucault/motor/aren/projeto/dist/index.html)

</div>

---

## Sobre

Um disco condutor girando sob um campo magnético induz correntes parasitas (de Foucault) que dissipam energia e
geram um torque contrário ao movimento. Este repositório reúne três simuladores que rodam direto no navegador para
estudar, dimensionar e validar a bancada da disciplina.

| | Página | O que simula |
|:-:|---|---|
| 🧲 | [`index.html`](https://giobrendo.github.io/simulador-freio-foucault/) | **Projeto idealizado.** Núcleo em C de aço-silício com curva B-H não linear, discos de cobre, alumínio ou aço galvanizado, regime CC/CA e dinâmica térmica. |
| 🔧 | [`prototipo.html`](https://giobrendo.github.io/simulador-freio-foucault/prototipo.html) | **Bancada real.** Duas bobinas AWG 20 medidas (11,34 mH e 11,76 mH), núcleo aberto de aço-Si, disco de aço e motor CC 12 V. |
| ⚙️ | [`motor/`](https://giobrendo.github.io/simulador-freio-foucault/motor/aren/projeto/dist/index.html) | **Motor de acionamento.** Motor CC de ímã permanente 12 V Ø75 × 108: simulação 3D/2D, desenhos técnicos e esquemas elétricos. |

---

## Recursos

<table>
<tr>
<td width="50%" valign="top">

**Física**
- Torque de Schieber/Wouterse com curva $T \times \omega$ e ponto de operação ao vivo
- Efeito pelicular $\delta$, franjamento no entreferro e desmagnetização
- Circuito RL com fontes CC (tensão ou corrente) e CA senoidal
- Resistência variando com a temperatura e aquecimento das bobinas e do disco
- Motor CC: $T_m = k\,(V - k\,\omega)/R_a$ com atrito Coulomb e viscoso

</td>
<td width="50%" valign="top">

**Visualização**
- Modelo 3D paramétrico com materiais PBR
- Linhas de campo animadas com polos N/S
- Correntes de Foucault fixas no espaço sob o polo
- Osciloscópio elétrico e mecânico
- Painel com leituras ao vivo e ficha técnica das bobinas

</td>
</tr>
</table>

---

## Modelo físico em resumo

Torque de frenagem por correntes parasitas, com $s = \omega/\omega_c$:

$$
T(\omega) = 2\,T_{\max}\,\frac{s}{1+s^{2}},
\qquad
\omega_c = \frac{2\tanh\!\left(\dfrac{\pi g}{4a}\right)}{\mu_0\,\sigma\,d_{ef}\,r},
\qquad
d_{ef} = 2\delta\tanh\!\left(\frac{d}{2\delta}\right)
$$

Bobinas do protótipo, com o fluxo $\Phi$ como estado e $\mathcal{R}$ a relutância do circuito magnético:

$$
V = R\,i + N\,\frac{d\Phi}{dt},
\qquad
\mathcal{R}\,\Phi = N\,i,
\qquad
\tau = \frac{L}{R} = \frac{N^{2}}{\mathcal{R}\,R}
$$

A ficha de cada bobina segue as mesmas fórmulas das planilhas `Bobina_*_AWG20_Unificado.xlsx`. Origem de cada
medida e limitações do modelo: [`docs/prototipo-real.md`](docs/prototipo-real.md).

---

## 🚀 Como executar

O projeto usa módulos ES nativos e Three.js por CDN, sem etapa de compilação. Basta servir a pasta:

```bash
python -m http.server 8000
# ou
npx serve .
```

Depois abra `http://localhost:8000` (idealizado) ou `http://localhost:8000/prototipo.html` (protótipo real).

---

## 🧪 Testes

```bash
npm test                          # todas as suítes
node --test tests/proto.test.mjs  # só o protótipo real
```

| Suíte | Cobre |
|---|---|
| `tests/physics.test.mjs` | saturação B-H, desaceleração, histerese, regime CA, térmico e estabilidade |
| `tests/proto.test.mjs` | fichas contra as 3 planilhas, transitório RL, CA, fonte de corrente, freio, motor e térmico |

---

## 📁 Estrutura

<details>
<summary>Ver árvore de arquivos</summary>

```text
├── index.html                 simulador idealizado (núcleo em C)
├── prototipo.html             protótipo real da bancada
├── js/
│   ├── config.js              parâmetros e constantes padrão
│   ├── physics.js             modelo físico do simulador idealizado
│   ├── main.js · scene.js     laço da simulação e cena 3D
│   ├── features.js            recursos de interface
│   ├── materials.js           propriedades dos materiais
│   └── proto/                 protótipo real
│       ├── params.js          medidas: bobinas, geometria, motor
│       ├── coil.js            ficha da bobina (fórmulas das planilhas)
│       ├── brake.js           circuito magnético, elétrico, freio, mecânica, térmico
│       ├── model3d.js         modelo 3D paramétrico
│       ├── fieldfx.js         linhas de campo e correntes de Foucault
│       ├── textures.js        texturas procedurais e materiais PBR
│       └── app.js             cena, painel e gráficos
├── motor/aren/projeto/        simulador do motor CC (React + Vite; dist/ já compilado)
├── tests/                     physics.test.mjs · proto.test.mjs
└── docs/                      fundamentação física, planos e protótipo real
```

</details>

---

<div align="center">

**Giovanni Brendo** · Conversão Eletromecânica de Energia · 6º semestre de Engenharia

</div>
