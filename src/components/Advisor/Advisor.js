import React from 'react'
import styled from 'styled-components'

import { Panel, PanelTitle, Muted, Tag, SmallButton, Details, ROLE_LABELS, pts } from 'components/Panel'
import campeoesDataset from 'database/champions.json'
import { useT, getLang } from 'i18n'

const tr = (en, pt) => (getLang() === 'pt' ? pt : en)
const d1 = (v) => Math.abs(v).toLocaleString(getLang() === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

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
    <Tag tone="warn">{tr(`${Math.round(s.outside_range_share * 100)}% of this gain is beyond real drafts`, `${Math.round(s.outside_range_share * 100)}% deste ganho passa dos drafts reais`)}</Tag>
  ) : null

const Alvos = ({ alvos }) =>
  (alvos || []).length ? (
    <span>
      {alvos.map((a) => (
        <Tag key={a.enemy} tone={a.favors === 'us' ? undefined : 'warn'}>{a.favors === 'us' ? tr('good into', 'bom contra') : tr('weak into', 'fraco contra')} {a.enemy}</Tag>
      ))}
    </span>
  ) : null

// Valor às cegas: quanto as escolhas que o adversário ainda vai fazer devem tirar deste campeão (counters).
// Informativo: no desenvolvimento, usar isso para reordenar o top-3 não aumentou a vitória.
const AsCegas = ({ b }) => {
  if (!b) return null
  if (b.label === 'safe_blind') return <Tag>{b.lane_open ? tr('safe blind', 'seguro às cegas') : tr('safe vs. their last picks', 'seguro contra os últimos picks deles')}</Tag>
  const quem = (b.lane_threats && b.lane_threats.length ? b.lane_threats : b.threats || []).slice(0, 3).join(', ')
  return (
    <Tag tone="warn">
      {b.label === 'save_for_counter' ? tr('better as a counter', 'melhor como counter') : tr('exposed', 'exposto')}: {d1(b.risk_pp)} {tr('points at risk', 'pontos em risco')}{quem ? ` (${quem})` : ''}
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
      {tr('Blind order: safe to pick now', 'Ordem às cegas: seguro escolher agora')} {agora.map((r) => ROLE_LABELS[r.role] || r.role).join(', ') || '—'}; {tr('leave for later', 'deixe para depois')}{' '}
      {guardar.map((r) => `${ROLE_LABELS[r.role] || r.role} (${d1(r.risk_pp)} ${tr('at risk', 'em risco')})`).join(', ')}
    </Muted>
  )
}

const pct = (x) => (x < 0.01 ? '<1' : Math.round(x * 100))

// Aviso de par (bot duo, jungle + mid): parceiros preferidos ainda livres e o risco de o adversário
// tirá-los antes do nosso próximo pick (modelo do adversário com o termo de par).
const Par = ({ par, campeao }) => {
  if (!par || !par.strong) return null
  const livres = par.partners.filter((p) => p.available)
  if (!livres.length) return <Muted><Tag tone="warn">{tr('pair', 'par')}</Tag> {tr(`${campeao}'s usual ${ROLE_LABELS[par.partner_role] || par.partner_role} partners are gone`, `os parceiros de ${ROLE_LABELS[par.partner_role] || par.partner_role} de ${campeao} já saíram`)}</Muted>
  const nomes = livres.slice(0, 3).map((p) => p.champion).join(', ')
  if (par.safe) {
    return <Muted><Tag tone="blue">{tr('pair', 'par')}</Tag> {tr(`Usually played with ${nomes}. You pick again right away: lock the partner next.`, `Costuma jogar com ${nomes}. Você escolhe de novo em seguida: garanta o parceiro.`)}</Muted>
  }
  const a = par.opponent_actions_before_next_pick
  const acoes = [a.bans ? `${a.bans} ban${a.bans > 1 ? 's' : ''}` : null, a.picks ? `${a.picks} pick${a.picks > 1 ? 's' : ''}` : null].filter(Boolean).join(tr(' and ', ' e '))
  const top = livres[0]
  return (
    <Muted>
      <Tag tone="warn">{tr('exposes the pair', 'expõe o par')}</Tag>{' '}
      {tr(`Usually played with ${nomes}. They get ${acoes} before your next pick: ${pct(top.risk)}% chance they take ${top.champion}`,
        `Costuma jogar com ${nomes}. Eles têm ${acoes} antes do seu próximo pick: ${pct(top.risk)}% de chance de tirarem ${top.champion}`)}
      {livres.length > 1 ? tr(`, ${pct(par.risk_lose_all)}% they take all of them`, `, ${pct(par.risk_lose_all)}% de tirarem todos`) : ''}.
      {' '}{tr(`Safer: pick the ${ROLE_LABELS[par.partner_role] || par.partner_role} first or both in the same turn.`,
        `Mais seguro: escolha o ${ROLE_LABELS[par.partner_role] || par.partner_role} antes, ou os dois no mesmo turno.`)}
    </Muted>
  )
}

