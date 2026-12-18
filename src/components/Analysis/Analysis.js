import React from 'react'
import styled from 'styled-components'

import { Panel, PanelTitle, Muted, Tag, SectionTitle, Details, COR, ROLE_LABELS } from 'components/Panel'
import { Versus, VersusHeader } from 'components/Versus'
import { useT, useNum } from 'i18n'

const ROTA_CURTA = { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Sup' }

const Leitura = styled.div`
  margin: 4px 0 12px;
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(255, 225, 77, 0.07);
  border: 1px solid rgba(255, 225, 77, 0.35);
`

const Manchete = styled.div`
  font-size: 15px;
  font-weight: bold;
  color: #ffe14d;
  margin-bottom: 4px;
`

const Lista = styled.ul`
  margin: 2px 0 0;
  padding-left: 18px;
  & > li { margin-bottom: 3px; }
`

const LinhaRota = styled.div`
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  column-gap: 8px;
  padding: 3px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  &:first-of-type { border-top: none; }
`

const CorDoTom = { blue: COR.blue, red: COR.red, even: 'rgba(255, 255, 255, 0.6)' }

// Leitura do draft em frases (bloco "narrative" do /predict), no idioma escolhido.
const LeituraDoDraft = ({ n }) => {
  const t = useT()
  if (!n) return null
  return (
    <Leitura>
      <Manchete>{n.headline}</Manchete>
      {n.sections.map((s) => (
        <div key={s.id} style={{ marginTop: 8 }}>
          <div style={{ fontWeight: 'bold' }}>
            {s.title} {s.exploratory && <Tag>{t('few games', 'poucos jogos')}</Tag>}
          </div>
          {s.text && <Lista>{s.text.map((x) => <li key={x}>{x}</li>)}</Lista>}
          {s.items && s.items.map((it) => (
            <LinhaRota key={it.role}>
              <span style={{ fontWeight: 'bold', color: CorDoTom[it.tone] }}>{it.title}</span>
              <span>{it.text}{it.exploratory && <> <Tag>{t('few games', 'poucos jogos')}</Tag></>}</span>
            </LinhaRota>
          ))}
        </div>
      ))}
      <Muted style={{ marginTop: 8 }}>{n.note}</Muted>
    </Leitura>
  )
}

// Explicação da previsão do modelo base: lado + força (times, jogadores) + draft (campeões, counters),
// em pontos de chance de vitória (valores de Shapley; somam a previsão). Cada linha mostra o valor
// na coluna do time favorecido, com uma barra que cresce do centro para esse lado.
export const Analysis = ({ dados, final, meuLado }) => {
  const t = useT()
  const numero = useNum()
  if (!dados) return <Panel><PanelTitle>{t('Analysis', 'Análise')}</PanelTitle><Muted>{t('Loading…', 'Carregando…')}</Muted></Panel>
  const { blocks, summary, reference } = dados
  const b = Object.fromEntries(blocks.map((x) => [x.block, x.pp_blue]))
  const comp = dados.composition || {}
  const nome = (lado) => dados.teams?.[lado]?.name || (lado === 'blue' ? t('Blue side', 'Lado azul') : t('Red side', 'Lado vermelho'))
  const rotulo = (lado) => `${nome(lado)}${meuLado === lado ? t(' (you)', ' (você)') : ''}`
  const rota = (r) => (r === 'sup' ? t('Sup', 'Sup') : ROTA_CURTA[r])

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
  const ouro = (g) => (g === 0 ? t('even', 'empate') : `${g > 0 ? '+' : '−'}${numero(Math.abs(g) / 1000)}k`)

  return (
    <Panel>
      <PanelTitle>{final ? t('Prediction', 'Previsão') : t('Live analysis', 'Análise ao vivo')}: {t('why', 'por que')} {azul}–{100 - azul}</PanelTitle>

      <LeituraDoDraft n={dados.narrative} />

      <SectionTitle style={{ marginTop: 0 }}>{t('The numbers behind it', 'Os números por trás')}</SectionTitle>
      <Muted>
        {t('Each row shows how many points of win chance a factor gives, placed on the side of the team it favours.',
          'Cada linha mostra quantos pontos de chance de vitória um fator dá, do lado do time que ele favorece.')}{' '}
        {t(`With identical teams and drafts the blue side starts at ${refAzul}–${100 - refAzul}.`,
          `Com times e drafts idênticos, o lado azul começa em ${refAzul}–${100 - refAzul}.`)}
      </Muted>

      <div style={{ marginTop: 10 }}>
        <VersusHeader blue={rotulo('blue')} red={rotulo('red')} unidade={t('points', 'pontos')} />
        <Versus rotulo={t('Side advantage', 'Vantagem do lado')} v={summary.side_pp} escala={escala} forte />
        <Versus rotulo={t('Team strength', 'Força dos times')} v={summary.strength_pp} escala={escala} forte />
        <Versus rotulo={t('Teams', 'Times')} v={b.times} escala={escala} recuo />
        <Versus rotulo={t('Players', 'Jogadores')} v={b.jogadores} escala={escala} recuo />
        <Versus rotulo="Draft" v={summary.draft_pp} escala={escala} forte />
        <Versus rotulo={t('Champions', 'Campeões')} v={b.campeoes} escala={escala} recuo />
        <Versus rotulo="Counters" v={b.counters} escala={escala} recuo />
      </div>
      {!dados.draft_in_range && (
        <div style={{ marginTop: 4 }}>
          <Tag tone="warn">{t('Draft edge beyond 95% of real drafts: the model is extrapolating', 'Vantagem de draft além de 95% dos drafts reais: o modelo está extrapolando')}</Tag>
        </div>
      )}

      {time && time.status !== 'unavailable' && (
        <div style={{ marginTop: 12, padding: 8, border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: 6 }}>
          <SectionTitle style={{ marginTop: 0 }}>
            {t('Win condition', 'Condição de vitória')} {time.status === 'exploratory' && <Tag>{t('few games', 'poucos jogos')}</Tag>}
          </SectionTitle>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{time.headline}</div>
          <Muted>{t(`${nome('blue')} win chance at 15 min, by ${nome('blue')}'s team gold lead`,
            `Chance de vitória de ${nome('blue')} aos 15 min, pela vantagem de ouro de ${nome('blue')}`)}</Muted>
          <div style={{ display: 'flex', gap: 2, marginTop: 3, fontSize: 11, textAlign: 'center' }}>
            {time.curve15.map((c) => {
              const pAzul = Math.round(c.p_blue * 100)
              return (
                <div key={c.gold} style={{ flex: 1, padding: '2px 0', borderRadius: 3,
                  background: pAzul >= 50 ? 'rgba(74, 168, 255, 0.18)' : 'rgba(255, 122, 77, 0.18)' }}>
                  <div style={{ opacity: 0.7 }}>{ouro(c.gold)}</div>
                  <div style={{ fontWeight: 'bold', color: COR[pAzul >= 50 ? 'blue' : 'red'] }}>{pAzul}%</div>
                </div>
              )
            })}
          </div>
          <Details>
            <summary>{t('Details', 'Detalhes')}</summary>
            <Lista style={{ marginTop: 4 }}>{time.sentences.map((x) => <li key={x}>{x}</li>)}</Lista>
            <Muted style={{ marginTop: 4 }}>{time.note}</Muted>
          </Details>
        </div>
      )}

      <SectionTitle>{t('Players, lane by lane', 'Jogadores, rota a rota')}</SectionTitle>
      {dados.players.map((p) => (
        <Versus key={p.role} rotulo={rota(p.role)} esquerda={p.blue} direita={p.red} v={p.pp_blue} escala={escala} />
      ))}

      <SectionTitle>{t('Champions, lane by lane', 'Campeões, rota a rota')}</SectionTitle>
      {dados.draft_lanes.map((l) => (
        <Versus key={l.role} rotulo={rota(l.role)} esquerda={l.blue} direita={l.red} v={l.pp_blue} escala={escala} />
      ))}
      {dados.draft_lanes.some((l) => l.uncertain && (l.blue || l.red)) && (
        <Muted>{t('Jungle champion values are uncertain: few comparable games.', 'Os valores de campeões da jungle são incertos: poucos jogos comparáveis.')}</Muted>
      )}

      {dados.counters.length > 0 && (
        <>
          <SectionTitle>
            {t('Strongest matchups', 'Confrontos mais fortes')}{' '}
            <Muted as="span" style={{ fontWeight: 'normal' }}>{t('(ordering only)', '(só ordenação)')}</Muted>
          </SectionTitle>
          {['blue', 'red'].map((lado) => confrontos(lado).length > 0 && (
            <div key={lado}>
              <span style={{ color: COR[lado], fontWeight: 'bold' }}>{nome(lado)}:</span>{' '}
              {confrontos(lado).map((c) => (
                <Tag key={`${c.blue}-${c.red}`} tone={lado}>
                  {lado === 'blue'
                    ? t(`${c.blue} beats ${c.red}`, `${c.blue} vence ${c.red}`)
                    : t(`${c.red} beats ${c.blue}`, `${c.red} vence ${c.blue}`)}
                </Tag>
              ))}
            </div>
          ))}
        </>
      )}

      <Details>
        <summary>
          {t('Lane gold and PAR', 'Ouro das rotas e PAR')}{' '}
          <Muted as="span" style={{ fontWeight: 'normal' }}>{t('(gold, not win chance)', '(ouro, não chance de vitória)')}</Muted>
        </summary>
        <div style={{ marginTop: 6 }}>
          <VersusHeader blue={nome('blue')} red={nome('red')} unidade={t('gold', 'ouro')} />
          {dados.lanes.lanes.map((l) => (
            <Versus key={l.role} rotulo={rota(l.role)} esquerda={dados.draft_lanes.find((d) => d.role === l.role)?.blue}
              direita={dados.draft_lanes.find((d) => d.role === l.role)?.red} v={l.gold_diff_15} escala={escalaOuro} casas={0} />
          ))}
          <Muted>
            {t(`Expected gold lead at 15 min. Typical error per lane: ±${numero(dados.lanes.lanes[0]?.typical_error || 0)} gold, so small leads mean an even lane.`,
              `Vantagem de ouro esperada aos 15 min. Erro típico por rota: ±${numero(dados.lanes.lanes[0]?.typical_error || 0)} de ouro, então vantagens pequenas são rota empatada.`)}
          </Muted>
          {dados.lanes.solo_queue && <Muted style={{ marginTop: 4 }}>{dados.lanes.solo_queue.note}</Muted>}
          {parRotas.length > 0 && (
            <>
              <SectionTitle>{t('Past the bar for an even game (PAR)', 'Acima da marca de jogo empatado (PAR)')}</SectionTitle>
              <Muted>
                {t('PAR is the gold lead a champion needs in its lane for a 50% game with the rest of the map even. '
                  + 'Each row is the expected gold minus the gold the matchup needs at 15 min, on the side it favours.',
                'PAR é a vantagem de ouro que um campeão precisa na rota para um jogo 50% com o resto do mapa empatado. '
                  + 'Cada linha é o ouro esperado menos o ouro que o confronto precisa aos 15 min, do lado que ele favorece.')}
              </Muted>
              <VersusHeader blue={nome('blue')} red={nome('red')} unidade={t('gold', 'ouro')} />
              {parRotas.map((l) => (
                <Versus key={l.role} rotulo={rota(l.role)} esquerda={l.blue} direita={l.red} v={l.margin15}
                  escala={escalaPar} casas={0}>{l.status === 'exploratory' && <Tag>{t('few games', 'poucos jogos')}</Tag>}</Versus>
              ))}
              <Lista style={{ marginTop: 8 }}>
                {dados.par.sentences.map((x) => <li key={x}>{x}</li>)}
              </Lista>
              {dados.par.plan.map((x) => <div key={x} style={{ marginTop: 4, fontWeight: 'bold' }}>{x}</div>)}
              <Muted style={{ marginTop: 6 }}>
                {dados.par.gold_note}{' '}
                {t(`Estimated from ${numero(dados.par.source.games_15)} pro games`, `Estimado com ${numero(dados.par.source.games_15)} jogos profissionais`)}
                {' '}({dados.par.source.years[0]}–{dados.par.source.years[dados.par.source.years.length - 1]}).{' '}
                {t('Descriptive: it does not change the win prediction.', 'Descritivo: não muda a previsão de vitória.')}
              </Muted>
            </>
          )}
        </div>
      </Details>

      {(comp.blue || comp.red) && (
        <Details>
          <summary>{t('Composition profile', 'Perfil da composição')}</summary>
          {['blue', 'red'].map((s) => comp[s] && (
            <div key={s} style={{ marginTop: 6 }}>
              <span style={{ color: COR[s], fontWeight: 'bold' }}>{nome(s)}:</span>{' '}
              {comp[s].complete
                ? t(`damage concentration at percentile ${comp[s].damage_concentration_pct}, frontline at percentile ${comp[s].frontline_pct} of real pro compositions`,
                  `concentração de dano no percentil ${comp[s].damage_concentration_pct}, linha de frente no percentil ${comp[s].frontline_pct} das composições profissionais reais`)
                : t('shown when all five champions are picked', 'aparece quando os cinco campeões estiverem escolhidos')}
              {comp[s].tags.map((x) => <Tag key={x}>{x}</Tag>)}
              <div>
                {comp[s].roles.filter((r) => r.champion && r.player_games_on_champion !== null).map((r) => (
                  <Tag key={r.role} title={ROLE_LABELS[r.role]}>
                    {r.champion}: {r.player_games_on_champion} {t('pro games', 'jogos profissionais')}
                  </Tag>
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
