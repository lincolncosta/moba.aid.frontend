import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import styled from 'styled-components'

// Idioma da interface (inglês ou português). Os textos ficam ao lado de cada uso:
//   const t = useT(); t('Back', 'Voltar')
// A API recebe o mesmo idioma (?lang=) e devolve as frases já traduzidas. Nomes próprios
// (campeões, times, jogadores) nunca passam por aqui.
const CHAVE = 'mobaaid.lang'

const inicial = () => {
  try {
    const salvo = window.localStorage.getItem(CHAVE)
    if (salvo === 'en' || salvo === 'pt') return salvo
  } catch (e) { /* sem localStorage */ }
  return (navigator.language || '').toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

let atual = inicial()
export const getLang = () => atual

// Toda chamada à API leva o idioma atual
axios.interceptors.request.use((config) => ({ ...config, params: { ...(config.params || {}), lang: atual } }))

const LangContext = createContext({ lang: atual, setLang: () => {} })

export const LangProvider = ({ children }) => {
  const [lang, setLangState] = useState(atual)
  const setLang = useCallback((l) => {
    atual = l
    try { window.localStorage.setItem(CHAVE, l) } catch (e) { /* ignora */ }
    setLangState(l)
  }, [])
  useEffect(() => { document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en' }, [lang])
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext).lang

export const useT = () => {
  const { lang } = useContext(LangContext)
  return useCallback((en, pt) => (lang === 'pt' ? pt : en), [lang])
}

// Formatação de números do idioma (1,234.5 / 1.234,5)
export const useNum = () => {
  const lang = useLang()
  return useCallback((v, casas = 0) => Number(v).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US',
    { minimumFractionDigits: casas, maximumFractionDigits: casas }), [lang])
}

const ROTAS = {
  en: { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Support' },
  pt: { top: 'Top', jng: 'Jungle', mid: 'Mid', bot: 'Bot', sup: 'Suporte' },
}
export const useRoleLabels = () => ROTAS[useLang()]

const Chave = styled.div`
  position: fixed;
  top: 10px;
  right: 14px;
  z-index: 1000;
  display: flex;
  border: 1px solid rgba(255, 225, 77, 0.6);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.75);
  font-size: 12px;
  font-weight: bold;
`

const Opcao = styled.button`
  cursor: pointer;
  border: none;
  padding: 3px 10px;
  background: ${({ ativo }) => (ativo ? '#ffe14d' : 'transparent')};
  color: ${({ ativo }) => (ativo ? 'black' : 'rgba(255, 255, 255, 0.8)')};
  &:focus-visible { outline: 2px solid #ffe14d; outline-offset: -2px; }
`

// Chave EN | PT, fixa no canto de todas as telas
export const LanguageSwitch = () => {
  const { lang, setLang } = useContext(LangContext)
  return (
    <Chave role="radiogroup" aria-label={lang === 'pt' ? 'Idioma' : 'Language'}>
      <Opcao type="button" role="radio" aria-checked={lang === 'en'} ativo={lang === 'en'} onClick={() => setLang('en')} title="English">EN</Opcao>
      <Opcao type="button" role="radio" aria-checked={lang === 'pt'} ativo={lang === 'pt'} onClick={() => setLang('pt')} title="Português">PT</Opcao>
    </Chave>
  )
}
