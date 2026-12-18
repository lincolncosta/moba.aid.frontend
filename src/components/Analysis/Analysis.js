import React from 'react'

import { Panel, PanelTitle, Muted, Tag, SectionTitle, Details, COR, ROLE_LABELS } from 'components/Panel'
import { Versus, VersusHeader } from 'components/Versus'

const ROTA_CURTA = { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Sup' }

// Explicação da previsão do modelo base: lado + força (times, jogadores) + draft (campeões, counters),
// em pontos de chance de vitória (valores de Shapley; somam a previsão). Cada linha mostra o valor
// na coluna do time favorecido, com uma barra que cresce do centro para esse lado.
export const Analysis = ({ dados, final, meuLado }) => {
  if (!dados) return <Panel><PanelTitle>Analysis</PanelTitle><Muted>Loading…</Muted></Panel>
  const { blocks, summary, reference } = dados
  const b = Object.fromEntries(blocks.map((x) => [x.block, x.pp_blue]))
  const comp = dados.composition || {}
  const nome = (lado) => dados.teams?.[lado]?.name || (lado === 'blue' ? 'Blue side' : 'Red side')
  const rotulo = (lado) => `${nome(lado)}${meuLado === lado ? ' (you)' : ''}`

  // Uma escala só para todas as barras de chance de vitória: dá para comparar
  // o peso do draft com o peso da força dos times só de olhar.
  const escala = Math.max(
    10,
    ...[summary.side_pp, summary.strength_pp, summary.draft_pp, b.times, b.jogadores, b.campeoes, b.counters,
      ...dados.players.map((p) => p.pp_blue), ...dados.draft_lanes.map((l) => l.pp_blue)].map((x) => Math.abs(x || 0))
  )
  const escalaOuro = Math.max(300, ...dados.lanes.lanes.map((l) => Math.abs(l.gold_diff_15 || 0)))
  // PAR: só as rotas com os dois campeões e amostra suficiente (status vem da API)
  const parRotas = (dados.par?.lanes || []).filter((l) => l.status !== 'unavailable')
  const escalaPar = Math.max(300, ...parRotas.map((l) => Math.abs(l.margin15 || 0)))
  // Condição de vitória do time (bloco par.team da API): quanto ouro dá para perder e ainda ser 50%
  const time = dados.par?.team
  const refAzul = Math.round(reference.p_blue * 100)
  const azul = Math.round(dados.p_blue * 100)
  const confrontos = (lado) => dados.counters.filter((c) => c.favors === lado)

  return (
    <Panel>
      <PanelTitle>{final ? 'Prediction' : 'Live analysis'}: why {azul}–{100 - azul}</PanelTitle>
      <Muted>
        Each row shows how many points of win chance a factor gives, placed on the side of the team it favours.
        With identical teams and drafts the blue side starts at {refAzul}–{100 - refAzul}.
      </Muted>

      <div style={{ marginTop: 10 }}>
        <VersusHeader blue={rotulo('blue')} red={rotulo('red')} unidade="points" />
        <Versus rotulo="Side advantage" v={summary.side_pp} escala={escala} forte />
        <Versus rotulo="Team strength" v={summary.strength_pp} escala={escala} forte />
        <Versus rotulo="Teams" v={b.times} escala={escala} recuo />
        <Versus rotulo="Players" v={b.jogadores} escala={escala} recuo />
        <Versus rotulo="Draft" v={summary.draft_pp} escala={escala} forte />
        <Versus rotulo="Champions" v={b.campeoes} escala={escala} recuo />
        <Versus rotulo="Counters" v={b.counters} escala={escala} recuo />
      </div>
      {!dados.draft_in_range && (
        <div style={{ marginTop: 4 }}><Tag tone="warn">Draft edge beyond 95% of real drafts: the model is extrapolating</Tag></div>
      )}

      {time && time.status !== 'unavailable' && (
        <div style={{ marginTop: 12, padding: 8, border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: 6 }}>
          <SectionTitle style={{ marginTop: 0 }}>
            Win condition {time.status === 'exploratory' && <Tag>few games</Tag>}
          </SectionTitle>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{time.headline}</div>
          <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
            {time.sentences.map((t) => <li key={t} style={{ marginBottom: 3 }}>{t}</li>)}
          </ul>
          <Muted>{nome('blue')} win chance at 15 min, by {nome('blue')}'s team gold lead</Muted>
          <div style={{ display: 'flex', gap: 2, marginTop: 3, fontSize: 11, textAlign: 'center' }}>
            {time.curve15.map((c) => {
              const pAzul = Math.round(c.p_blue * 100)
              return (
                <div key={c.gold} style={{ flex: 1, padding: '2px 0', borderRadius: 3,
                  background: pAzul >= 50 ? 'rgba(74, 168, 255, 0.18)' : 'rgba(255, 122, 77, 0.18)' }}>
                  <div style={{ opacity: 0.7 }}>{c.gold === 0 ? 'even' : `${c.gold > 0 ? '+' : '−'}${Math.abs(c.gold) / 1000}k`}</div>
                  <div style={{ fontWeight: 'bold', color: COR[pAzul >= 50 ? 'blue' : 'red'] }}>{pAzul}%</div>
                </div>
              )
            })}
          </div>
          <Muted style={{ marginTop: 4 }}>{time.note}</Muted>
        </div>
      )}

      <SectionTitle>Players, lane by lane</SectionTitle>
      {dados.players.map((p) => (
        <Versus key={p.role} rotulo={ROTA_CURTA[p.role]} esquerda={p.blue} direita={p.red} v={p.pp_blue} escala={escala} />
      ))}

      <SectionTitle>Champions, lane by lane</SectionTitle>
      {dados.draft_lanes.map((l) => (
        <Versus key={l.role} rotulo={ROTA_CURTA[l.role]} esquerda={l.blue} direita={l.red} v={l.pp_blue} escala={escala} />
      ))}
      {dados.draft_lanes.some((l) => l.uncertain && (l.blue || l.red)) && (
        <Muted>Jungle champion values are uncertain: few comparable games.</Muted>
      )}

      {dados.counters.length > 0 && (
        <>
          <SectionTitle>Strongest matchups <Muted as="span" style={{ fontWeight: 'normal' }}>(ordering only)</Muted></SectionTitle>
          {['blue', 'red'].map((lado) => confrontos(lado).length > 0 && (
            <div key={lado}>
              <span style={{ color: COR[lado], fontWeight: 'bold' }}>{nome(lado)}:</span>{' '}
              {confrontos(lado).map((c) => (
                <Tag key={`${c.blue}-${c.red}`} tone={lado}>
                  {lado === 'blue' ? `${c.blue} beats ${c.red}` : `${c.red} beats ${c.blue}`}
                </Tag>
              ))}
            </div>
          ))}
        </>
      )}

      <Details open={!!dados.par?.sentences?.length}>
        <summary>Lane gold and PAR <Muted as="span" style={{ fontWeight: 'normal' }}>(gold, not win chance)</Muted></summary>
        <div style={{ marginTop: 6 }}>
          <VersusHeader blue={nome('blue')} red={nome('red')} unidade="gold" />
          {dados.lanes.lanes.map((l) => (
            <Versus key={l.role} rotulo={ROTA_CURTA[l.role]} esquerda={dados.draft_lanes.find((d) => d.role === l.role)?.blue}
              direita={dados.draft_lanes.find((d) => d.role === l.role)?.red} v={l.gold_diff_15} escala={escalaOuro} casas={0} />
          ))}
          <Muted>Expected gold lead at 15 min. Typical error per lane: ±{dados.lanes.lanes[0]?.typical_error} gold, so small leads mean an even lane.</Muted>
          {dados.lanes.solo_queue && <Muted style={{ marginTop: 4 }}>{dados.lanes.solo_queue.note}</Muted>}
          {parRotas.length > 0 && (
            <>
              <SectionTitle>Past the bar for an even game (PAR)</SectionTitle>
              <Muted>
                PAR is the gold lead a champion needs in its lane for a 50% game with the rest of the map even.
                Each row is the expected gold minus the gold the matchup needs at 15 min, on the side it favours.
              </Muted>
              <VersusHeader blue={nome('blue')} red={nome('red')} unidade="gold" />
              {parRotas.map((l) => (
                <Versus key={l.role} rotulo={ROTA_CURTA[l.role]} esquerda={l.blue} direita={l.red} v={l.margin15}
                  escala={escalaPar} casas={0}>{l.status === 'exploratory' && <Tag>few games</Tag>}</Versus>
              ))}
              <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                {dados.par.sentences.map((t) => <li key={t} style={{ marginBottom: 4 }}>{t}</li>)}
              </ul>
              {dados.par.plan.map((t) => <div key={t} style={{ marginTop: 4, fontWeight: 'bold' }}>{t}</div>)}
              <Muted style={{ marginTop: 6 }}>
                {dados.par.gold_note} Estimated from {dados.par.source.games_15.toLocaleString('en-US')} pro games
                ({dados.par.source.years[0]}–{dados.par.source.years[dados.par.source.years.length - 1]}). Descriptive: it does not change the win prediction.
              </Muted>
            </>
          )}
        </div>
      </Details>

      {(comp.blue || comp.red) && (
        <Details>
          <summary>Composition profile</summary>
          {['blue', 'red'].map((s) => comp[s] && (
            <div key={s} style={{ marginTop: 6 }}>
              <span style={{ color: COR[s], fontWeight: 'bold' }}>{nome(s)}:</span>{' '}
              {comp[s].complete
                ? `damage concentration at percentile ${comp[s].damage_concentration_pct}, frontline at percentile ${comp[s].frontline_pct} of real pro compositions`
                : 'shown when all five champions are picked'}
              {comp[s].tags.map((t) => <Tag key={t}>{t}</Tag>)}
              <div>
                {comp[s].roles.filter((r) => r.champion && r.player_games_on_champion !== null).map((r) => (
                  <Tag key={r.role} title={ROLE_LABELS[r.role]}>{r.champion}: {r.player_games_on_champion} pro games</Tag>
                ))}
              </div>
            </div>
          ))}
          <Muted style={{ marginTop: 4 }}>{(comp.blue || comp.red).note}</Muted>
        </Details>
      )}

      {dados.notes.length > 0 && <Muted style={{ marginTop: 10 }}>{dados.notes.join(' ')}</Muted>}
    </Panel>
  )
}