// Os 3 primeiros picks (com a promessa calibrada contra a escolha típica de um profissional),
// os 3 primeiros bans (chance de o adversário escolher x ganho que daria a ele) e o plano piKL.
// `onUsar` põe a sugestão em prévia (não confirma); `emTeste` é o nome do campeão em prévia.
export const Advisor = ({ dados, carregando, onUsar, desabilitado, emTeste }) => {
  const t = useT()
  if (carregando && !dados) return <Panel><PanelTitle>{t('Suggestions', 'Sugestões')}</PanelTitle><Muted>{t('Thinking…', 'Pensando…')}</Muted></Panel>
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
      <PanelTitle>{ban ? t('Top 3 bans', 'Top 3 bans') : t('Top 3 picks', 'Top 3 picks')}</PanelTitle>
      <Muted style={{ marginBottom: 8 }}>
        {ban
          ? t('Ranked by how likely the opponent is to pick it next times how much it would help them.', 'Ordenados pela chance de o adversário escolher em seguida vezes o quanto isso o ajudaria.')
          : t('Points of win chance gained compared with what a pro team would typically pick here.', 'Pontos de chance de vitória ganhos em relação ao que um time profissional costuma escolher aqui.')}
      </Muted>
      {top.map((s, i) => (
        <Cartao key={`${s.champion}-${s.role}`} destaque={i === 0}>
          <Icone style={img(s.champion)} />
          <div>
            <div>
              <b style={{ fontSize: 15 }}>{i + 1}. {s.champion}</b>{' '}
              {ROLE_LABELS[s.role] && <Muted as="span">{ban ? t('their ', 'deles · ') : ''}{ROLE_LABELS[s.role]}{s.player ? ` · ${s.player}` : ''}</Muted>}
            </div>
            {ban ? (
              <>
                <div>
                  <Destaque>{pct(s.pick_probability)}%</Destaque> <Muted as="span">{t('chance they pick it next', 'de chance de escolherem em seguida')}</Muted>
                </div>
                <Muted>
                  {t(`Worth ${pts(s.threat_pp)} points to them if they get it · banning it takes about ${pts(s.avoided_pp)} from them on average`, `Vale ${pts(s.threat_pp)} pontos para eles se pegarem · banir tira em média uns ${pts(s.avoided_pp)} deles`)}
                </Muted>
                {s.pair_target && (
                  <Muted>
                    <Tag tone="blue">{t('breaks their pair', 'quebra o par deles')}</Tag> {t(`They picked ${s.pair_target.exposed} without its ${ROLE_LABELS[s.pair_target.role] || s.pair_target.role}; ${s.champion} is its usual partner`, `Eles escolheram ${s.pair_target.exposed} sem o ${ROLE_LABELS[s.pair_target.role] || s.pair_target.role}; ${s.champion} é o parceiro de costume`)}
                  </Muted>
                )}
              </>
            ) : (
              <>
                <div>
                  <Destaque v={s.promise_pp}>{pts(s.promise_pp)} {t('points', 'pontos')}</Destaque> <Muted as="span">{t('vs. the typical pro pick', 'contra o pick típico dos profissionais')}</Muted>
                </div>
                <Muted>
                  {t('Draft gain', 'Ganho de draft')} {pts(s.gain_pp)} ({t('champion', 'campeão')} {pts(s.champion_pp)}, counters {pts(s.counters_pp)})
                  {s.player_games !== null && s.player_games !== undefined ? ` · ${s.player ? `${s.player}: ` : ''}${s.player_games} ${t('pro games on it', 'jogos profissionais com ele')}` : ''}
                  {s.pro_probability !== undefined ? t(` · pros pick it here ${pct(s.pro_probability)}% of the time`, ` · profissionais escolhem aqui ${pct(s.pro_probability)}% das vezes`) : ''}
                </Muted>
                <Par par={s.pair} campeao={s.champion} />
              </>
            )}
            <div>
              {s.pick_first && <Tag tone="blue">{t('pick first', 'escolha primeiro')}</Tag>}
              {s.uncertain && <Tag tone="warn">{t('jungle: uncertain', 'jungle: incerto')}</Tag>}
              {!ban && <AsCegas b={s.blind} />}
              {!ban && <Alvos alvos={s.counter_targets} />}
              {!ban && <Faixa s={s} />}
            </div>
          </div>
          <SmallButton primary={i === 0} disabled={desabilitado || emTeste === s.champion} onClick={() => onUsar(s)} style={{ padding: '6px 14px', fontWeight: 'bold' }}
            title={t('Shows this option on the board and in the numbers; confirm below', 'Mostra esta opção no draft e nos números; confirme abaixo')}>
            {emTeste === s.champion ? t('Previewing', 'Em prévia') : t('Preview', 'Testar')}
          </SmallButton>
        </Cartao>
      ))}

      {!ban && dados.typical_pick && (
        <Muted>{t('Most likely pro pick here:', 'Pick profissional mais provável aqui:')} {dados.typical_pick.champion} ({Math.round(dados.typical_pick.probability * 100)}%)</Muted>
      )}
      {!ban && <OrdemAsCegas ordem={dados.blind_order} />}

      {!ban && plano && plano.method === 'piKL' && (
        <div style={{ marginTop: 8 }}>
          <b>{t('Draft plan', 'Plano de draft')}</b>{' '}
          <Muted as="span">
            {t('next:', 'próximo:')} {plano.next.champion} ({ROLE_LABELS[plano.next.role] || plano.next.role}) · {t('expected', 'esperado')} {pts(plano.expected_pp)} {t('points', 'pontos')}
            {' '}{t(`(the model alone says ${pts(plano.promised_pp)}) over a typical pro continuation`, `(só o modelo diz ${pts(plano.promised_pp)}) sobre uma continuação típica dos profissionais`)}
          </Muted>
          <div>{plano.picks.map((p) => <Tag key={p.role} tone={p.next ? 'warn' : undefined}>{ROLE_LABELS[p.role]}: {p.champion}</Tag>)}</div>
        </div>
      )}
      {!ban && plano && plano.method !== 'piKL' && plano.picks && plano.picks.length > 1 && (
        <div style={{ marginTop: 8 }}>
          <b>{t('Composition idea', 'Ideia de composição')}</b> <Muted as="span">{t(`(${pts(plano.gain_pp)} points if they picked nothing else)`, `(${pts(plano.gain_pp)} pontos se eles não escolhessem mais nada)`)}</Muted>
          <div>{plano.picks.map((p) => <Tag key={p.role}>{ROLE_LABELS[p.role]}: {p.champion}</Tag>)}</div>
        </div>
      )}
      <Details>
        <summary>{t('How to read this, and how reliable it is', 'Como ler isto e quanto confiar')}</summary>
        <Muted style={{ marginTop: 4 }}>{dados.note}</Muted>
        {Object.values(dados.validation || {}).map((t, i) => <Muted key={i} style={{ marginTop: 4 }}>{t}</Muted>)}
      </Details>
    </Panel>
  )
}
