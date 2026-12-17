import React, { useState, useEffect, useMemo } from 'react'
import styled from 'styled-components'

import { Box } from '../Box'
import { Button } from '../Button'
import { Campeao } from '../Campeao'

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
  { value: 'all', label: 'All' },
  { value: 'top', label: 'Top', icone: iconeTopo },
  { value: 'jng', label: 'Jungle', icone: iconeCacador },
  { value: 'mid', label: 'Mid', icone: iconeMeio },
  { value: 'bot', label: 'Bot', icone: iconeAtirador },
  { value: 'sup', label: 'Support', icone: iconeSuporte },
]

const rotasDo = (campeao) => rotasPorCampeao[campeao.name] || rotasPorCampeao[campeao.alias] || []

const BarraAbas = styled.div`
  display: flex;
  justify-content: center;
  gap: 4px;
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
  padding: 8px 12px 6px;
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
`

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
  ...props
}) => {

  const [campeaoSelecionadoLocal, setCampeaoSelecionadoLocal] = useState(null)
  const campeaoSelecionado = campeaoSelecionadoProp || campeaoSelecionadoLocal

  useEffect(() => {
    if (confirmarAutomaticamente && campeaoSelecionadoProp && onConfirm) {
      onConfirm(campeaoSelecionadoProp)
    }
  }, [campeaoSelecionadoProp, confirmarAutomaticamente, onConfirm])

  const [aba, setAba] = useState('all')

  const campeoesOrdenados = useMemo(
    () => [...campeoes].sort((a, b) => (a.name > b.name ? 1 : b.name > a.name ? -1 : 0)),
    []
  )
  const campeoesDaAba = aba === 'all'
    ? campeoesOrdenados
    : campeoesOrdenados.filter((c) => rotasDo(c).includes(aba))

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
      <BarraAbas role="tablist">
        {ABAS.map((a) => (
          <Aba
            key={a.value}
            type="button"
            role="tab"
            title={a.label}
            aria-selected={aba === a.value}
            $ativa={aba === a.value}
            onClick={() => setAba(a.value)}
          >
            {a.icone && <img src={a.icone} alt="" />}
            {a.label}
          </Aba>
        ))}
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
      <Box height={60} display="flex" justifyContent="center" alignItems="center">
        {selecaoAtiva && !multiSelect && (
          <Button
            height={35}
            disabled={!campeaoSelecionado || loading}
            onClick={handleConfirmarCampeao}
          >
            Select champion
          </Button>
        )}
      </Box>
    </Box>
  )
}
