import React, { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useHistory } from 'react-router-dom'
import styled from 'styled-components'

import { getSugestao } from 'api/sugestao'
import { getPredicao } from 'api/predicao'
import { getJogadaAdversario } from 'api/adversario'
import { Box } from 'components/Box'
import { Text } from 'components/Text'
import { Button } from 'components/Button'
import { PicksBans } from 'components/PicksBans'
import { CardBlueSide } from 'components/CardBlueSide'
import { CardRedSide } from 'components/CardRedSide'
import { CampeaoBanido } from 'components/CampeaoBanido'
import { Analysis } from 'components/Analysis'
import { Advisor } from 'components/Advisor'
import { Scout } from 'components/Scout'
import { DraftTimeline } from 'components/DraftTimeline'
import { Panel, PanelTitle, Muted, SmallButton, Tabs, Tab, pp } from 'components/Panel'
import { WinBar } from 'components/WinBar'
import campeoesDataset from 'database/champions.json'
import { useT, useLang, getLang } from 'i18n'

// Full 20-step draft: Ban Phase 1 (6) → Pick Phase 1 (6) → Ban Phase 2 (4) → Pick Phase 2 (4)
const DRAFT_SEQUENCE = [
  { phase: 'ban',  team: 'BLUE' }, // 0
  { phase: 'ban',  team: 'RED'  }, // 1
  { phase: 'ban',  team: 'BLUE' }, // 2
  { phase: 'ban',  team: 'RED'  }, // 3
  { phase: 'ban',  team: 'BLUE' }, // 4
  { phase: 'ban',  team: 'RED'  }, // 5
  { phase: 'pick', team: 'BLUE' }, // 6  — Pick 1
  { phase: 'pick', team: 'RED'  }, // 7  — Pick 2
  { phase: 'pick', team: 'RED'  }, // 8  — Pick 3
  { phase: 'pick', team: 'BLUE' }, // 9  — Pick 4
  { phase: 'pick', team: 'BLUE' }, // 10 — Pick 5
  { phase: 'pick', team: 'RED'  }, // 11 — Pick 6
  { phase: 'ban',  team: 'RED'  }, // 12 — Red opens Ban Phase 2
  { phase: 'ban',  team: 'BLUE' }, // 13
  { phase: 'ban',  team: 'RED'  }, // 14
  { phase: 'ban',  team: 'BLUE' }, // 15
  { phase: 'pick', team: 'RED'  }, // 16 — Pick 7
  { phase: 'pick', team: 'BLUE' }, // 17 — Pick 8
  { phase: 'pick', team: 'BLUE' }, // 18 — Pick 9
  { phase: 'pick', team: 'RED'  }, // 19 — Pick 10
]

const BLUE_BAN_STEPS  = [0, 2, 4, 13, 15]
const RED_BAN_STEPS   = [1, 3, 5, 12, 14]
const BLUE_PICK_STEPS = [6, 9, 10, 17, 18]
const RED_PICK_STEPS  = [7, 8, 11, 16, 19]

