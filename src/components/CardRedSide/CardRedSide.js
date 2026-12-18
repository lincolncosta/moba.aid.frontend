import React from 'react'
import styled, { css } from 'styled-components'

import icon from 'assets/icon.jpeg'

import { Box } from 'components/Box'
import { Text } from 'components/Text'
import { ROLE_LABELS } from 'components/Panel'
import { useT } from 'i18n'

const Image = styled(Box)`
  background-image: url(${(props) => props.img});
  background-repeat: no-repeat;
  background-size: cover;
  background-position: center;
`

const Card = styled(Box)`
  display: flex;
  border-bottom: 1px solid yellow;
  padding-right: 18px;

  & + & {
    margin-top: 10px;
  }

  ${(props) =>
    props.ativo &&
    css`
      padding-right: 10px;
      border-right: 8px solid red;
    `}
`

// `previa`: o campeão da vaga ativa ainda não foi confirmado (só está sendo testado)
export const CardRedSide = ({ numero, invocador, ativo, previa, jogador, children, ...props }) => {
  const t = useT()
  const campeaoImg = `https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${invocador.campeao?.alias}.png`

  return (
    <Card py={10} pl={10} ativo={ativo} {...props}>
      <Box mr={10} display="flex" flexDirection="column" justifyContent="center" alignItems="flex-end" flex={1}>
        {ativo && (
          <Text mb={3} color="white" fontSize={12}>
            {previa ? t('Preview (not confirmed)', 'Prévia (não confirmado)') : t('Picking…', 'Escolhendo…')}
          </Text>
        )}
        <Text fontWeight={2} color="white" fontSize={16}>
          {invocador.campeao && (!ativo || previa) ? invocador.campeao.name : `${t('Pick', 'Pick')} ${numero}`}
        </Text>
        {!!invocador.rota && (
          <Text mt={3} color="white" fontSize={15}>
            {ROLE_LABELS[invocador.rota.value] || invocador.rota.label}
          </Text>
        )}
        {jogador && (
          <Text mt={2} color="white" fontSize={13} style={{ opacity: 0.75 }}>
            {jogador}
          </Text>
        )}
        {children}
      </Box>
      <Image height={52} width={52} borderRadius={26} img={invocador.campeao ? campeaoImg : icon} style={previa ? { opacity: 0.6, outline: '2px dashed #ffe14d', outlineOffset: 2 } : undefined}></Image>
    </Card>
  )
}
