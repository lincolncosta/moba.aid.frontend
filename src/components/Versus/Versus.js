import React from 'react'
import styled from 'styled-components'

import { COR } from 'components/Panel'
import { getLang, useLang } from 'i18n'

// Linha "frente a frente": o valor aparece do lado do time favorecido e a barra
// cresce do centro para esse lado. Assim a leitura não depende do sinal nem da cor:
// a coluna (com o nome do time no cabeçalho) já diz quem ganha com aquele fator.
const COLUNAS = '40px minmax(0, 1fr) 40px 72px 40px minmax(0, 1fr)'

const Grade = styled.div`
  display: grid;
  grid-template-columns: ${COLUNAS};
  align-items: center;
  column-gap: 6px;
  padding: 2px 0;
  font-weight: ${({ forte }) => (forte ? 'bold' : 'normal')};
`

const Celula = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const Trilho = styled.div`
  position: relative;
  height: 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  &:after {
    content: '';
    position: absolute;
    left: 50%;
    top: -3px;
    bottom: -3px;
    width: 1px;
    background: rgba(255, 255, 255, 0.7);
  }
`

const Barra = ({ v, escala }) => {
  const largura = v ? Math.max(2, Math.min(1, Math.abs(v) / escala) * 50) : 0
  const lado = v > 0
    ? { right: '50%', background: COR.blue, borderRadius: '4px 0 0 4px' }
    : { left: '50%', background: COR.red, borderRadius: '0 4px 4px 0' }
  return (
    <Trilho>
      {v !== 0 && <div style={{ position: 'absolute', top: 0, bottom: 0, width: `${largura}%`, ...lado }} />}
    </Trilho>
  )
}

const formatar = (v, casas) => `+${Math.abs(v).toLocaleString(getLang() === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: casas, maximumFractionDigits: casas })}`

// Cabeçalho das colunas: nome de cada time acima da coluna de valores dele.
export const VersusHeader = ({ blue, red, unidade }) => (
  <Grade style={{ fontSize: 11, paddingBottom: 4 }}>
    <Celula style={{ gridColumn: '1 / 4', textAlign: 'right', color: COR.blue, fontWeight: 'bold' }} title={blue}>◀ {blue}</Celula>
    <Celula style={{ textAlign: 'center', opacity: 0.7 }}>{unidade}</Celula>
    <Celula style={{ gridColumn: '5 / 7', color: COR.red, fontWeight: 'bold' }} title={red}>{red} ▶</Celula>
  </Grade>
)

// v > 0 favorece o azul (coluna da esquerda); v < 0 favorece o vermelho (coluna da direita).
// Com `rotulo` e sem nomes: linha de fator (o rótulo ocupa a esquerda, `nota` a direita).
// Com `esquerda`/`direita`: confronto de rota (`rotulo` é a rota).
export const Versus = ({ rotulo, esquerda, direita, nota, v = 0, escala = 10, casas = 1, forte, recuo, children }) => {
  useLang() // re-renderiza ao trocar o idioma (formato dos números)
  const confronto = esquerda !== undefined || direita !== undefined
  const valor = Math.abs(v) < 0.05 && casas > 0 ? 0 : v
  return (
    <Grade forte={forte}>
      {confronto ? (
        <>
          <Celula style={{ opacity: 0.7, fontSize: 11 }}>{rotulo}</Celula>
          <Celula style={{ textAlign: 'right' }} title={esquerda || ''}>{esquerda || '—'}</Celula>
        </>
      ) : (
        <Celula style={{ gridColumn: '1 / 3', paddingLeft: recuo ? 12 : 0, opacity: recuo ? 0.85 : 1 }} title={rotulo}>{rotulo}</Celula>
      )}
      <Celula style={{ textAlign: 'right', color: COR.blue }}>{valor > 0 ? formatar(valor, casas) : ''}</Celula>
      <Barra v={valor} escala={escala} />
      <Celula style={{ color: COR.red }}>{valor < 0 ? formatar(valor, casas) : ''}</Celula>
      {confronto ? (
        <Celula title={direita || ''}>{direita || '—'}{children}</Celula>
      ) : (
        <Celula style={{ opacity: 0.6, fontSize: 11, fontWeight: 'normal' }} title={nota}>{nota}</Celula>
      )}
    </Grade>
  )
}
