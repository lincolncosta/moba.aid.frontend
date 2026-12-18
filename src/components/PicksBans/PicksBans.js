import React, { useState, useEffect, useMemo, useRef } from 'react'
import styled from 'styled-components'

import { Box } from '../Box'
import { Button } from '../Button'
import { Campeao } from '../Campeao'
import { useT } from 'i18n'

import campeoes from '../../database/champions.json'
import rotasPorCampeao from '../../database/champion_roles.json'
import iconeTopo from '../../assets/rotas/topo.png'
import iconeCacador from '../../assets/rotas/cacador.png'
import iconeMeio from '../../assets/rotas/meio.png'
import iconeAtirador from '../../assets/rotas/atirador.png'
import iconeSuporte from '../../assets/rotas/suporte.png'

// Abas da lista de campeões: todos + uma por rota. As rotas de cada campeão vêm de
// champion_roles.json (jogos profissionais; ver scripts/build_champion_roles.py).
const ABAS = [
  { value: 'all', label: ['All', 'Todos'] },
  { value: 'top', label: ['Top', 'Top'], icone: iconeTopo },
  { value: 'jng', label: ['Jungle', 'Jungle'], icone: iconeCacador },
  { value: 'mid', label: ['Mid', 'Mid'], icone: iconeMeio },
  { value: 'bot', label: ['Bot', 'Bot'], icone: iconeAtirador },
  { value: 'sup', label: ['Support', 'Suporte'], icone: iconeSuporte },
]

const rotasDo = (campeao) => rotasPorCampeao[campeao.name] || rotasPorCampeao[campeao.alias] || []

const BarraAbas = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 2px;
  background-color: rgba(0, 0, 0, 0.7);
  border-radius: 8px 8px 0 0;
  border-bottom: 1px solid rgba(201, 162, 39, 0.5);
`

const Aba = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  border-bottom: 3px solid ${({ $ativa }) => ($ativa ? '#c9a227' : 'transparent')};
  color: ${({ $ativa }) => ($ativa ? 'white' : 'rgba(255, 255, 255, 0.55)')};
  font-size: 13px;
  font-weight: bold;
  padding: 8px 9px 6px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;

  img {
    width: 22px;
    height: 22px;
    opacity: ${({ $ativa }) => ($ativa ? 1 : 0.55)};
    transition: opacity 0.15s ease;
  }

  &:hover { color: white; }
  &:hover img { opacity: 1; }
  ${({ $compacta }) => $compacta && 'padding: 8px 7px 6px;'}
`

const Busca = styled.input`
  align-self: center;
  box-sizing: border-box;
  flex: 0 1 150px;
  min-width: 90px;
  margin: 4px 8px;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(0, 0, 0, 0.5);
  color: white;
  font-size: 13px;
  &::placeholder { color: rgba(255, 255, 255, 0.5); }
  &:focus { outline: none; border-color: #c9a227; }
`

const normalizar = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z]/g, '').toLowerCase()

