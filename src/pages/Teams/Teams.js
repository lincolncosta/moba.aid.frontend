import React, { memo, useEffect, useMemo, useState } from 'react'
import { useHistory } from 'react-router-dom'
import styled from 'styled-components'

import { getTimes } from 'api/times'
import { Button } from 'components/Button'
import { Scout } from 'components/Scout'
import { Combo } from 'components/Combo'
import { TelaDeFluxo } from 'components/Flow'
import { Panel, Muted, SmallButton, COR, ROLES, ROLE_LABELS } from 'components/Panel'
import { useT, useNum } from 'i18n'

import iconeTopo from 'assets/rotas/topo.png'
import iconeCacador from 'assets/rotas/cacador.png'
import iconeMeio from 'assets/rotas/meio.png'
import iconeAtirador from 'assets/rotas/atirador.png'
import iconeSuporte from 'assets/rotas/suporte.png'

const ICONES = { top: iconeTopo, jng: iconeCacador, mid: iconeMeio, bot: iconeAtirador, sup: iconeSuporte }

const LIGAS_PRINCIPAIS = ['CBLOL', 'LTA S', 'LTA N', 'LCK', 'LPL', 'LEC', 'LCS', 'LCP', 'PCS', 'LJL']

const vazio = { team: '', players: { top: '', jng: '', mid: '', bot: '', sup: '' } }
const semJogadores = (s) => ROLES.every((r) => !s.players[r])

const Secao = styled.h2`
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: bold;
`

const Lados = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  max-width: 520px;
  margin-bottom: 20px;
`

const Lado = styled.button`
  cursor: pointer;
  padding: 12px 16px;
  border-radius: 8px;
  text-align: left;
  color: white;
  font-size: 16px;
  font-weight: bold;
  border: 2px solid ${({ $cor, $ativo }) => ($ativo ? $cor : 'rgba(255, 255, 255, 0.25)')};
  background: ${({ $cor, $ativo }) => ($ativo ? `${$cor}33` : 'rgba(0, 0, 0, 0.55)')};
  transition: background 0.15s ease, border-color 0.15s ease;

  small {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    font-weight: normal;
    opacity: 0.75;
  }

  &:hover { border-color: ${({ $cor }) => $cor}; }
  &:focus-visible { outline: 2px solid #ffe14d; outline-offset: 2px; }
`

const Cartoes = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (max-width: 760px) {
    grid-template-columns: 1fr;
  }
`

const Cartao = styled(Panel)`
  border-color: ${({ $cor }) => $cor || 'rgba(255, 255, 255, 0.25)'};
  border-top: 4px solid ${({ $cor }) => $cor || 'rgba(255, 255, 255, 0.35)'};
  padding: 14px 16px 16px;
  font-size: 14px;
`

const Cabeca = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;

  b { font-size: 17px; }
  span { font-size: 12px; font-weight: bold; color: ${({ $cor }) => $cor || 'rgba(255, 255, 255, 0.6)'}; }
`

const Linha = styled.div`
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: center;
  column-gap: 10px;
  margin-top: 8px;

  label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    opacity: 0.85;
  }

  label img { width: 18px; height: 18px; }
