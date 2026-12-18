import React from 'react'
import styled, { css } from 'styled-components'

import { Box } from '../Box'
import { useT } from 'i18n'

import ban from 'assets/ban.png'

const CampeaoStyled = styled(Box)`
  display: flex;
  flex-direction: column;
  align-items: center;

  width: 85px;
`

const CampeaoImage = styled(Box)`
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
  box-sizing: border-box;

  height: 75px;
  width: 75px;

  border: 1px solid #ddd;

  ${(props) =>
    props.ativo &&
    css`
      border-top: 8px solid ${(props) => props.color};
    `}
`

const BanImage = styled(Box)`
  background-image: url(${ban});
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;

  height: 20px;
  width: 20px;
`

// Versão compacta para o topo da coluna de cada time: ícone pequeno, em tons de cinza
// e riscado quando preenchido; contorno dourado na vez daquele ban.
const Compacto = styled.div`
  position: relative;
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  background-color: rgba(0, 0, 0, 0.55);
  background-size: cover;
  background-position: center;
  border: 1px ${(props) => (props.preenchido ? 'solid' : 'dashed')} rgba(255, 255, 255, 0.35);
  filter: ${(props) => (props.preenchido ? 'grayscale(0.7)' : 'none')};

  ${(props) =>
    props.preenchido &&
    css`
      &:after {
        content: '';
        position: absolute;
        left: -2px;
        right: -2px;
        top: 50%;
        height: 2px;
        background: rgba(255, 90, 90, 0.95);
        transform: rotate(-45deg);
      }
    `}

  ${(props) =>
    props.ativo &&
    css`
      border: 2px solid #ffe14d;
      box-shadow: 0 0 8px rgba(255, 225, 77, 0.8);
    `}
`

// `previa`: ban ainda em teste (não confirmado): ícone translúcido, sem o risco
export const CampeaoBanido = ({ campeao, ativo, previa, color, compacto, ...props }) => {
  const t = useT()
  const img = `https://ddragon.leagueoflegends.com/cdn/${process.env.REACT_APP_LAST_PATCH}/img/champion/${campeao?.alias}.png`

  if (compacto) {
    return (
      <Compacto
        ativo={ativo}
        preenchido={!!campeao && !previa}
        title={campeao && previa ? `${t('Ban preview', 'Prévia do ban')}: ${campeao.name}` : campeao ? `${t('Banned', 'Banido')}: ${campeao.name}` : ativo ? t('Banning now', 'Banindo agora') : t('Ban slot', 'Vaga de ban')}
        style={campeao ? { backgroundImage: `url(${img})`, ...(previa ? { opacity: 0.6 } : {}) } : undefined}
      />
    )
  }

  return (
    <CampeaoStyled {...props}>
      <CampeaoImage ativo={ativo} color={color} style={{ backgroundImage: `url(${img})` }} mb={3} />
      <BanImage />
    </CampeaoStyled>
  )
}
