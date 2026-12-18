import styled from 'styled-components'

import { getLang } from 'i18n'

// Blocos visuais simples usados pelos painéis de análise, sugestão e preparação.
export const Panel = styled.div`
  background: rgba(0, 0, 0, 0.75);
  border: 1px solid rgba(255, 255, 0, 0.35);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 13px;
  line-height: 1.45;
`

export const PanelTitle = styled.div`
  font-weight: bold;
  font-size: 15px;
  margin-bottom: 8px;
  color: #ffe14d;
`

export const Muted = styled.div`
  opacity: 0.7;
  font-size: 12px;
`

export const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 0;
`

export const Tag = styled.span`
  display: inline-block;
  border-radius: 4px;
  padding: 1px 6px;
  margin: 2px 4px 2px 0;
  font-size: 11px;
  background: ${({ tone }) =>
    tone === 'blue' ? 'rgba(30,144,255,0.35)' : tone === 'red' ? 'rgba(255,69,0,0.35)' : tone === 'warn' ? 'rgba(255,170,0,0.35)' : 'rgba(255,255,255,0.15)'};
`

export const Select = styled.select`
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border: 1px solid #555;
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 14px;
  max-width: 100%;
`

export const SmallButton = styled.button`
  cursor: pointer;
  background: ${({ primary }) => (primary ? 'yellow' : 'rgba(255,255,255,0.12)')};
  color: ${({ primary }) => (primary ? 'black' : 'white')};
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 12px;
  &:disabled { opacity: 0.4; cursor: default; }
`

const ROTAS = {
  en: { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Support' },
  pt: { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Suporte' },
}
// Nome da rota no idioma atual (quem usa chama useT/useLang e re-renderiza ao trocar o idioma)
export const ROLE_LABELS = new Proxy({}, { get: (_, k) => ROTAS[getLang()][k] })
export const ROLES = ['top', 'jng', 'mid', 'bot', 'sup']

export const pp = (v) => { const s = `${v > 0 ? '+' : ''}${(v || 0).toFixed(1)}`; return getLang() === 'pt' ? `${s.replace('.', ',')} pontos` : `${s} points` }

// Cores dos lados e utilitários comuns aos painéis.
export const COR = { blue: '#4aa8ff', red: '#ff7a4d', gold: '#ffe14d' }

// Pontos de chance de vitória, com sinal e sem a unidade ("+2.0").
export const pts = (v) => { const s = `${v > 0 ? '+' : ''}${(v || 0).toFixed(1)}`; return getLang() === 'pt' ? s.replace('.', ',') : s }

export const SectionTitle = styled.div`
  font-weight: bold;
  margin-top: 12px;
  margin-bottom: 2px;
`

// Abas do painel lateral do draft.
export const Tabs = styled.div`
  display: flex;
  gap: 4px;
  border-bottom: 1px solid rgba(255, 225, 77, 0.35);
`

export const Tab = styled.button`
  cursor: pointer;
  background: ${({ ativo }) => (ativo ? 'rgba(255, 225, 77, 0.14)' : 'transparent')};
  color: ${({ ativo }) => (ativo ? '#ffe14d' : 'rgba(255,255,255,0.75)')};
  border: none;
  border-bottom: 2px solid ${({ ativo }) => (ativo ? '#ffe14d' : 'transparent')};
  border-radius: 6px 6px 0 0;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: bold;
  &:hover { color: white; }
  &:focus-visible { outline: 2px solid #ffe14d; outline-offset: -2px; }
`

// Bloco recolhível para o que é detalhe (fase de rotas, perfil da composição, notas).
export const Details = styled.details`
  margin-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  padding-top: 6px;
  & > summary {
    cursor: pointer;
    font-weight: bold;
    list-style-position: inside;
  }
  & > summary:hover { color: #ffe14d; }
`
