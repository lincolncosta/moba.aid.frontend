import React, { useState, useEffect } from 'react'

import { Box } from '../Box'
import { Button } from '../Button'
import { Campeao } from '../Campeao'

import campeoes from '../../database/champions.json'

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

  const campeoesOrdenados = campeoes.sort((a, b) => (a.name > b.name ? 1 : b.name > a.name ? -1 : 0))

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
      <Box
        display="flex"
        flexWrap="wrap"
        flex={1}
        justifyContent="center"
        style={{
          // `preencher`: ocupa a altura que sobrar na tela (só a lista rola, não a página)
          ...(preencher ? { minHeight: 0, alignContent: 'flex-start' } : { height: 465, maxHeight: 465 }),
          overflowY: 'auto',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          borderRadius: 8,
        }}
      >
        {campeoesOrdenados.map((campeao) => {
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
