import React from 'react'
import styled from 'styled-components'
import { useHistory } from 'react-router-dom'

import { useT } from 'i18n'

// Moldura comum das telas antes do draft: marca, etapas do fluxo, título, conteúdo
// e uma barra de ações fixa embaixo (o botão principal fica sempre no mesmo lugar).
const ETAPAS = [['Fearless', 'Fearless'], ['Side and teams', 'Lado e times'], ['Draft', 'Draft']]

const Pagina = styled.div`
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-height: 100vh;
  ${({ $fixa }) => $fixa && 'height: 100vh; overflow: hidden;'}
  color: white;

  @media (max-height: 640px) {
    height: auto;
    overflow: visible;
  }
`

const Topo = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.55);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
`

const Marca = styled.button`
  background: none;
  border: none;
  padding: 0;
  color: #ffe14d;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.5px;
  cursor: pointer;
`

const Lista = styled.ol`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
`

const Etapa = styled.li`
  display: flex;
  align-items: center;
  gap: 8px;
  color: ${({ $estado }) => ($estado === 'atual' ? 'white' : 'rgba(255, 255, 255, 0.55)')};
  font-weight: ${({ $estado }) => ($estado === 'atual' ? 'bold' : 'normal')};

  & > span:first-child {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 11px;
    font-size: 12px;
    font-weight: bold;
    color: ${({ $estado }) => ($estado === 'atual' ? 'black' : 'white')};
    background: ${({ $estado }) => ($estado === 'atual' ? '#ffe14d' : $estado === 'feita' ? 'rgba(255, 225, 77, 0.35)' : 'rgba(255, 255, 255, 0.15)')};
  }

  & + &:before {
    content: '';
    width: 28px;
    height: 1px;
    background: rgba(255, 255, 255, 0.3);
  }
`

const Corpo = styled.main`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
  box-sizing: border-box;
  max-width: ${({ $largura }) => $largura}px;
  margin: 0 auto;
  padding: 20px 24px 12px;
`

const Titulo = styled.h1`
  margin: 0 0 4px;
  font-size: 26px;
  font-weight: 800;
`

const Subtitulo = styled.p`
  margin: 0 0 16px;
  max-width: 760px;
  font-size: 15px;
  line-height: 1.45;
  opacity: 0.8;
`

const Acoes = styled.footer`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.7);
  border-top: 1px solid rgba(255, 255, 255, 0.1);

  & > div {
    display: flex;
    align-items: center;
    gap: 12px;
  }
`

export const Etapas = ({ atual }) => {
  const t = useT()
  return (
  <Lista aria-label={t('Steps', 'Etapas')}>
    {ETAPAS.map(([en, pt], i) => [t(en, pt), i]).map(([nome, i]) => (
      <Etapa key={nome} $estado={i === atual ? 'atual' : i < atual ? 'feita' : 'futura'} aria-current={i === atual ? 'step' : undefined}>
        <span>{i < atual ? '✓' : i + 1}</span>
        <span>{nome}</span>
      </Etapa>
    ))}
  </Lista>
  )
}

// etapa: índice em ETAPAS; fixa: a página ocupa a tela e só o conteúdo rola por dentro;
// acoesEsquerda / acoes: botões da barra inferior (secundários à esquerda, principal à direita).
export const TelaDeFluxo = ({ etapa, titulo, subtitulo, largura = 1100, fixa, acoesEsquerda, acoes, children }) => {
  const history = useHistory()
  const t = useT()
  return (
    <Pagina $fixa={fixa}>
      <Topo>
        <Marca type="button" title={t('Back to the start', 'Voltar ao início')} onClick={() => history.push('/')}>MOBA AID</Marca>
        <Etapas atual={etapa} />
        <span style={{ width: 90 }} />
      </Topo>
      <Corpo $largura={largura}>
        <Titulo>{titulo}</Titulo>
        {subtitulo && <Subtitulo>{subtitulo}</Subtitulo>}
        {children}
      </Corpo>
      <Acoes>
        <div>{acoesEsquerda}</div>
        <div>{acoes}</div>
      </Acoes>
    </Pagina>
  )
}
