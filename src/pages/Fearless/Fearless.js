import React, { memo, useCallback, useState } from 'react'
import { useHistory } from 'react-router-dom'
import styled from 'styled-components'

import { Button } from 'components/Button'
import { PicksBans } from 'components/PicksBans'
import { TelaDeFluxo } from 'components/Flow'
import { Muted, SmallButton } from 'components/Panel'
import { useT } from 'i18n'

const Selecionados = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 40px;
  padding: 8px 0 0;
  font-size: 13px;
`

const Ficha = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 8px 2px 2px;
  border-radius: 6px;
  border: 1px solid rgba(255, 225, 77, 0.5);
  background: rgba(255, 225, 77, 0.12);
  color: white;
  font-size: 12px;
  cursor: pointer;

  img { width: 26px; height: 26px; border-radius: 4px; }
  &:hover { background: rgba(255, 90, 90, 0.25); border-color: rgba(255, 90, 90, 0.8); }
`

const imagem = (campeao) =>
  `https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${campeao.alias}.png`

// Etapa Fearless, antes da escolha do lado: o usuário marca quantos campeões
// quiser (os já usados na série). Eles ficam fora do draft inteiro, para os
// dois times, e são enviados à API em /start e /suggest como `fearless`.
export const Fearless = memo(() => {
  const history = useHistory()
  const t = useT()
  const [selecionados, setSelecionados] = useState(history.location.state?.fearless || [])

  const handleToggle = useCallback((campeao) => {
    setSelecionados((prev) =>
      prev.some((c) => c.id === campeao.id)
        ? prev.filter((c) => c.id !== campeao.id)
        : [...prev, campeao]
    )
  }, [])

  const avancar = (fearless) => {
    // Guarda a seleção nesta entrada do histórico, para o botão Voltar não perdê-la
    history.replace({ pathname: '/fearless', state: { fearless } })
    history.push({ pathname: '/teams', state: { fearless } })
  }

  const n = selecionados.length

  return (
    <TelaDeFluxo
      etapa={0}
      fixa
      titulo={t('Fearless: champions already played', 'Fearless: campeões já jogados')}
      subtitulo={t('Click every champion already played in this series. They become unavailable to both teams for the whole draft. If this is the first game, just continue.', 'Clique em cada campeão já jogado nesta série. Eles ficam indisponíveis para os dois times no draft inteiro. Se é o primeiro jogo, é só continuar.')}
      acoesEsquerda={<Button variant="secondary" height={40} onClick={() => history.push('/')}>{t('Back', 'Voltar')}</Button>}
      acoes={
        <>
          <Muted as="span" style={{ fontSize: 13 }}>
            {n === 0 ? t('Nothing selected: first game of the series.', 'Nada marcado: primeiro jogo da série.') : t(`${n} champion${n > 1 ? 's' : ''} will be unavailable.`, `${n} campe${n > 1 ? 'ões ficarão indisponíveis' : 'ão ficará indisponível'}.`)}
          </Muted>
          <Button height={40} onClick={() => avancar(selecionados)}>
            {n === 0 ? t('Continue without Fearless', 'Continuar sem Fearless') : t('Continue', 'Continuar')}
          </Button>
        </>
      }
    >
      <PicksBans
        preencher
        multiSelect
        semRodape
        selectedChampions={selecionados}
        onToggleCampeao={handleToggle}
        selecaoAtiva={false}
        onConfirm={() => {}}
      />
      <Selecionados>
        {n === 0 ? (
          <Muted as="span">{t('Selected champions appear here.', 'Os campeões marcados aparecem aqui.')}</Muted>
        ) : (
          <>
            <b>{t('Unavailable', 'Indisponíveis')} ({n}):</b>
            {selecionados.map((campeao) => (
              <Ficha key={campeao.id} type="button" title={`${t('Remove', 'Remover')} ${campeao.name}`} onClick={() => handleToggle(campeao)}>
                <img src={imagem(campeao)} alt="" />{campeao.name} ×
              </Ficha>
            ))}
            <SmallButton onClick={() => setSelecionados([])}>{t('Clear all', 'Limpar tudo')}</SmallButton>
          </>
        )}
      </Selecionados>
    </TelaDeFluxo>
  )
})
