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
import { Panel, PanelTitle, Muted, SmallButton, Tabs, Tab, pp, pts } from 'components/Panel'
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

// Compara as opções testadas para a ação da vez (prévia), do ponto de vista do usuário.
// pBase: chance antes da ação; pDe(op): chance com aquela opção (undefined enquanto a API responde).
const ComparacaoDeOpcoes = ({ opcoes, previa, rotulo, ehBan, pBase, pDe, sugestoes, meuTime, vezDoAdversario, onEscolher, onConfirmar, onLimpar, desabilitado }) => {
  const t = useT()
  const minha = (pBlue) => (pBlue == null ? null : meuTime === 'BLUE' ? pBlue : 1 - pBlue)
  const pct = (p) => (p == null ? '…' : `${(Math.round(p * 1000) / 10).toLocaleString(getLang() === 'pt' ? 'pt-BR' : 'en-US')}%`)
  const base = minha(pBase)
  const linhas = opcoes.map((op) => {
    const p = minha(pDe(op))
    return { op, p, delta: p != null && base != null ? (p - base) * 100 : null }
  })
  const melhor = linhas.reduce((m, l) => (l.p != null && (m == null || l.p > m) ? l.p : m), null)
  const dadosBan = (nome) => sugestoes?.goal === 'ban' ? (sugestoes.top3 || []).find((s) => s.champion === nome) : null

  return (
    <Panel>
      <div style={{ fontWeight: 'bold', fontSize: 15, marginBottom: 4, color: '#ffe14d' }}>
        {t(`Preview: ${rotulo}`, `Prévia: ${rotulo}`)}
      </div>
      <Muted style={{ marginBottom: 6 }}>
        {vezDoAdversario
          ? t('Testing the opponent\'s choice. Click another champion to compare; nothing counts until you confirm.', 'Testando a escolha do adversário. Clique em outro campeão para comparar; nada vale até você confirmar.')
          : t('Click other champions to compare. Nothing counts until you confirm.', 'Clique em outros campeões para comparar. Nada vale até você confirmar.')}
      </Muted>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, opacity: 0.8, marginBottom: 2 }}>
        <span>{t('Your win chance before this action', 'Sua chance de vitória antes desta ação')}</span>
        <b>{pct(base)}</b>
      </div>
      {linhas.map(({ op, p, delta }) => {
        const ativa = previa?.champion?.id === op.champion.id
        const b = ehBan ? dadosBan(op.champion.name) : null
        return (
          <button
            key={op.champion.id}
            type="button"
            onClick={() => onEscolher(op)}
            style={{
              display: 'grid', gridTemplateColumns: '28px 1fr auto auto', alignItems: 'center', columnGap: 8,
              width: '100%', marginTop: 4, padding: '4px 6px', cursor: 'pointer', textAlign: 'left', color: 'white',
              background: ativa ? 'rgba(255, 225, 77, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${ativa ? '#ffe14d' : 'rgba(255,255,255,0.15)'}`, borderRadius: 6, font: 'inherit',
            }}
          >
            <span style={{ width: 28, height: 28, borderRadius: 4, backgroundSize: 'cover', backgroundImage: `url(https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${op.champion.alias}.png)` }} />
            <span>
              <b>{op.champion.name}</b>
              {op.rota && <Muted as="span"> · {t(...(ROLE_OPTIONS.find((r) => r.value === op.rota.value)?.label || [op.rota.label, op.rota.label]))}</Muted>}
              {ehBan && b && <Muted>{t(`${Math.round(b.pick_probability * 100)}% chance they pick it next · takes ~${pts(b.avoided_pp)} points from them`, `${Math.round(b.pick_probability * 100)}% de chance de escolherem em seguida · tira uns ${pts(b.avoided_pp)} pontos deles`)}</Muted>}
              {p != null && p === melhor && linhas.length > 1 && !ehBan && !vezDoAdversario && <Muted as="span" style={{ color: '#6fdc6f' }}> · {t('best so far', 'melhor até agora')}</Muted>}
            </span>
            <b>{pct(p)}</b>
            <b style={{ minWidth: 70, textAlign: 'right', color: delta == null ? 'white' : delta > 0.05 ? '#6fdc6f' : delta < -0.05 ? '#ff7a4d' : 'white' }}>{delta == null ? '' : pp(delta)}</b>
          </button>
        )
      })}
      {ehBan && (
        <Muted style={{ marginTop: 6 }}>
          {t('A ban does not change the win chance by itself (the model reads picks). For bans, compare how likely they are to take the champion and what it would be worth to them; the Analysis tab updates with each preview.',
            'Um ban não muda a chance de vitória sozinho (o modelo lê os picks). Nos bans, compare a chance de eles pegarem o campeão e quanto ele valeria para eles; a aba Análise acompanha cada prévia.')}
        </Muted>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <SmallButton primary disabled={!previa || desabilitado} onClick={onConfirmar} style={{ padding: '6px 14px', fontWeight: 'bold' }}>
          {previa ? (ehBan ? t(`Confirm ban: ${previa.champion.name}`, `Confirmar ban: ${previa.champion.name}`) : t(`Confirm pick: ${previa.champion.name}`, `Confirmar pick: ${previa.champion.name}`)) : t('Choose an option', 'Escolha uma opção')}
        </SmallButton>
        <SmallButton onClick={onLimpar}>{t('Clear comparison', 'Limpar comparação')}</SmallButton>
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
  // Prévia da ação da vez: o campeão clicado entra no draft só para a análise (barra de vitória,
  // aba Análise) até o usuário confirmar. `opcoes` guarda o que já foi testado nesta vez, para comparar.
  const [previa, setPrevia] = useState(null) // { champion, rota }
  const [opcoes, setOpcoes] = useState([])   // [{ champion, rota }]
  // Respostas do /predict por estado (inclui as prévias), para trocar de opção sem esperar a API
  const cachePredicao = useRef({})

  const { acoes, userRoles, refazer: linhaRefazer, referencia } = estado
  const draft = useMemo(() => montarDraft(acoes, meuTime), [acoes, meuTime])
  const { step, blueBans, redBans, bluePicks, redPicks } = draft
  // Identifica o estado completo (campeões + rotas do usuário) para casar a previsão com ele
  const chave = useMemo(() => chaveDoEstado(acoes, userRoles), [acoes, userRoles])
  // Estado com a prévia aplicada (igual ao real quando não há prévia)
  const { acoesVista, rolesVista } = useMemo(() => {
    if (!previa || acoes.length >= 20) return { acoesVista: acoes, rolesVista: userRoles }
    const lista = [...acoes, { champion: previa.champion, rota: previa.rota }]
    const { phase, team } = DRAFT_SEQUENCE[acoes.length]
    let roles = userRoles
    if (phase === 'pick' && team === meuTime && previa.rota) {
      const slot = picksDoUsuarioAte(acoes.length, meuTime)
      if (!userRoles.includes(previa.rota.value)) { roles = [...userRoles]; roles[slot] = previa.rota.value }
    }
    return { acoesVista: lista, rolesVista: roles }
  }, [acoes, userRoles, previa, meuTime])
  const vista = useMemo(() => montarDraft(acoesVista, meuTime), [acoesVista, meuTime])
  const chaveVista = useMemo(() => chaveDoEstado(acoesVista, rolesVista), [acoesVista, rolesVista])
  // Previsão (p_blue) de cada estado já analisado, para comparar linhas
  const [previsoes, setPrevisoes] = useState({})
  const predicaoAtual = predicao && predicao.chave === chaveVista ? predicao : null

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
  const estadoApiDe = useCallback((d, roles) => {
    const picksDo = (picks, ehUsuario) => picks
      .map((p, i) => p && { champion: p.campeao.name, role: ehUsuario ? (roles[i] || null) : (p.rota?.value || null) })
      .filter(Boolean)
    return {
      blue: { ...lados.blue, picks: picksDo(d.bluePicks, meuTime === 'BLUE') },
      red:  { ...lados.red,  picks: picksDo(d.redPicks,  meuTime === 'RED') },
      bans: [...d.blueBans, ...d.redBans].filter(Boolean).map(c => c.name),
      fearless: fearlessChampions.map(c => c.name),
    }
  }, [lados, meuTime, fearlessChampions])
  const estadoApi = useCallback(() => estadoApiDe(draft, userRoles), [estadoApiDe, draft, userRoles])

  // Ordem do draft para a leitura em texto (quem escolheu às cegas, quem respondeu, pares expostos)
  const ordemApiDe = useCallback((lista, roles) => lista.map((a, i) => {
    const { phase, team } = DRAFT_SEQUENCE[i]
    let role = null
    if (phase === 'pick') {
      if (team === meuTime) role = roles[(team === 'BLUE' ? BLUE_PICK_STEPS : RED_PICK_STEPS).indexOf(i)] || null
      else role = a.rota?.value || null
    }
    return { side: team === 'BLUE' ? 'blue' : 'red', kind: phase, champion: a.champion.name, role }
  }), [meuTime])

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

  // ── Prévia: clicar testa, confirmar grava. Qualquer mudança no draft real descarta a prévia ──
  useEffect(() => { setPrevia(null); setOpcoes([]) }, [acoes])

  const testarCampeao = useCallback((champion, rota = null) => {
    if (step >= 20 || loading) return
    const op = { champion, rota: DRAFT_SEQUENCE[step].phase === 'pick' ? rota : null }
    setPrevia(op)
    setOpcoes(prev => {
      const i = prev.findIndex(o => o.champion.id === champion.id)
      if (i < 0) return [...prev, op]
      const novo = [...prev]; novo[i] = op; return novo
    })
  }, [step, loading])

  const confirmarPrevia = useCallback(() => {
    if (previa) confirmarPasso(previa.champion, previa.rota)
  }, [previa, confirmarPasso])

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
    const chaveCache = `${lang}#${chaveVista}`
    const emCache = cachePredicao.current[chaveCache]
    if (emCache) { setPredicao({ ...emCache, chave: chaveVista }); return }
    const st = estadoApiDe(vista, rolesVista)
    let ativo = true
    getPredicao({ blue: st.blue, red: st.red, order: ordemApiDe(acoesVista, rolesVista) })
      .then((r) => {
        cachePredicao.current[chaveCache] = r
        setPrevisoes(prev => ({ ...prev, [chaveVista]: r.p_blue }))
        if (ativo) setPredicao({ ...r, chave: chaveVista })
      })
      .catch((err) => { if (ativo) setErro(t(`Could not analyse the draft: ${mensagemDeErro(err)}`, `Não deu para analisar o draft: ${mensagemDeErro(err)}`)) })
    return () => { ativo = false }
  }, [chaveVista, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const usarSugestao = (s) => {
    const campeao = findChampion(s.champion)
    if (!campeao || bloqueados.some(c => c.id === campeao.id)) return
    const rota = currentPhase === 'pick' && s.role ? { value: s.role, label: ROLE_LABELS[s.role] } : null
    testarCampeao(campeao, rota)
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

  const podeEscolher = !isDraftComplete && (!isAITurn || !adversarioAutomatico)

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
        <WinBar dados={predicaoAtual || predicao} meuLado={userSide} previa={previa ? `${previa.champion.name}` : null} />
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
              {vista.blueBans.map((campeao, i) => (
                <CampeaoBanido key={i} compacto ativo={currentBlueBanSlot === i} previa={currentBlueBanSlot === i && !!campeao} campeao={campeao} />
              ))}
            </LinhaBans>
            {vista.bluePicks.map((invocador, i) => (
              <CardBlueSide
                key={i}
                numero={i + 1}
                invocador={invocador || { campeao: null, rota: null }}
                ativo={currentBluePickSlot === i}
                previa={currentBluePickSlot === i && !!invocador?.campeao}
                jogador={jogadorDoPick('blue', i, invocador)}
              >
                {meuTime === 'BLUE' && invocador?.campeao && currentBluePickSlot !== i && (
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
            selecaoAtiva={podeEscolher}
            campeaoSelecionado={previa?.champion || null}
            onSelectCampeao={(campeao) => { if (podeEscolher) testarCampeao(campeao) }}
            onConfirm={confirmarPrevia}
            rotuloConfirmar={(c) => c
              ? (currentPhase === 'ban' ? t(`Confirm ban: ${c.name}`, `Confirmar ban: ${c.name}`) : t(`Confirm pick: ${c.name}`, `Confirmar pick: ${c.name}`))
              : (currentPhase === 'ban' ? t('Confirm ban', 'Confirmar ban') : t('Confirm pick', 'Confirmar pick'))}
            dicaSemSelecao={t('Click a champion to preview it; compare as many as you like before confirming.', 'Clique num campeão para ver a prévia; compare quantos quiser antes de confirmar.')}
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
              {vista.redBans.map((campeao, i) => (
                <CampeaoBanido key={i} compacto ativo={currentRedBanSlot === i} previa={currentRedBanSlot === i && !!campeao} campeao={campeao} />
              ))}
            </LinhaBans>
            {vista.redPicks.map((invocador, i) => (
              <CardRedSide
                key={i}
                numero={i + 1}
                invocador={invocador || { campeao: null, rota: null }}
                ativo={currentRedPickSlot === i}
                previa={currentRedPickSlot === i && !!invocador?.campeao}
                jogador={jogadorDoPick('red', i, invocador)}
              >
                {meuTime === 'RED' && invocador?.campeao && currentRedPickSlot !== i && (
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
            {/* Prévia da ação da vez: opções testadas lado a lado, antes de confirmar */}
            {podeEscolher && opcoes.length > 0 && (
              <Box mb={8}>
                <ComparacaoDeOpcoes
                  opcoes={opcoes}
                  previa={previa}
                  rotulo={rotuloDaAcao(step, t)}
                  ehBan={currentPhase === 'ban'}
                  pBase={previsoes[chave]}
                  pDe={(op) => {
                    const lista = [...acoes, { champion: op.champion, rota: op.rota }]
                    let roles = userRoles
                    if (currentPhase === 'pick' && currentTeam === meuTime && op.rota && !userRoles.includes(op.rota.value)) {
                      roles = [...userRoles]; roles[picksDoUsuarioAte(step, meuTime)] = op.rota.value
                    }
                    return previsoes[chaveDoEstado(lista, roles)]
                  }}
                  sugestoes={currentTeam === meuTime ? sugestao : null}
                  meuTime={meuTime}
                  vezDoAdversario={isAITurn}
                  onEscolher={setPrevia}
                  onConfirmar={confirmarPrevia}
                  onLimpar={() => { setPrevia(null); setOpcoes([]) }}
                  desabilitado={loading}
                />
              </Box>
            )}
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
                <Advisor dados={sugestao} carregando={carregandoSugestao} onUsar={usarSugestao} desabilitado={loading} emTeste={previa?.champion?.name} />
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
