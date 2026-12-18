import React, { memo } from 'react'
import { useHistory } from 'react-router-dom'
import styled from 'styled-components'

import { Button } from 'components/Button'
import { useT } from 'i18n'

const Pagina = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 100vh;
  padding: 32px 24px;
  color: white;
  text-align: center;
`

const Titulo = styled.h1`
  margin: 0;
  font-size: 56px;
  font-weight: 800;
  letter-spacing: 1px;
  span { color: #ffe14d; }
`

const Chamada = styled.p`
  max-width: 640px;
  margin: 12px 0 28px;
  font-size: 18px;
  line-height: 1.5;
  opacity: 0.9;
`

const Passos = styled.ol`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  max-width: 860px;
  margin: 0 0 32px;
  padding: 0;
  list-style: none;
  text-align: left;

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`

const Passo = styled.li`
  padding: 14px 16px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.15);
  font-size: 14px;
  line-height: 1.45;

  b {
    display: block;
    margin-bottom: 4px;
    font-size: 15px;
    color: #ffe14d;
  }
`

const Rodape = styled.p`
  margin: 28px 0 0;
  font-size: 13px;
  opacity: 0.7;
  a { color: #ffe14d; }
`

export const Home = memo(() => {
  const history = useHistory()
  const t = useT()

  return (
    <Pagina>
      <Titulo>MOBA <span>AID</span></Titulo>
      <Chamada>
        {t('Practice the League of Legends draft against a model of a real professional team, '
          + 'with a win prediction that explains itself at every pick and ban.',
        'Treine o draft de League of Legends contra um modelo de um time profissional de verdade, '
          + 'com uma previsão de vitória que se explica a cada pick e ban.')}
      </Chamada>
      <Passos>
        <Passo><b>1. Fearless</b>{t('Mark the champions already played in the series, if any.', 'Marque os campeões já jogados na série, se houver.')}</Passo>
        <Passo><b>{t('2. Side and teams', '2. Lado e times')}</b>{t('Choose your side and, optionally, the two teams and their players.', 'Escolha seu lado e, se quiser, os dois times e os jogadores.')}</Passo>
        <Passo><b>3. Draft</b>{t('Pick and ban with suggestions, live analysis, opponent scouting and undo.', 'Escolha e bana com sugestões, análise ao vivo, scouting do adversário e desfazer.')}</Passo>
      </Passos>
      <Button onClick={() => history.push('/fearless')}>{t('Start a draft', 'Começar um draft')}</Button>
      <Rodape>
        {t('Questions and suggestions:', 'Dúvidas e sugestões:')} <a href="mailto:costa@cos.ufrj.br">costa@cos.ufrj.br</a>
      </Rodape>
    </Pagina>
  )
})
