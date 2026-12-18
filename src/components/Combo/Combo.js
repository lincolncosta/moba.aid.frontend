import React, { useMemo, useRef, useState } from 'react'
import styled from 'styled-components'

import { useT } from 'i18n'

// Campo com busca: digite para filtrar, setas e Enter para escolher, Esc para fechar.
// Substitui os <select> com centenas de times e jogadores.
const Caixa = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`

const Campo = styled.input`
  box-sizing: border-box;
  width: 100%;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  border: 1px solid ${({ $preenchido }) => ($preenchido ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.25)')};
  border-radius: 6px;
  padding: 8px 30px 8px 10px;
  font-size: 14px;
  &::placeholder { color: rgba(255, 255, 255, 0.5); }
  &:focus { outline: none; border-color: #ffe14d; box-shadow: 0 0 0 2px rgba(255, 225, 77, 0.25); }
`

const Limpar = styled.button`
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 4px;
  background: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  &:hover { color: white; background: rgba(255, 255, 255, 0.12); }
`

const Lista = styled.ul`
  position: absolute;
  z-index: 20;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  margin: 0;
  padding: 4px;
  list-style: none;
  max-height: 264px;
  overflow-y: auto;
  background: #14161c;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
`

const Item = styled.li`
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 14px;
  color: white;
  cursor: pointer;
  background: ${({ $ativo }) => ($ativo ? 'rgba(255, 225, 77, 0.18)' : 'transparent')};
  span:last-child { opacity: 0.6; font-size: 12px; white-space: nowrap; }
`

const Vazio = styled.li`
  padding: 6px 8px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
`

const normalizar = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const LIMITE = 60

// opcoes: [{ id, label, detalhe }] já na ordem em que devem aparecer sem busca.
export const Combo = ({ valor, opcoes, onChange, placeholder, rotulo }) => {
  const t = useT()
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const [indice, setIndice] = useState(0)
  const campo = useRef(null)

  const selecionada = useMemo(() => opcoes.find((o) => o.id === valor) || null, [opcoes, valor])
  const filtradas = useMemo(() => {
    const q = normalizar(busca.trim())
    if (!q) return opcoes.slice(0, LIMITE)
    const comeca = []
    const contem = []
    for (const o of opcoes) {
      const n = normalizar(o.label)
      if (n.startsWith(q)) comeca.push(o)
      else if (n.includes(q) || normalizar(o.detalhe).includes(q)) contem.push(o)
      if (comeca.length >= LIMITE) break
    }
    return [...comeca, ...contem].slice(0, LIMITE)
  }, [opcoes, busca])

  const escolher = (o) => {
    onChange(o ? o.id : '')
    setAberto(false)
    setBusca('')
    if (campo.current) campo.current.blur()
  }

  const aoTeclar = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAberto(true); setIndice((i) => Math.min(i + 1, filtradas.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndice((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (aberto && filtradas[indice]) escolher(filtradas[indice]) }
    else if (e.key === 'Escape') { setAberto(false); setBusca(''); if (campo.current) campo.current.blur() }
  }

  return (
    <Caixa>
      <Campo
        ref={campo}
        role="combobox"
        aria-label={rotulo}
        aria-expanded={aberto}
        autoComplete="off"
        spellCheck={false}
        $preenchido={!!selecionada}
        placeholder={selecionada ? selecionada.label : placeholder}
        value={aberto ? busca : selecionada ? selecionada.label : ''}
        onFocus={() => { setAberto(true); setBusca(''); setIndice(0) }}
        onBlur={() => { setAberto(false); setBusca('') }}
        onChange={(e) => { setBusca(e.target.value); setAberto(true); setIndice(0) }}
        onKeyDown={aoTeclar}
      />
      {selecionada && !aberto && (
        <Limpar type="button" title={t('Clear', 'Limpar')} aria-label={`${t('Clear', 'Limpar')} ${rotulo || ''}`} onClick={() => escolher(null)}>×</Limpar>
      )}
      {aberto && (
        <Lista role="listbox">
          {filtradas.length === 0 && <Vazio>{t('No match for', 'Nada encontrado para')} “{busca}”</Vazio>}
          {filtradas.map((o, i) => (
            <Item
              key={o.id}
              role="option"
              aria-selected={o.id === valor}
              $ativo={i === indice}
              onMouseEnter={() => setIndice(i)}
              onMouseDown={(e) => { e.preventDefault(); escolher(o) }}
            >
              <span>{o.label}</span>
              <span>{o.detalhe}</span>
            </Item>
          ))}
          {filtradas.length === LIMITE && <Vazio>{t('Type to narrow the list…', 'Digite para filtrar a lista…')}</Vazio>}
        </Lista>
      )}
    </Caixa>
  )
}