export const PicksBans = ({
  bloqueados = [],
  selecaoAtiva,
  onSelectCampeao,
  onConfirm,
  campeaoSelecionado: campeaoSelecionadoProp,
  confirmarAutomaticamente,
  loading,
  multiSelect = false,
  selectedChampions = [],
  onToggleCampeao,
  preencher = false,
  semRodape = false,
  rotuloConfirmar,
  dicaSemSelecao,
  ...props
}) => {
  const t = useT()
  const [campeaoSelecionadoLocal, setCampeaoSelecionadoLocal] = useState(null)
  // Controlado quando a página passa `campeaoSelecionado` (mesmo null): o Draft guarda a prévia
  const campeaoSelecionado = campeaoSelecionadoProp !== undefined ? campeaoSelecionadoProp : campeaoSelecionadoLocal

  useEffect(() => {
    if (confirmarAutomaticamente && campeaoSelecionadoProp && onConfirm) {
      onConfirm(campeaoSelecionadoProp)
    }
  }, [campeaoSelecionadoProp, confirmarAutomaticamente, onConfirm])

  // Busca na mesma linha das abas: em colunas estreitas as abas de rota ficam só com o ícone
  const barraRef = useRef(null)
  const [estreita, setEstreita] = useState(false)
  useEffect(() => {
    const el = barraRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(([e]) => setEstreita(e.contentRect.width < 640))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const [aba, setAba] = useState('all')
  const [busca, setBusca] = useState('')

  const campeoesOrdenados = useMemo(
    () => [...campeoes].sort((a, b) => (a.name > b.name ? 1 : b.name > a.name ? -1 : 0)),
    []
  )
  const termo = normalizar(busca.trim())
  const campeoesDaAba = campeoesOrdenados.filter((c) =>
    (aba === 'all' || rotasDo(c).includes(aba)) && (!termo || normalizar(c.name).includes(termo))
  )

  const handleSelectCampeao = (campeao) => {
    if (loading) return

    if (bloqueados.find((c) => c.id === campeao.id)) return

    if (multiSelect) {
      if (onToggleCampeao) onToggleCampeao(campeao)
      return
    }

    if (onSelectCampeao) onSelectCampeao(campeao)
    setCampeaoSelecionadoLocal(campeao)
  }

  const handleConfirmarCampeao = () => {
    onConfirm(campeaoSelecionado)
    setCampeaoSelecionadoLocal(null)
  }

  const isSelected = (campeao) => {
    if (multiSelect)
      return selectedChampions.some((c) => c.id === campeao.id)

    return campeao.id === campeaoSelecionado?.id
  }

  return (
    <Box {...props} style={preencher ? { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } : undefined}>
      <BarraAbas role="tablist" ref={barraRef}>
        {ABAS.map((a) => (
          <Aba
            key={a.value}
            type="button"
            role="tab"
            title={t(...a.label)}
            aria-selected={aba === a.value}
            $ativa={aba === a.value}
            $compacta={estreita}
            onClick={() => setAba(a.value)}
          >
            {a.icone && <img src={a.icone} alt="" />}
            {(!estreita || !a.icone) && t(...a.label)}
          </Aba>
        ))}
        <Busca
          type="search"
          aria-label={t('Search champion', 'Buscar campeão')}
          placeholder={t('Search…', 'Buscar…')}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          onKeyDown={(e) => {
            // Enter com um só campeão no filtro: seleciona (no draft, vira a prévia)
            if (e.key !== 'Enter') return
            const livres = campeoesDaAba.filter((c) => c.id !== -1 && !bloqueados.find((b) => b.id === c.id))
            if (livres.length === 1) handleSelectCampeao(livres[0])
          }}
        />
      </BarraAbas>
      <Box
        display="flex"
        flexWrap="wrap"
        flex={1}
        justifyContent="center"
        style={{
          // `preencher`: ocupa a altura que sobrar na tela (só a lista rola, não a página)
          ...(preencher ? { minHeight: 0, alignContent: 'flex-start' } : { height: 425, maxHeight: 425, alignContent: 'flex-start' }),
          overflowY: 'auto',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          borderRadius: '0 0 8px 8px',
        }}
      >
        {campeoesDaAba.length === 0 && (
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, padding: 24 }}>{t('No champion matches', 'Nenhum campeão com')} “{busca}”.</div>
        )}
        {campeoesDaAba.map((campeao) => {
          if (campeao.id === -1) return null

          return (
            <Campeao
              m={5}
              key={campeao.id}
              nome={campeao.name}
              alias={campeao.alias}
              bloqueado={loading || bloqueados.find((c) => c.id === campeao.id)}
              selecionado={isSelected(campeao)}
              onClick={() => handleSelectCampeao(campeao)}
            />
          )
        })}
      </Box>
      {!semRodape && <Box height={60} display="flex" justifyContent="center" alignItems="center">
        {selecaoAtiva && !multiSelect && (
          <Box display="flex" alignItems="center" style={{ gap: 12 }}>
            {!campeaoSelecionado && dicaSemSelecao && (
              <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13 }}>{dicaSemSelecao}</span>
            )}
            <Button
              height={35}
              disabled={!campeaoSelecionado || loading}
              onClick={handleConfirmarCampeao}
            >
              {rotuloConfirmar ? rotuloConfirmar(campeaoSelecionado) : t('Select champion', 'Escolher campeão')}
            </Button>
          </Box>
        )}
      </Box>}
    </Box>
  )
}
