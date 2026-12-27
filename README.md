# Pocket — App web

App web (PWA) da Pocket, sobre a API do [finance-whatsapp-bot](https://github.com/LuanMoreno10/finance-whatsapp-bot). Feita para o telemóvel; pode ser instalada no ecrã principal e abre sem rede (service worker).

- **Resumo:** saldo do mês (entradas menos saídas), cartões, gastos por categoria, orçamentos e os últimos 6 meses de entradas e saídas.
- **Movimentos:** lista por dia ao estilo Revolut, com onde foi ou de quem veio, cartão e categoria; filtros por tipo, categoria e cartão. O botão **+** regista uma saída ou entrada em qualquer ecrã.
- **Conta bancária:** em Perfil, liga o banco (só leitura) para as entradas, os débitos diretos e as transferências aparecerem sozinhos. Configura-se na API (ver o README de lá).
- **Cartões:** cartões "visuais" ao estilo Wallet (nome, banco, últimos 4 dígitos, cor), com o total do mês. Nunca se pede o número completo.
- **Perfil:** nome, casa e membros, registo automático (chave para o Atalho do iPhone e para o MacroDroid no Android), orçamentos, exportar dados, terminar sessões, apagar conta.
- **Onboarding** na primeira abertura, com os planos Grátis e Pro.

## App nativa (App Store e Google Play)

A mesma app, empacotada com o Capacitor (`ios/`, `android/`). Para correr no iPhone: `npm run ios`. O guia completo para publicar está em [NATIVE.md](NATIVE.md).

## Como funciona o acesso

Não há passwords. Escreves **"dashboard"** ao bot no WhatsApp e ele envia um link pessoal, de uso único e válido durante 15 minutos. A app troca esse link por uma sessão de 30 dias e passa a falar com a API em nome dessa pessoa (rotas `/me`). O link vai depois do `#`, por isso nunca chega aos servidores do GitHub Pages.

Este repositório não tem segredos: só o endereço público da API (`.env.production`).

## Stack

React 19 + TypeScript + Vite, Recharts para os gráficos, publicado no GitHub Pages com GitHub Actions.

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173, usa a API em VITE_API_URL (.env.development)
npm run build      # verifica os tipos e gera dist/
```

A API tem de autorizar a origem da app em `WEB_ALLOWED_ORIGINS`, e o bot usa `WEB_APP_URL` para construir os links de login.

## Publicação

Cada push para `main` constrói e publica no GitHub Pages (`.github/workflows/deploy.yml`). Em *Settings → Pages*, a fonte tem de ser **GitHub Actions**.
