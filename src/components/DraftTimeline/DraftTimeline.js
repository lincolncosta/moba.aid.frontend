import React from 'react'
import styled, { css } from 'styled-components'

import { Panel, Muted, SmallButton } from 'components/Panel'
import { useT } from 'i18n'

// Linha do tempo do draft: as 20 ações em ordem. Clicar numa ação já feita volta para o momento
// logo antes dela (para escolher outra coisa); clicar numa ação da linha salva (esmaecida) avança
// por ela de novo. Desfazer/refazer andam um passo.

const imagem = (campeao) =>
  `https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${campeao?.alias}.png`

const Faixa = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 3px;
  overflow-x: auto;
  padding-bottom: 2px;
`

const Separador = styled.div`
  width: 1px;
  align-self: stretch;
  margin: 0 4px;
  background: rgba(255, 255, 255, 0.25);
`

const Celula = styled.button`
  position: relative;
  flex: 0 0 auto;
  width: 40px;
  padding: 0;
  border: none;
  background: none;
  color: white;
  cursor: ${({ clicavel }) => (clicavel ? 'pointer' : 'default')};
  text-align: center;
`

const Quadro = styled.div`
  width: 40px;
  height: 40px;
  box-sizing: border-box;
  border-radius: 4px;
  background-color: rgba(255, 255, 255, 0.06);
  background-size: cover;
  background-position: center;
  border: 2px solid ${({ cor }) => cor};
  ${({ ban }) => ban && css`filter: grayscale(0.85);`}
  ${({ fantasma }) => fantasma && css`opacity: 0.35; border-style: dashed;`}
  ${({ atual }) => atual && css`box-shadow: 0 0 0 2px yellow;`}
  ${({ clicavel }) => clicavel && css`
    ${Celula}:hover & { box-shadow: 0 0 0 2px #ffe14d; opacity: 1; }
  `}
`

const Rotulo = styled.div`
  font-size: 10px;
  opacity: 0.75;
  margin-top: 2px;
  white-space: nowrap;
`

const CORES = { BLUE: '#1E90FF', RED: '#FF4500' }

export const DraftTimeline = ({
  sequencia,          // [{ phase, team }] × 20
  acoes,              // ações feitas na linha atual: [{ champion }]
  fantasmas = [],     // ações seguintes da linha salva, se a atual for um prefixo dela
  nomes,              // { BLUE: 'Blue', RED: 'Red' }
  onIrPara,           // (n) => vai para o momento com n ações feitas
  onDesfazer,
  onRefazer,
  podeRefazer,
  ocupado,
}) => {
  const t = useT()
  const n = acoes.length
  let ban = { BLUE: 0, RED: 0 }
  let pick = 0

  return (
    <Panel style={{ padding: '8px 10px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
        <Muted>{t('Draft history: click any action to go back and change it.', 'Histórico do draft: clique em qualquer ação para voltar e mudá-la.')}</Muted>
        <div style={{ display: 'flex', gap: 6 }}>
          <SmallButton onClick={onDesfazer} disabled={n === 0 || ocupado} title={t('Undo (Ctrl+Z)', 'Desfazer (Ctrl+Z)')}>↶ {t('Undo', 'Desfazer')}</SmallButton>
          <SmallButton onClick={onRefazer} disabled={!podeRefazer || ocupado} title={t('Redo (Ctrl+Shift+Z)', 'Refazer (Ctrl+Shift+Z)')}>↷ {t('Redo', 'Refazer')}</SmallButton>
        </div>
      </div>
      <Faixa>
        {sequencia.map((passo, i) => {
          const isBan = passo.phase === 'ban'
          const rotulo = isBan ? `B${++ban[passo.team]}` : `P${++pick}`
          const feita = i < n
          const fantasma = !feita && fantasmas[i - n]
          const campeao = feita ? acoes[i].champion : fantasma ? fantasma.champion : null
          const clicavel = !ocupado && (feita || !!fantasma)
          const titulo = `${nomes[passo.team]} ${isBan ? 'ban' : 'pick'} (${rotulo})` +
            (campeao ? `: ${campeao.name}` : '') +
            (feita ? t(' — click to go back to this moment and change it', ' — clique para voltar a este momento e mudar')
              : fantasma ? t(' — click to replay the saved line up to here', ' — clique para refazer a linha salva até aqui') : '')
          return (
            <React.Fragment key={i}>
              {(i === 6 || i === 12 || i === 16) && <Separador />}
              <Celula
                type="button"
                clicavel={clicavel}
                disabled={!clicavel}
                title={titulo}
                onClick={() => clicavel && onIrPara(feita ? i : i + 1)}
              >
                <Quadro
                  cor={CORES[passo.team]}
                  ban={isBan}
                  fantasma={!!fantasma}
                  atual={i === n}
                  clicavel={clicavel}
                  style={campeao ? { backgroundImage: `url(${imagem(campeao)})` } : undefined}
                />
                <Rotulo style={{ color: CORES[passo.team] }}>{rotulo}</Rotulo>
              </Celula>
            </React.Fragment>
          )
        })}
      </Faixa>
    </Panel>
  )
}