const ROLE_LABELS = { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Support' } // rótulo guardado na jogada; a tela traduz pelo value

// The API uses the DDragon alias as champion name for two champions whose display
// names differ: "Nunu" → "Nunu & Willump", "Renata" → "Renata Glasc".
// Try exact display name first, fall back to alias so either format resolves correctly.
const findChampion = (apiName) =>
  campeoesDataset.find(c => c.name  === apiName) ||
  campeoesDataset.find(c => c.alias === apiName)

const ROLE_OPTIONS = [
  { value: 'top', label: ['Top', 'Top'] },
  { value: 'jng', label: ['Jungle', 'Jungle'] },
  { value: 'mid', label: ['Mid', 'Mid'] },
  { value: 'bot', label: ['Bot', 'Bot'] },
  { value: 'sup', label: ['Support', 'Suporte'] },
]

const RoleSelect = styled.select`
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border: 1px solid #555;
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 14px;
  cursor: pointer;
`

// ─── Layout ──────────────────────────────────────────────────────────────────
// Em telas largas o draft inteiro cabe em uma tela: a página não rola, só a lista de
// campeões e o painel lateral rolam por dentro. Em telas estreitas vira uma coluna.
const Pagina = styled.div`
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100vh;
  padding: 10px 16px 12px;
  overflow: hidden;

  @media (max-width: 1150px), (max-height: 600px) {
    height: auto;
    min-height: 100vh;
    overflow: visible;
  }
`

const Cabecalho = styled.div`
  padding: 4px 0 10px;
`

const Grade = styled.div`
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 220px minmax(380px, 460px);
  column-gap: 16px;
  flex: 1;
  min-height: 0;

  @media (max-width: 1400px) {
    grid-template-columns: 190px minmax(0, 1fr) 190px 400px;
    column-gap: 12px;
  }

  @media (max-width: 1150px), (max-height: 600px) {
    grid-template-columns: 1fr 1fr;
    row-gap: 16px;
  }
`

const ColunaTime = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  align-items: ${({ lado }) => (lado === 'red' ? 'flex-end' : 'flex-start')};

  @media (max-width: 1150px), (max-height: 600px) {
    order: 1;
    overflow: visible;
  }
`

const Centro = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;

  @media (max-width: 1150px), (max-height: 600px) {
    order: 2;
    grid-column: 1 / -1;
    height: 560px;
  }
`

const Lateral = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;

  @media (max-width: 1150px), (max-height: 600px) {
    order: 3;
    grid-column: 1 / -1;
  }
`

const ConteudoLateral = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-top: 8px;
`

const LinhaBans = styled.div`
  display: flex;
  gap: 5px;
  margin-bottom: 10px;
`

const FaixaFearless = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  padding-top: 6px;
  color: white;
  font-size: 12px;
`

const mensagemDeErro = (err) =>
  err?.response?.data?.error || err?.message || (getLang() === 'pt' ? 'Erro desconhecido' : 'Unknown error')

function getPhaseLabel(step, t) {
  if (step < 6)  return t('Ban Phase 1', 'Fase de bans 1')
  if (step < 12) return t('Pick Phase 1', 'Fase de picks 1')
  if (step < 16) return t('Ban Phase 2', 'Fase de bans 2')
  if (step < 20) return t('Pick Phase 2', 'Fase de picks 2')
  return t('Draft Complete', 'Draft completo')
}

// Rótulo curto de uma ação: "Blue ban 2", "Red pick 3" (picks numerados por lado)
function rotuloDaAcao(i, t) {
  const { phase, team } = DRAFT_SEQUENCE[i]
  const k = DRAFT_SEQUENCE.slice(0, i + 1).filter(p => p.phase === phase && p.team === team).length
  return t(`${team === 'BLUE' ? 'Blue' : 'Red'} ${phase} ${k}`, `${phase} ${k} do ${team === 'BLUE' ? 'azul' : 'vermelho'}`)
}

// Compara a linha atual com a linha salva (antes de voltar no tempo), do ponto de vista do usuário
const ComparacaoDeLinhas = ({ salva, atual, divergencia, meuTime, onTrocar }) => {
  const t = useT()
  const minha = (pBlue) => (pBlue == null ? null : meuTime === 'BLUE' ? pBlue : 1 - pBlue)
  const pSalva = minha(salva.pBlue)
  const pAtual = minha(atual.pBlue)
  const pct = (p) => (p == null ? '…' : `${(Math.round(p * 1000) / 10).toLocaleString(getLang() === 'pt' ? 'pt-BR' : 'en-US')}%`)
  const delta = pSalva != null && pAtual != null ? (pAtual - pSalva) * 100 : null
  const antes = divergencia >= 0 ? salva.acoes[divergencia]?.champion : null
  const depois = divergencia >= 0 ? atual.acoes[divergencia]?.champion : null

  return (
    <Panel>
      <div style={{ fontWeight: 'bold', fontSize: 15, marginBottom: 6, color: '#ffe14d' }}>{t('What if: this line vs. the previous one', 'E se: esta linha contra a anterior')}</div>
      {antes && depois && (
        <Muted style={{ marginBottom: 6 }}>
          {t('Changed at', 'Mudou em')} {rotuloDaAcao(divergencia, t)}: {antes.name} → {depois.name}
        </Muted>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span>{t('Previous line', 'Linha anterior')} ({salva.acoes.length}/20 {t('actions', 'ações')})</span>
        <b>{pct(pSalva)}</b>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span>{t('This line', 'Esta linha')} ({atual.acoes.length}/20 {t('actions', 'ações')})</span>
        <b>{pct(pAtual)}</b>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
        <span>{t('Change in your win chance', 'Mudança na sua chance de vitória')}</span>
        <b style={{ color: delta == null ? 'white' : delta >= 0 ? '#6fdc6f' : '#ff7a4d' }}>{delta == null ? '…' : pp(delta)}</b>
      </div>
      {salva.acoes.length !== atual.acoes.length && (
        <Muted style={{ marginTop: 4 }}>{t('The lines are at different points of the draft, so the numbers are not fully comparable yet.', 'As linhas estão em pontos diferentes do draft, então os números ainda não são totalmente comparáveis.')}</Muted>
      )}
      <div style={{ marginTop: 8 }}>
        <SmallButton onClick={onTrocar}>{t('Switch to the previous line', 'Trocar para a linha anterior')}</SmallButton>
      </div>
    </Panel>
  )
}

// ─── Reducer ─────────────────────────────────────────────────────────────────
// O draft é a lista de ações feitas, em ordem ({ champion, rota }); bans e picks de cada lado
// são derivados dela. Isso permite desfazer, voltar para qualquer momento e comparar linhas
// ("e se eu tivesse pickado X em vez de Y?"). Cada linha guardada é { acoes, userRoles }.
//
// refazer:    a linha de onde o usuário voltou; enquanto a atual for um prefixo dela, dá para refazer.
// referencia: a linha usada na comparação. Fica fixa ao desfazer e ao explorar; só muda ao
//             trocar de linha (a atual vira a referência e vice-versa).

const initialState = {
  acoes: [],
  userRoles: [null, null, null, null, null], // rota de cada pick do usuário (editável)
  refazer: null,
  referencia: null,
}

const chaveDoEstado = (acoes, userRoles) =>
  acoes.map(a => a.champion.id).join(',') + '|' + userRoles.join(',')

const mesmoCampeao = (a, b) => a?.champion?.id === b?.champion?.id
const ehPrefixo = (curta, longa) =>
  curta.length <= longa.length && curta.every((a, i) => mesmoCampeao(a, longa[i]))

// Picks do usuário feitos nas primeiras n ações
const picksDoUsuarioAte = (n, meuTime) =>
  DRAFT_SEQUENCE.slice(0, n).filter(p => p.phase === 'pick' && p.team === meuTime).length

const cortarRoles = (roles, n, meuTime) => {
  const k = picksDoUsuarioAte(n, meuTime)
  return roles.map((r, i) => (i < k ? r : null))
}

function montarDraft(acoes, meuTime) {
  const d = {
    step: acoes.length,
    blueBans:  [null, null, null, null, null],
    redBans:   [null, null, null, null, null],
    bluePicks: [null, null, null, null, null],
    redPicks:  [null, null, null, null, null],
  }
  acoes.forEach((a, i) => {
    const { phase, team } = DRAFT_SEQUENCE[i]
    const isBlue = team === 'BLUE'
    if (phase === 'ban') {
      const slot = (isBlue ? BLUE_BAN_STEPS : RED_BAN_STEPS).indexOf(i)
      d[isBlue ? 'blueBans' : 'redBans'][slot] = a.champion
    } else {
      const slot = (isBlue ? BLUE_PICK_STEPS : RED_PICK_STEPS).indexOf(i)
      // Rota do adversário vem da jogada; a do usuário fica em userRoles
      d[isBlue ? 'bluePicks' : 'redPicks'][slot] = { campeao: a.champion, rota: team !== meuTime ? a.rota : null }
    }
  })
  return d
}

function draftReducer(state, action) {
  switch (action.type) {
    case 'ACAO': {
      if (state.acoes.length >= 20) return state
      const acoes = [...state.acoes, { champion: action.champion, rota: action.rota || null }]
      let userRoles = state.userRoles
      if (action.userSlot != null && action.rota) {
        userRoles = [...userRoles]
        userRoles[action.userSlot] = action.rota.value
      }
      return { ...state, acoes, userRoles }
    }
    case 'SET_ROLE': {
      const userRoles = [...state.userRoles]
      userRoles[action.slot] = action.role
      return { ...state, userRoles }
    }
    case 'IR_PARA': {
      const { n, meuTime } = action
      if (n === state.acoes.length) return state
      if (n > state.acoes.length) {
        // Avançar só é possível pela linha de onde se voltou
        const r = state.refazer
        if (!r || !ehPrefixo(state.acoes, r.acoes) || n > r.acoes.length) return state
        return { ...state, acoes: r.acoes.slice(0, n), userRoles: cortarRoles(r.userRoles, n, meuTime) }
      }
      // Voltar: guarda a linha atual para refazer, a menos que ela já esteja contida na guardada
      const atual = { acoes: state.acoes, userRoles: state.userRoles }
      const refazer = state.refazer && ehPrefixo(state.acoes, state.refazer.acoes) ? state.refazer : atual
      return {
        ...state,
        acoes: state.acoes.slice(0, n),
        userRoles: cortarRoles(state.userRoles, n, meuTime),
        refazer,
        referencia: state.referencia || atual,
      }
    }
    case 'TROCAR_LINHA': {
      // Vai para a referência; a linha atual (completa, com o que ainda dá para refazer) vira a referência
      const ref = state.referencia
      if (!ref) return state
      const atual = state.refazer && ehPrefixo(state.acoes, state.refazer.acoes)
        ? state.refazer
        : { acoes: state.acoes, userRoles: state.userRoles }
      return { ...state, acoes: ref.acoes, userRoles: ref.userRoles, refazer: null, referencia: atual }
    }
    default: return state
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export const Draft = memo(() => {
  const history = useHistory()
  const t = useT()
  const lang = useLang()
  const meuTime = history.location.state?.meuTime
  // Campeões marcados na etapa Fearless (antes da escolha do lado)
  const fearlessChampions = history.location.state?.fearless || []
  // Times e jogadores escolhidos na etapa anterior ({ blue: {team, players}, red: {...} })
  const lados = history.location.state?.lados || { blue: { team: null, players: {} }, red: { team: null, players: {} } }
  // Nomes do time e dos jogadores para exibir ({ blue: {team, players: {rota: nome}}, red: {...} })
  const nomes = history.location.state?.nomes || { blue: { team: null, players: {} }, red: { team: null, players: {} } }

  const [estado, dispatch]                            = useReducer(draftReducer, initialState)
  const [loading, setLoading]                         = useState(false)
  const [solicitacaoPendente, setSolicitacaoPendente] = useState(false)
  const [predicao, setPredicao]                       = useState(null) // { chave, ...resposta }
  const [sugestao, setSugestao]                       = useState(null)
  const [carregandoSugestao, setCarregandoSugestao]   = useState(false)
  const [aba, setAba]                                 = useState('sugestoes')
  const [erro, setErro]                               = useState(null)
  // Depois de voltar no tempo o adversário fica em pausa: o usuário escolhe por ele ou deixa o modelo jogar
  const [adversarioAutomatico, setAdversarioAutomatico] = useState(true)
  // Muda a cada viagem no tempo; descarta respostas do adversário pedidas antes dela
  const geracao = useRef(0)

  const { acoes, userRoles, refazer: linhaRefazer, referencia } = estado
  const draft = useMemo(() => montarDraft(acoes, meuTime), [acoes, meuTime])
  const { step, blueBans, redBans, bluePicks, redPicks } = draft
  // Identifica o estado completo (campeões + rotas do usuário) para casar a previsão com ele
  const chave = useMemo(() => chaveDoEstado(acoes, userRoles), [acoes, userRoles])
  // Previsão (p_blue) de cada estado já analisado, para comparar linhas
  const [previsoes, setPrevisoes] = useState({})
  const predicaoAtual = predicao && predicao.chave === chave ? predicao : null

  const isDraftComplete  = step >= 20
  const currentPhase     = isDraftComplete ? null : DRAFT_SEQUENCE[step].phase
  const currentTeam      = isDraftComplete ? null : DRAFT_SEQUENCE[step].team
  const isAITurn         = !isDraftComplete && currentTeam !== meuTime
  const userSide         = meuTime === 'BLUE' ? 'blue' : 'red'
  const aiSide           = meuTime === 'BLUE' ? 'red' : 'blue'

  // Nome do time de cada lado (escolhido na tela de times ou inferido pela API a partir
  // dos jogadores); sem time, cai em "Blue Side"/"Red Side".
  const analise = predicaoAtual || predicao
  const nomeDoTime = (lado) =>
    nomes[lado]?.team || analise?.teams?.[lado]?.name || (lado === 'blue' ? t('Blue Side', 'Lado azul') : t('Red Side', 'Lado vermelho'))
  const temNome = (lado) => Boolean(nomes[lado]?.team || analise?.teams?.[lado]?.name)
  // Jogador da rota de um pick (rota escolhida pelo usuário ou dada pelo adversário)
  const jogadorDoPick = (lado, i, invocador) => {
    const rota = lado === userSide ? userRoles[i] : invocador?.rota?.value
    if (!rota || !invocador?.campeao) return null
    return nomes[lado]?.players?.[rota] || analise?.players?.find((p) => p.role === rota)?.[lado] || null
  }
  const cabecalhoLado = (lado) => (
    <Box mb={5} display="flex" flexDirection="column" alignItems={lado === 'blue' ? 'flex-start' : 'flex-end'}>
      <Text fontWeight={3} fontSize={18} color="textColor">
        {nomeDoTime(lado)}
      </Text>
      <Text fontSize={13} style={{ opacity: 0.85, color: lado === 'blue' ? '#4aa8ff' : '#ff7a4d' }}>
        {temNome(lado) ? `${lado === 'blue' ? t('Blue side', 'Lado azul') : t('Red side', 'Lado vermelho')} · ` : ''}{lado === userSide ? t('Your team', 'Seu time') : t('Opponent', 'Adversário')}
      </Text>
    </Box>
  )

  // Slot index of whichever card should be highlighted as "active" right now
  const currentBlueBanSlot  = !isDraftComplete && currentPhase === 'ban'  && currentTeam === 'BLUE' ? BLUE_BAN_STEPS.indexOf(step)  : -1
  const currentRedBanSlot   = !isDraftComplete && currentPhase === 'ban'  && currentTeam === 'RED'  ? RED_BAN_STEPS.indexOf(step)   : -1
  const currentBluePickSlot = !isDraftComplete && currentPhase === 'pick' && currentTeam === 'BLUE' ? BLUE_PICK_STEPS.indexOf(step) : -1
  const currentRedPickSlot  = !isDraftComplete && currentPhase === 'pick' && currentTeam === 'RED'  ? RED_PICK_STEPS.indexOf(step) : -1

  // Champions the picker must block out (already fearless, banned or picked)
  const bloqueados = [
    ...fearlessChampions,
    ...blueBans.filter(Boolean),
    ...redBans.filter(Boolean),
    ...bluePicks.filter(Boolean).map(p => p.campeao),
    ...redPicks.filter(Boolean).map(p => p.campeao),
  ]

  // Sem lado escolhido (acesso direto a /draft): volta ao início
  useEffect(() => {
    if (!meuTime) history.replace('/')
  }, [meuTime, history])

  // ── Estado do draft no formato da API (picks com rota; rota nula = a API escolhe a mais provável) ──
  const estadoApi = useCallback(() => {
    const picksDo = (picks, ehUsuario) => picks
      .map((p, i) => p && { champion: p.campeao.name, role: ehUsuario ? (userRoles[i] || null) : (p.rota?.value || null) })
      .filter(Boolean)
    return {
      blue: { ...lados.blue, picks: picksDo(bluePicks, meuTime === 'BLUE') },
      red:  { ...lados.red,  picks: picksDo(redPicks,  meuTime === 'RED') },
      bans: [...blueBans, ...redBans].filter(Boolean).map(c => c.name),
      fearless: fearlessChampions.map(c => c.name),
    }
  }, [lados, bluePicks, redPicks, blueBans, redBans, userRoles, meuTime, fearlessChampions])

  // Ordem do draft para a leitura em texto (quem escolheu às cegas, quem respondeu, pares expostos)
  const ordemApi = useCallback(() => acoes.map((a, i) => {
    const { phase, team } = DRAFT_SEQUENCE[i]
    let role = null
    if (phase === 'pick') {
      if (team === meuTime) role = userRoles[(team === 'BLUE' ? BLUE_PICK_STEPS : RED_PICK_STEPS).indexOf(i)] || null
      else role = a.rota?.value || null
    }
    return { side: team === 'BLUE' ? 'blue' : 'red', kind: phase, champion: a.champion.name, role }
  }), [acoes, userRoles, meuTime])

  // ── Record a step and advance ─────────────────────────────────────────────
  const confirmarPasso = useCallback((champion, rota = null) => {
    if (step >= 20) return
    const { phase, team } = DRAFT_SEQUENCE[step]
    const isBlue = team === 'BLUE'
    const isAI   = team !== meuTime
    const userSlot = phase === 'pick' && !isAI
      ? (isBlue ? BLUE_PICK_STEPS : RED_PICK_STEPS).indexOf(step)
      : null
    dispatch({ type: 'ACAO', champion, rota: phase === 'pick' ? rota : null, userSlot })
    setSugestao(null)
    setSolicitacaoPendente(false)
  }, [step, meuTime])

  // ── Viagem no tempo: desfazer, refazer, voltar para um momento, trocar de linha ──
  const pararAdversario = () => {
    geracao.current += 1
    setSolicitacaoPendente(false)
    setLoading(false)
    setErro(null)
    setSugestao(null)
  }

  const irPara = useCallback((n) => {
    if (n === step) return
    pararAdversario()
    if (n < step) setAdversarioAutomatico(false)
    dispatch({ type: 'IR_PARA', n, meuTime })
  }, [step, meuTime])

  const contemAtual = (linha) => !!linha &&
    linha.acoes.length >= acoes.length &&
    acoes.every((a, i) => a.champion.id === linha.acoes[i].champion.id)
  const podeRefazer = contemAtual(linhaRefazer) && linhaRefazer.acoes.length > acoes.length
  // Primeira ação em que a linha atual difere da referência (-1 se uma contém a outra)
  const divergencia = referencia
    ? acoes.findIndex((a, i) => i < referencia.acoes.length && a.champion.id !== referencia.acoes[i].champion.id)
    : -1
  const linhasDivergem = divergencia >= 0

  const desfazer = useCallback(() => { if (step > 0) irPara(step - 1) }, [step, irPara])
  const refazer  = useCallback(() => { if (podeRefazer) irPara(step + 1) }, [podeRefazer, step, irPara])
  const trocarLinha = () => {
    pararAdversario()
    dispatch({ type: 'TROCAR_LINHA' })
  }

  // Atalhos: Ctrl/Cmd+Z desfaz, Ctrl/Cmd+Shift+Z ou Ctrl+Y refaz
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); desfazer() }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); refazer() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [desfazer, refazer])

  // ── Vez do adversário: jogada provável do time real (modelo do adversário) ──
  const chamarIA = useCallback(async () => {
    if (solicitacaoPendente || erro) return
    const minhaGeracao = geracao.current
    setSolicitacaoPendente(true)
    setLoading(true)
    try {
      const { phase } = DRAFT_SEQUENCE[step]
      const jogada = await getJogadaAdversario({ side: aiSide, goal: phase, state: estadoApi() })
      if (minhaGeracao !== geracao.current) return // o usuário voltou no tempo enquanto o modelo pensava
      const campeao = findChampion(jogada.champion)
      if (!campeao) {
        setErro(t(`The opponent chose "${jogada.champion}", which is missing from the local champion list.`, `O adversário escolheu "${jogada.champion}", que não está na lista local de campeões.`))
        setSolicitacaoPendente(false)
        return
      }
      const rota = jogada.role ? { value: jogada.role, label: ROLE_LABELS[jogada.role] || jogada.role } : null
      confirmarPasso(campeao, rota)
    } catch (err) {
      if (minhaGeracao !== geracao.current) return
      setErro(t(`The opponent could not make its move: ${mensagemDeErro(err)}`, `O adversário não conseguiu jogar: ${mensagemDeErro(err)}`))
      setSolicitacaoPendente(false)
    } finally {
      if (minhaGeracao === geracao.current) setLoading(false)
    }
  }, [solicitacaoPendente, erro, step, aiSide, estadoApi, confirmarPasso, t])

  useEffect(() => {
    if (adversarioAutomatico && !erro && !isDraftComplete && isAITurn && !solicitacaoPendente && !loading) {
      const t = setTimeout(chamarIA, 400)
      return () => clearTimeout(t)
    }
  }, [step, erro, isDraftComplete, isAITurn, solicitacaoPendente, loading, chamarIA, adversarioAutomatico])

  // ── Vez do usuário: sugestão explicada (pick ou ban) ──
  useEffect(() => {
    if (!meuTime || isDraftComplete || isAITurn) return
    let ativo = true
    setCarregandoSugestao(true)
    getSugestao({ side: userSide, goal: currentPhase, state: estadoApi() })
      .then((s) => { if (ativo) setSugestao(s) })
      .catch((err) => { if (ativo) setSugestao(null); console.warn('suggest', mensagemDeErro(err)) })
      .finally(() => { if (ativo) setCarregandoSugestao(false) })
    return () => { ativo = false }
  }, [acoes, isAITurn, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Análise ao vivo: previsão explicada a cada passo e a cada troca de rota ──
  useEffect(() => {
    if (!meuTime) return
    const st = estadoApi()
    let ativo = true
    getPredicao({ blue: st.blue, red: st.red, order: ordemApi() })
      .then((r) => {
        setPrevisoes(prev => ({ ...prev, [chave]: r.p_blue }))
        if (ativo) setPredicao({ ...r, chave })
      })
      .catch((err) => { if (ativo) setErro(t(`Could not analyse the draft: ${mensagemDeErro(err)}`, `Não deu para analisar o draft: ${mensagemDeErro(err)}`)) })
    return () => { ativo = false }
  }, [chave, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const usarSugestao = (s) => {
    const campeao = findChampion(s.champion)
    if (!campeao || bloqueados.some(c => c.id === campeao.id)) return
    const rota = currentPhase === 'pick' && s.role ? { value: s.role, label: ROLE_LABELS[s.role] } : null
    confirmarPasso(campeao, rota)
  }

  const tentarNovamente = () => {
    setErro(null)
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const avisoDeErro = erro && (
    <Box display="flex" flexDirection="column" alignItems="center" my={5} p={5}
      style={{ backgroundColor: 'rgba(160, 0, 0, 0.8)', borderRadius: 8 }}>
      <Text fontSize={16} color="textColor" mb={3}>{erro}</Text>
      <Button height={35} onClick={tentarNovamente}>{t('Try again', 'Tentar de novo')}</Button>
    </Box>
  )

  // Aba efetiva: sem sugestões depois do fim do draft, sem scouting sem time adversário
  const temScout = !!lados[aiSide]?.team
  const abaAtiva = (aba === 'sugestoes' && isDraftComplete) || (aba === 'scout' && !temScout) ? 'analise' : aba

  return (
    <Pagina>

      {/* Phase / turn banner + previsão sempre visível */}
      <Cabecalho>
        <Box display="flex" justifyContent="center" alignItems="center" mb={4} style={{ gap: 12 }}>
          <Text fontWeight={3} fontSize={20} color="textColor">
            {getPhaseLabel(step, t)}
          </Text>
          {!isDraftComplete && (
            <Text fontSize={14} color="textColor" style={{ opacity: 0.75 }}>
              {t(`step ${step + 1} of 20`, `passo ${step + 1} de 20`)} · {currentTeam === meuTime ? t('your turn', 'sua vez') : adversarioAutomatico ? t('opponent thinking…', 'adversário pensando…') : t('opponent paused: pick for them', 'adversário pausado: escolha por ele')}
            </Text>
          )}
          {isDraftComplete && (
            <Button height={30} onClick={() => history.push('/')}>{t('New draft', 'Novo draft')}</Button>
          )}
        </Box>
        <WinBar dados={predicaoAtual || predicao} meuLado={userSide} />
      </Cabecalho>

      {avisoDeErro}

      <Box mb={5}>
        <DraftTimeline
          sequencia={DRAFT_SEQUENCE}
          acoes={acoes}
          fantasmas={podeRefazer ? linhaRefazer.acoes.slice(acoes.length) : []}
          nomes={{ BLUE: temNome('blue') ? nomeDoTime('blue') : t('Blue', 'Azul'), RED: temNome('red') ? nomeDoTime('red') : t('Red', 'Vermelho') }}
          onIrPara={irPara}
          onDesfazer={desfazer}
          onRefazer={refazer}
          podeRefazer={podeRefazer}
        />
      </Box>

      {!isDraftComplete && isAITurn && !adversarioAutomatico && (
        <Box mb={5}>
          <Panel style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>
              {t("Opponent's turn. The opponent is paused because you went back: choose their champion below to test a different line, or let the model decide.",
                'Vez do adversário. Ele está pausado porque você voltou: escolha o campeão dele abaixo para testar outra linha, ou deixe o modelo decidir.')}
            </span>
            <SmallButton onClick={chamarIA} disabled={loading || solicitacaoPendente}>{t('Let the model choose this one', 'Deixar o modelo escolher este')}</SmallButton>
            <SmallButton primary onClick={() => setAdversarioAutomatico(true)}>{t('Resume automatic opponent', 'Voltar ao adversário automático')}</SmallButton>
          </Panel>
        </Box>
      )}

      <Grade>

        {/* ── Blue side: bans + picks ── */}
        <ColunaTime lado="blue">
          <Box flexDirection="column">
            {cabecalhoLado('blue')}
            <LinhaBans>
              {blueBans.map((campeao, i) => (
                <CampeaoBanido key={i} compacto ativo={currentBlueBanSlot === i} campeao={campeao} />
              ))}
            </LinhaBans>
            {bluePicks.map((invocador, i) => (
              <CardBlueSide
                key={i}
                numero={i + 1}
                invocador={invocador || { campeao: null, rota: null }}
                ativo={currentBluePickSlot === i}
                jogador={jogadorDoPick('blue', i, invocador)}
              >
                {meuTime === 'BLUE' && invocador?.campeao && (
                  <RoleSelect
                    style={{ marginTop: 6 }}
                    value={userRoles[i] || ''}
                    onChange={(e) => dispatch({ type: 'SET_ROLE', slot: i, role: e.target.value || null })}
                  >
                    <option value="">{t('Role…', 'Rota…')}</option>
                    {ROLE_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value} disabled={userRoles.includes(value) && userRoles[i] !== value}>
                        {t(...label)}
                      </option>
                    ))}
                  </RoleSelect>
                )}
              </CardBlueSide>
            ))}
          </Box>
        </ColunaTime>

        {/* ── Center: champion picker ── */}
        <Centro>
          <PicksBans
            preencher
            bloqueados={bloqueados}
            loading={loading}
            selecaoAtiva={!isDraftComplete && (!isAITurn || !adversarioAutomatico)}
            onSelectCampeao={() => {}}
            onConfirm={(champion) => confirmarPasso(champion)}
          />

          {fearlessChampions.length > 0 && (
            <FaixaFearless>
              <span style={{ opacity: 0.75 }}>{t('Fearless (unavailable):', 'Fearless (indisponíveis):')}</span>
              {fearlessChampions.map((campeao) => (
                <CampeaoBanido key={campeao.id} compacto campeao={campeao} />
              ))}
            </FaixaFearless>
          )}
        </Centro>

        {/* ── Red side: bans + picks ── */}
        <ColunaTime lado="red">
          <Box flexDirection="column">
            {cabecalhoLado('red')}
            <LinhaBans style={{ justifyContent: 'flex-end' }}>
              {redBans.map((campeao, i) => (
                <CampeaoBanido key={i} compacto ativo={currentRedBanSlot === i} campeao={campeao} />
              ))}
            </LinhaBans>
            {redPicks.map((invocador, i) => (
              <CardRedSide
                key={i}
                numero={i + 1}
                invocador={invocador || { campeao: null, rota: null }}
                ativo={currentRedPickSlot === i}
                jogador={jogadorDoPick('red', i, invocador)}
              >
                {meuTime === 'RED' && invocador?.campeao && (
                  <RoleSelect
                    style={{ marginTop: 6 }}
                    value={userRoles[i] || ''}
                    onChange={(e) => dispatch({ type: 'SET_ROLE', slot: i, role: e.target.value || null })}
                  >
                    <option value="">{t('Role…', 'Rota…')}</option>
                    {ROLE_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value} disabled={userRoles.includes(value) && userRoles[i] !== value}>
                        {t(...label)}
                      </option>
                    ))}
                  </RoleSelect>
                )}
              </CardRedSide>
            ))}
          </Box>
        </ColunaTime>

        {/* ── Painel lateral: sugestões, análise e preparação em abas ── */}
        <Lateral>
          <Tabs role="tablist">
            {!isDraftComplete && (
              <Tab role="tab" ativo={abaAtiva === 'sugestoes'} onClick={() => setAba('sugestoes')}>{t('Suggestions', 'Sugestões')}</Tab>
            )}
            <Tab role="tab" ativo={abaAtiva === 'analise'} onClick={() => setAba('analise')}>
              {isDraftComplete ? t('Prediction', 'Previsão') : t('Analysis', 'Análise')}
            </Tab>
            {temScout && (
              <Tab role="tab" ativo={abaAtiva === 'scout'} onClick={() => setAba('scout')}>{t('Opponent scouting', 'Scouting do adversário')}</Tab>
            )}
          </Tabs>
          <ConteudoLateral>
            {/* Comparação "what if" fica visível em qualquer aba enquanto as linhas divergem */}
            {linhasDivergem && (
              <Box mb={8}>
                <ComparacaoDeLinhas
                  salva={{ acoes: referencia.acoes, pBlue: previsoes[chaveDoEstado(referencia.acoes, referencia.userRoles)] }}
                  atual={{ acoes, pBlue: previsoes[chave] }}
                  divergencia={divergencia}
                  meuTime={meuTime}
                  onTrocar={trocarLinha}
                />
              </Box>
            )}
            {abaAtiva === 'sugestoes' && (
              isAITurn ? (
                <Panel>
                  <PanelTitle>{t('Suggestions', 'Sugestões')}</PanelTitle>
                  <Muted>
                    {adversarioAutomatico
                      ? t('The opponent is choosing. Suggestions come back on your turn.', 'O adversário está escolhendo. As sugestões voltam na sua vez.')
                      : t("Opponent's turn (paused). Choose their champion in the list; suggestions come back on your turn.", 'Vez do adversário (pausado). Escolha o campeão dele na lista; as sugestões voltam na sua vez.')}
                  </Muted>
                </Panel>
              ) : (
                <Advisor dados={sugestao} carregando={carregandoSugestao} onUsar={usarSugestao} desabilitado={loading} />
              )
            )}
            {abaAtiva === 'analise' && (
              <Analysis dados={predicaoAtual || predicao} final={isDraftComplete} meuLado={userSide} />
            )}
            {abaAtiva === 'scout' && (
              <Scout team={lados[aiSide].team} opponent={lados[userSide]?.team} players={lados[aiSide].players} />
            )}
          </ConteudoLateral>
        </Lateral>

      </Grade>

    </Pagina>
  )
})
