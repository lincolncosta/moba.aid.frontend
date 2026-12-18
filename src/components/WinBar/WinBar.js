import React from 'react'
import styled from 'styled-components'

import { COR } from 'components/Panel'
import { useT } from 'i18n'

const Linha = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(160px, 2fr) minmax(0, 1fr);
  align-items: center;
  column-gap: 12px;
  color: white;
`

const Nome = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  font-weight: bold;
`

const Pct = styled.span`
  font-size: 22px;
  font-weight: bold;
  font-variant-numeric: tabular-nums;
`

const Trilho = styled.div`
  position: relative;
  display: flex;
  height: 12px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.1);
  &:after {
    content: '';
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 2px;
    margin-left: -1px;
    background: rgba(0, 0, 0, 0.75);
  }
`

// Previsão sempre visível no topo do draft: chance de vitória de cada time, com o nome do time.
// `previa`: nome do campeão em prévia; a barra mostra o estado com ele, ainda não confirmado.
export const WinBar = ({ dados, meuLado, previa }) => {
  const t = useT()
  const nome = (lado) => dados?.teams?.[lado]?.name || (lado === 'blue' ? t('Blue side', 'Lado azul') : t('Red side', 'Lado vermelho'))
  const voce = (lado) => (meuLado === lado ? t(' (you)', ' (você)') : '')
  const conf = { high: t('high', 'alta'), medium: t('medium', 'média'), low: t('low', 'baixa') }
  const pBlue = dados ? dados.p_blue : 0.5
  const azul = Math.round(pBlue * 100)
  return (
    <Linha aria-label={t('Win probability', 'Chance de vitória')}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: 10, minWidth: 0, color: COR.blue }}>
        <Nome title={nome('blue')}>{nome('blue')}{voce('blue')}</Nome>
        <Pct>{dados ? `${azul}%` : '–'}</Pct>
      </div>
      <div>
        <Trilho>
          <div style={{ width: `${pBlue * 100}%`, background: COR.blue, transition: 'width 0.4s ease' }} />
          <div style={{ flex: 1, background: COR.red }} />
        </Trilho>
        {previa && (
          <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 'bold', color: COR.gold, marginTop: 3 }}>
            {t(`Preview with ${previa} (not confirmed)`, `Prévia com ${previa} (não confirmado)`)}
          </div>
        )}
        <div style={{ textAlign: 'center', fontSize: 11, opacity: 0.7, marginTop: 3 }}>
          {dados ? t(`win chance · model confidence: ${conf[dados.confidence] || dados.confidence}`, `chance de vitória · confiança do modelo: ${conf[dados.confidence] || dados.confidence}`) : t('win chance', 'chance de vitória')}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0, color: COR.red }}>
        <Pct>{dados ? `${100 - azul}%` : '–'}</Pct>
        <Nome title={nome('red')}>{nome('red')}{voce('red')}</Nome>
      </div>
    </Linha>
  )
}
