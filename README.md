## Como a Calculadora Funciona

A interface é dividida em duas colunas principais com atualização em tempo real a cada alteração nos campos:

1. **Salário Base e Jornada:** Permite informar o salário bruto contratual, escolher o divisor mensal (`200h` para escala 5x2 / 40h semanais, `220h` para 44h semanais, `180h` ou `150h`) e definir os dias úteis e domingos/feriados do mês para o reflexo do DSR.
2. **Horas Extras:** Habilita o lançamento simultâneo de horas extras com adicionais de **50%**, **75%** e **100%**.
3. **Benefícios e Dependentes:**
   * **Auxílio Creche:** Tratado como verba indenizatória (isenta de INSS, IRRF e FGTS).
   * **Dependentes:** Aplica a dedução legal por dependente no cálculo do Imposto de Renda.
4. **Outros Descontos:** Lista dinâmica com botão **`+ Adicionar Desconto`** para incluir qualquer desconto personalizado (Plano de Saúde, Seguro de Vida, Vale Refeição, Plano Odontológico, Vale Transporte, etc.).
5. **Demonstrativo de Pagamento:** Exibe os proventos, descontos, totais, **Líquido a Receber** e indicadores auxiliares (Valor da Hora Normal, Base INSS, Base IRRF e FGTS do mês).

---

## Metodologia e Fórmulas dos Cálculos

Todos os cálculos financeiros utilizam arredondamento padrão de duas casas decimais (`Math.round((valor + Number.EPSILON) * 100) / 100`) a cada rubrica, reproduzindo o comportamento dos sistemas de folha de pagamento.

### 1. Valor da Hora Normal e Horas Extras
$$\text{Valor Hora Normal} = \frac{\text{Salário Base}}{\text{Divisor Mensal}}$$

* **Hora Extra 50%:** $\text{Qtd Horas} \times \text{Valor Hora Normal} \times 1,50$
* **Hora Extra 75%:** $\text{Qtd Horas} \times \text{Valor Hora Normal} \times 1,75$
* **Hora Extra 100%:** $\text{Qtd Horas} \times \text{Valor Hora Normal} \times 2,00$

### 2. Descanso Semanal Remunerado (DSR)
O reflexo das horas extras sobre os dias de descanso é calculado pela fórmula:

$$\text{DSR} = \left( \frac{\text{Soma das Horas Extras (R\$)}}{\text{Dias Úteis no Mês}} \right) \times \text{Domingos e Feriados}$$

### 3. Base Tributável e FGTS
* **Base Tributável (INSS / IRRF / FGTS):** $\text{Salário Base} + \text{Horas Extras} + \text{DSR}$
* **Auxílio Creche:** Somado apenas ao *Total de Vencimentos* e ao *Líquido a Receber*, sem incidência de encargos.
* **FGTS do Mês (informativo):** $8\%$ sobre a Base Tributável.

### 4. Desconto de INSS (Tabela Progressiva 2026)
Aplicado de forma progressiva sobre a Base Tributável até o teto previdenciário de **R$ 8.475,55**:

| Faixa de Salário de Contribuição (R$) | Alíquota | Parcela a Deduzir (R$) |
| :--- | :---: | :---: |
| Até R$ 1.621,00 | 7,5% | R$ 0,00 |
| De R$ 1.621,01 até R$ 2.902,84 | 9,0% | R$ 24,32 |
| De R$ 2.902,85 até R$ 4.354,27 | 12,0% | R$ 111,40 |
| De R$ 4.354,28 até R$ 8.475,55 | 14,0% | R$ 198,49 |

*Para remunerações acima do teto (R$ 8.475,55), o desconto máximo é fixado em **R$ 988,09**.*

### 5. Desconto de IRRF (Regras 2026 — Lei 15.270/2025)
O cálculo do Imposto de Renda Retido na Fonte segue três etapas automáticas:

1. **Escolha da Melhor Base de Cálculo:** A calculadora compara as **Deduções Legais** (`INSS + R$ 189,59 por dependente`) com o **Desconto Simplificado Mensal** (`R$ 607,20`) e aplica automaticamente a opção que resultar no menor imposto.
2. **Tabela Progressiva Mensal:**

| Base de Cálculo (R$) | Alíquota | Parcela a Deduzir (R$) |
| :--- | :---: | :---: |
| Até R$ 2.428,80 | Isento | R$ 0,00 |
| De R$ 2.428,81 até R$ 2.826,65 | 7,5% | R$ 182,16 |
| De R$ 2.826,66 até R$ 3.751,05 | 15,0% | R$ 394,16 |
| De R$ 3.751,06 até R$ 4.664,68 | 22,5% | R$ 675,49 |
| Acima de R$ 4.664,68 | 27,5% | R$ 908,73 |

3. **Redutor de Isenção e Transição (Lei 15.270/2025):**
   * **Rendimentos tributáveis até R$ 5.000,00:** Aplica redutor de até **R$ 312,89**, zerando o imposto devido.
   * **Rendimentos tributáveis entre R$ 5.000,01 e R$ 7.350,00:** Aplica redução gradual pela fórmula:
     $$\text{Redutor} = 978,62 - (0,133145 \times \text{Rendimento Tributável Bruto})$$
   * **Acima de R$ 7.350,00:** Aplica-se integralmente a tabela progressiva padrão.
