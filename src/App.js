import React from 'react'
import styled, { ThemeProvider } from 'styled-components'
import { BrowserRouter, Switch, Redirect, Route } from 'react-router-dom'

import { createTheme } from 'themes/createTheme'

import { Home } from 'pages/Home'
import { Draft } from 'pages/Draft'

import { Box } from 'components/Box'

import bg from 'assets/background.jpg'
import { Fearless } from 'pages/Fearless'
import { Teams } from 'pages/Teams'
import { LangProvider, LanguageSwitch } from 'i18n'

const BackgroundImage = styled(Box)`
  background-image: url(${bg});
  background-repeat: no-repeat;
  background-size: cover;
  background-position: center;
  min-height: 100vh;
  width: 100%;
`

export default () => {
  const theme = createTheme({
    name: 'Moba AID',
    colors: {
      primary: '#1A1FDF',
      secondary: '#F79900',
      textColor: '#FFFFFF',
      textButtonColor: '#FFFFFF'
    }
  })

  return (
    <LangProvider>
    <ThemeProvider theme={theme}>
      <BackgroundImage>
        <LanguageSwitch />
        <BrowserRouter>
          <Switch>
            <Route path="/" exact>
              <Home />
            </Route>
            <Route path="/fearless">
              <Fearless />
            </Route>
            <Route path="/teams">
              <Teams />
            </Route>
            <Route path="/draft">
              <Draft />
            </Route>
            <Redirect to="/" />
          </Switch>
        </BrowserRouter>
      </BackgroundImage>
    </ThemeProvider>
    </LangProvider>
  )
}