`

// Escolha do time e dos jogadores de um lado. O elenco mais recente vem preenchido
// e pode ser trocado rota a rota. Sem time, a força conta como neutra.
const EscolhaTime = ({ titulo, lado, cor, valor, onChange, dados, opcoesTime }) => {
  const [manual, setManual] = useState(false)
  const tx = useT()
  const time = dados.teams.find((t) => t.id === valor.team)
  const mostrarJogadores = !!time || manual || !semJogadores(valor)

  // Jogadores por rota: primeiro os do time escolhido, depois os demais por nº de jogos.
  const porRota = useMemo(() => {
    const out = {}
    ROLES.forEach((r) => {
      out[r] = dados.players
        .filter((p) => p.role === r)
        .sort((a, b) => (b.team === valor.team) - (a.team === valor.team) || b.games - a.games)
        .map((p) => ({ id: p.id, label: p.name, detalhe: p.team_name || '' }))
    })
    return out
  }, [dados, valor.team])

  const escolherTime = (id) => {
    const t = dados.teams.find((x) => x.id === id)
    if (!t) { onChange(vazio); setManual(false); return }
    const players = {}
    ROLES.forEach((r) => { players[r] = t.lineup[r]?.id || '' })
    onChange({ team: id, players })
  }

  const elencoAlterado = time && ROLES.some((r) => (time.lineup[r]?.id || '') !== (valor.players[r] || ''))

  return (
    <Cartao $cor={cor}>
      <Cabeca $cor={cor}>
        <b>{titulo}</b>
        <span>{lado}</span>
      </Cabeca>
      <Combo
        rotulo={`${titulo}: ${tx('team', 'time')}`}
        valor={valor.team}
        opcoes={opcoesTime}
        onChange={escolherTime}
        placeholder={tx('Search a team (e.g. RED Canids, T1, G2)…', 'Busque um time (ex.: RED Canids, T1, G2)…')}
      />
      {time && (
        <Muted style={{ marginTop: 6 }}>
          {time.league} · {tx('last game', 'último jogo')} {time.last_game} · {tx('latest lineup filled in below', 'elenco mais recente preenchido abaixo')}
          {elencoAlterado && (
            <> · <SmallButton onClick={() => escolherTime(time.id)}>{tx('Reset lineup', 'Restaurar elenco')}</SmallButton></>
          )}
        </Muted>
      )}
      {mostrarJogadores ? (
        ROLES.map((r) => (
          <Linha key={r}>
            <label><img src={ICONES[r]} alt="" />{ROLE_LABELS[r]}</label>
            <Combo
              rotulo={`${titulo}: ${ROLE_LABELS[r]}`}
              valor={valor.players[r] || ''}
              opcoes={porRota[r]}
              onChange={(id) => onChange({ ...valor, players: { ...valor.players, [r]: id } })}
              placeholder={tx('Search a player…', 'Busque um jogador…')}
            />
          </Linha>
        ))
      ) : (
        <Muted style={{ marginTop: 10 }}>
          {tx('No team chosen: this side counts as average strength and the prediction uses the draft only.',
            'Sem time escolhido: este lado conta como força média e a previsão usa só o draft.')}{' '}
          <SmallButton onClick={() => setManual(true)}>{tx('Choose players without a team', 'Escolher jogadores sem time')}</SmallButton>
        </Muted>
      )}
    </Cartao>
  )
}

// Lado, times e jogadores em uma tela só (a escolha do lado era uma tela à parte).
export const Teams = memo(() => {
  const history = useHistory()
  const estado = history.location.state || {}
  const fearless = estado.fearless || []
  const [meuTime, setMeuTime] = useState(estado.meuTime || '')
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [meu, setMeu] = useState(estado.meu || vazio)
  const [adv, setAdv] = useState(estado.adv || vazio)
  const tx = useT()
  const numero = useNum()

  const carregar = () => {
    setErro(null)
    getTimes().then(setDados).catch((err) => setErro(err?.response?.data?.error || err.message))
  }
  useEffect(carregar, [])

  // Ligas principais primeiro (na busca por "red", RED Canids vem antes de RED Academy),
  // depois ordem alfabética.
  const opcoesTime = useMemo(() => {
    if (!dados) return []
    const principal = (t) => (LIGAS_PRINCIPAIS.includes(t.league) ? 0 : 1)
    return [...dados.teams]
      .sort((a, b) => principal(a) - principal(b) || a.name.localeCompare(b.name))
      .map((t) => ({ id: t.id, label: t.name, detalhe: t.league }))
  }, [dados])

  const limpar = (s) => ({
    team: s.team || null,
    players: Object.fromEntries(Object.entries(s.players).filter(([, v]) => v)),
  })

  const avancar = () => {
    const ours = limpar(meu)
    const theirs = limpar(adv)
    const lados = meuTime === 'BLUE' ? { blue: ours, red: theirs } : { blue: theirs, red: ours }
    // Nomes para exibir no draft (no lugar de "Blue Side"/"Red Side"); a API recebe só os ids.
    const nomesDe = (lado) => ({
      team: dados?.teams.find((t) => t.id === lado.team)?.name || null,
      players: Object.fromEntries(Object.entries(lado.players)
        .map(([r, id]) => [r, dados?.players.find((p) => p.id === id)?.name])
        .filter(([, nome]) => nome)),
    })
    const nomes = { blue: nomesDe(lados.blue), red: nomesDe(lados.red) }
    // Guarda as escolhas nesta entrada do histórico: voltar do draft não perde o que foi preenchido.
    history.replace({ pathname: '/teams', state: { fearless, meuTime, meu, adv } })
    history.push({ pathname: '/draft', state: { meuTime, fearless, lados, nomes } })
  }

  const corMeu = meuTime === 'BLUE' ? COR.blue : meuTime === 'RED' ? COR.red : null
  const corAdv = meuTime === 'BLUE' ? COR.red : meuTime === 'RED' ? COR.blue : null
  const nomeLado = (cor) => (cor === COR.blue ? tx('Blue side', 'Lado azul') : cor === COR.red ? tx('Red side', 'Lado vermelho') : tx('Side not chosen', 'Lado não escolhido'))
  const usaForca = [meu, adv].some((s) => s.team || !semJogadores(s))

  return (
    <TelaDeFluxo
      etapa={1}
      titulo={tx('Side and teams', 'Lado e times')}
      subtitulo={tx('Choose your side, then the two teams. Teams and players drive most of the prediction; the draft moves it by a few points.', 'Escolha seu lado e depois os dois times. Times e jogadores pesam mais na previsão; o draft a move alguns pontos.')}
      acoesEsquerda={
        <Button variant="secondary" height={40} onClick={() => history.push({ pathname: '/fearless', state: { fearless } })}>{tx('Back', 'Voltar')}</Button>
      }
      acoes={
        <>
          <Muted as="span" style={{ fontSize: 13 }}>
            {!meuTime
              ? tx('Choose your side to continue.', 'Escolha seu lado para continuar.')
              : usaForca
                ? tx('The prediction will use teams, players and the draft.', 'A previsão vai usar times, jogadores e o draft.')
                : tx('No teams chosen: the prediction will use the draft only.', 'Sem times: a previsão vai usar só o draft.')}
          </Muted>
          <Button height={40} disabled={!meuTime || (!dados && !erro)} onClick={avancar}>{tx('Start draft', 'Começar o draft')}</Button>
        </>
      }
    >
      <Secao>{tx('1. Which side is your team on?', '1. De que lado está o seu time?')}</Secao>
      <Lados role="radiogroup" aria-label={tx('Your side', 'Seu lado')}>
        <Lado type="button" role="radio" aria-checked={meuTime === 'BLUE'} $cor={COR.blue} $ativo={meuTime === 'BLUE'} onClick={() => setMeuTime('BLUE')}>
          {tx('Blue side', 'Lado azul')}<small>{tx('First pick', 'Primeiro pick')}</small>
        </Lado>
        <Lado type="button" role="radio" aria-checked={meuTime === 'RED'} $cor={COR.red} $ativo={meuTime === 'RED'} onClick={() => setMeuTime('RED')}>
          {tx('Red side', 'Lado vermelho')}<small>{tx('Last pick', 'Último pick')}</small>
        </Lado>
      </Lados>

      <Secao>{tx('2. Who is playing?', '2. Quem está jogando?')} <Muted as="span" style={{ fontWeight: 'normal' }}>{tx('(optional)', '(opcional)')}</Muted></Secao>
      {erro && (
        <Panel style={{ marginBottom: 10 }}>
          {tx('Could not load teams:', 'Não deu para carregar os times:')} {erro}. {tx('You can still draft with champions only.', 'Ainda dá para fazer o draft só com campeões.')}{' '}
          <SmallButton onClick={carregar}>{tx('Try again', 'Tentar de novo')}</SmallButton>
        </Panel>
      )}
      {!dados && !erro && <Muted>{tx('Loading teams…', 'Carregando times…')}</Muted>}
      {dados && (
        <>
          <Cartoes>
            <EscolhaTime titulo={tx('Your team', 'Seu time')} lado={nomeLado(corMeu)} cor={corMeu} valor={meu} onChange={setMeu} dados={dados} opcoesTime={opcoesTime} />
            <EscolhaTime titulo={tx('Opponent', 'Adversário')} lado={nomeLado(corAdv)} cor={corAdv} valor={adv} onChange={setAdv} dados={dados} opcoesTime={opcoesTime} />
          </Cartoes>
          {adv.team && (
            <div style={{ marginTop: 16 }}>
              <Scout team={adv.team} opponent={meu.team || null} players={limpar(adv).players} title={tx('Preparation', 'Preparação')} />
            </div>
          )}
          <Muted style={{ marginTop: 12 }}>
            {tx('Data up to', 'Dados até')} {dados.model.last_date} (patch {dados.model.patch}, {numero(dados.model.n_matches)} {tx('professional games', 'jogos profissionais')}).
          </Muted>
        </>
      )}
    </TelaDeFluxo>
  )
})
