import React from 'react'
import styled from 'styled-components'

import { Panel, PanelTitle, Muted, Tag, SmallButton, Details, ROLE_LABELS, pts } from 'components/Panel'
import campeoesDataset from 'database/champions.json'

const aliasDe = (nome) => (campeoesDataset.find((c) => c.name === nome) || campeoesDataset.find((c) => c.alias === nome))?.alias

const Cartao = styled.div`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  column-gap: 10px;
  align-items: start;
  padding: 8px;
  margin-bottom: 8px;
  border-radius: 6px;
  background: ${({ destaque }) => (destaque ? 'rgba(255, 225, 77, 0.1)' : 'rgba(255, 255, 255, 0.05)')};
  border: 1px solid ${({ destaque }) => (destaque ? 'rgba(255, 225, 77, 0.45)' : 'rgba(255, 255, 255, 0.1)')};
`

const Icone = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 6px;
  background-color: rgba(255, 255, 255, 0.08);
  background-size: cover;
  background-position: center;
`

const Destaque = styled.span`
  font-size: 15px;
  font-weight: bold;
  color: ${({ v }) => (v < 0 ? '#ffb199' : '#8be28b')};
`

const Faixa = ({ s }) =>
  s.outside_range_share > 0.05 ? (
    <Tag tone="warn">{Math.round(s.outside_range_share * 100)}% of this gain is beyond real drafts</Tag>
  ) : null

const Alvos = ({ alvos }) =>
  (alvos || []).length ? (
    <span>
      {alvos.map((a) => (
        <Tag key={a.enemy} tone={a.favors === 'us' ? undefined : 'warn'}>{a.favors === 'us' ? 'good into' : 'weak into'} {a.enemy}</Tag>
      ))}
    </span>
  ) : null

// Valor às cegas: quanto as escolhas que o adversário ainda vai fazer devem tirar deste campeão (counters).
// Informativo: no desenvolvimento, usar isso para reordenar o top-3 não aumentou a vitória.
const AsCegas = ({ b }) => {
  if (!b) return null
  if (b.label === 'safe_blind') return <Tag>{b.lane_open ? 'safe blind' : 'safe vs. their last picks'}</Tag>
  const quem = (b.lane_threats && b.lane_threats.length ? b.lane_threats : b.threats || []).slice(0, 3).join(', ')
  return (
    <Tag tone="warn">
      {b.label === 'save_for_counter' ? 'better as a counter' : 'exposed'}: {Math.abs(b.risk_pp).toFixed(1)} points at risk{quem ? ` (${quem})` : ''}
    </Tag>
  )
}

const OrdemAsCegas = ({ ordem }) => {
  if (!ordem || !ordem.roles) return null
  const guardar = ordem.roles.filter((r) => r.advice === 'keep_for_later')
  if (!guardar.length) return null
  const agora = ordem.roles.filter((r) => r.advice === 'blind_now')
  return (
    <Muted style={{ marginTop: 4 }}>
      Blind order: safe to pick now {agora.map((r) => ROLE_LABELS[r.role] || r.role).join(', ') || '—'}; leave for later{' '}
      {guardar.map((r) => `${ROLE_LABELS[r.role] || r.role} (${Math.abs(r.risk_pp).toFixed(1)} at risk)`).join(', ')}
    </Muted>
  )
}

const pct = (x) => (x < 0.01 ? '<1' : Math.round(x * 100))

// Aviso de par (bot duo, jungle + mid): parceiros preferidos ainda livres e o risco de o adversário
// tirá-los antes do nosso próximo pick (modelo do adversário com o termo de par).
const Par = ({ par, campeao }) => {
  if (!par || !par.strong) return null
  const livres = par.partners.filter((p) => p.available)
  if (!livres.length) return <Muted><Tag tone="warn">pair</Tag> {campeao}'s usual {ROLE_LABELS[par.partner_role] || par.partner_role} partners are gone</Muted>
  const nomes = livres.slice(0, 3).map((p) => p.champion).join(', ')
  if (par.safe) {
    return <Muted><Tag tone="blue">pair</Tag> Usually played with {nomes}. You pick again right away: lock the partner next.</Muted>
  }
  const a = par.opponent_actions_before_next_pick
  const acoes = [a.bans ? `${a.bans} ban${a.bans > 1 ? 's' : ''}` : null, a.picks ? `${a.picks} pick${a.picks > 1 ? 's' : ''}` : null].filter(Boolean).join(' and ')
  const top = livres[0]
  return (
    <Muted>
      <Tag tone="warn">exposes the pair</Tag> Usually played with {nomes}. They get {acoes} before your next pick:
      {' '}{pct(top.risk)}% chance they take {top.champion}{livres.length > 1 ? `, ${pct(par.risk_lose_all)}% they take all of them` : ''}.
      {' '}Safer: pick the {ROLE_LABELS[par.partner_role] || par.partner_role} first or both in the same turn.
    </Muted>
  )
}

// Os 3 primeiros picks (com a promessa calibrada contra a escolha típica de um profissional),
// os 3 primeiros bans (chance de o adversário escolher x ganho que daria a ele) e o plano piKL.
export const Advisor = ({ dados, carregando, onUsar, desabilitado }) => {
  if (carregando && !dados) return <Panel><PanelTitle>Suggestions</PanelTitle><Muted>Thinking…</Muted></Panel>
  if (!dados) return null
  const ban = dados.goal === 'ban'
  const top = dados.top3 || [dados.suggestion]
  const plano = dados.plan
  const img = (nome) => {
    const alias = aliasDe(nome)
    return alias ? { backgroundImage: `url(https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${alias}.png)` } : undefined
  }

  return (
    <Panel>
      <PanelTitle>{ban ? 'Top 3 bans' : 'Top 3 picks'}</PanelTitle>
      <Muted style={{ marginBottom: 8 }}>
        {ban
          ? 'Ranked by how likely the opponent is to pick it next times how much it would help them.'
          : 'Points of win chance gained compared with what a pro team would typically pick here.'}
      </Muted>
      {top.map((s, i) => (
        <Cartao key={`${s.champion}-${s.role}`} destaque={i === 0}>
          <Icone style={img(s.champion)} />
          <div>
            <div>
              <b style={{ fontSize: 15 }}>{i + 1}. {s.champion}</b>{' '}
              {ROLE_LABELS[s.role] && <Muted as="span">{ban ? 'their ' : ''}{ROLE_LABELS[s.role]}{s.player ? ` · ${s.player}` : ''}</Muted>}
            </div>
            {ban ? (
              <>
                <div>
                  <Destaque>{pct(s.pick_probability)}%</Destaque> <Muted as="span">chance they pick it next</Muted>
                </div>
                <Muted>
                  Worth {pts(s.threat_pp)} points to them if they get it · banning it takes about {pts(s.avoided_pp)} from them on average
                </Muted>
                {s.pair_target && (
                  <Muted>
                    <Tag tone="blue">breaks their pair</Tag> They picked {s.pair_target.exposed} without its {ROLE_LABELS[s.pair_target.role] || s.pair_target.role}; {s.champion} is its usual partner
                  </Muted>
                )}
              </>
            ) : (
              <>
                <div>
                  <Destaque v={s.promise_pp}>{pts(s.promise_pp)} points</Destaque> <Muted as="span">vs. the typical pro pick</Muted>
                </div>
                <Muted>
                  Draft gain {pts(s.gain_pp)} (champion {pts(s.champion_pp)}, counters {pts(s.counters_pp)})
                  {s.player_games !== null && s.player_games !== undefined ? ` · ${s.player ? `${s.player}: ` : ''}${s.player_games} pro games on it` : ''}
                  {s.pro_probability !== undefined ? ` · pros pick it here ${pct(s.pro_probability)}% of the time` : ''}
                </Muted>
                <Par par={s.pair} campeao={s.champion} />
              </>
            )}
            <div>
              {s.pick_first && <Tag tone="blue">pick first</Tag>}
              {s.uncertain && <Tag tone="warn">jungle: uncertain</Tag>}
              {!ban && <AsCegas b={s.blind} />}
              {!ban && <Alvos alvos={s.counter_targets} />}
              {!ban && <Faixa s={s} />}
            </div>
          </div>
          <SmallButton primary={i === 0} disabled={desabilitado} onClick={() => onUsar(s)} style={{ padding: '6px 14px', fontWeight: 'bold' }}>
            {ban ? 'Ban' : 'Pick'}
          </SmallButton>
        </Cartao>
      ))}

      {!ban && dados.typical_pick && (
        <Muted>Most likely pro pick here: {dados.typical_pick.champion} ({Math.round(dados.typical_pick.probability * 100)}%)</Muted>
      )}
      {!ban && <OrdemAsCegas ordem={dados.blind_order} />}

      {!ban && plano && plano.method === 'piKL' && (
        <div style={{ marginTop: 8 }}>
          <b>Draft plan</b>{' '}
          <Muted as="span">
            next: {plano.next.champion} ({ROLE_LABELS[plano.next.role] || plano.next.role}) · expected {pts(plano.expected_pp)} points
            {' '}(the model alone says {pts(plano.promised_pp)}) over a typical pro continuation
          </Muted>
          <div>{plano.picks.map((p) => <Tag key={p.role} tone={p.next ? 'warn' : undefined}>{ROLE_LABELS[p.role]}: {p.champion}</Tag>)}</div>
        </div>
      )}
      {!ban && plano && plano.method !== 'piKL' && plano.picks && plano.picks.length > 1 && (
        <div style={{ marginTop: 8 }}>
          <b>Composition idea</b> <Muted as="span">({pts(plano.gain_pp)} points if they picked nothing else)</Muted>
          <div>{plano.picks.map((p) => <Tag key={p.role}>{ROLE_LABELS[p.role]}: {p.champion}</Tag>)}</div>
        </div>
      )}
      <Details>
        <summary>How to read this, and how reliable it is</summary>
        <Muted style={{ marginTop: 4 }}>{dados.note}</Muted>
        {Object.values(dados.validation || {}).map((t, i) => <Muted key={i} style={{ marginTop: 4 }}>{t}</Muted>)}
      </Details>
    </Panel>
  )
}
