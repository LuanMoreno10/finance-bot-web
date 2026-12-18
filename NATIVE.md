# Pocket nativa: iPhone e Android

A app nativa é a mesma app web, empacotada com o [Capacitor](https://capacitorjs.com). Os projetos estão em `ios/` e `android/`; o código da app continua todo em `src/`.

## Uma vez no Mac

1. Instala o **Xcode** pela App Store, abre-o uma vez e aceita a licença.
2. Instala o **Node 24** (por exemplo `brew install nvm && nvm install 24`).
3. No repositório: `npm ci`.

## Correr no teu iPhone

1. `npm run ios`: compila a app, copia-a para `ios/` e abre o Xcode.
2. No Xcode, escolhe o alvo **App** › *Signing & Capabilities* › *Team*: a tua conta Apple.
3. Liga o iPhone por cabo, ativa o *Modo de programador* (Definições › Privacidade e segurança) e carrega em ▶.

O identificador da app é `pt.pocket.app` (em `capacitor.config.ts` e no Xcode). Se a Apple disser que já existe, muda-o nos dois sítios antes de publicar: depois de publicado não pode mudar.

## Publicar na App Store

1. Inscreve-te no [Apple Developer Program](https://developer.apple.com/programs/) (99 €/ano).
2. Em [App Store Connect](https://appstoreconnect.apple.com) › Apps › **+** › Nova app: plataforma iOS, nome (por exemplo "Pocket: Finanças", se "Pocket" estiver ocupado), idioma Português (Portugal), o identificador acima.
3. No Xcode: escolhe *Any iOS Device*, depois **Product › Archive** › *Distribute App* › *App Store Connect* › *Upload*.
4. Em App Store Connect › **TestFlight**, instala a build no teu iPhone pela app TestFlight e experimenta.
5. Preenche a ficha da app:
   - Capturas de ecrã do iPhone de 6,9" (podes tirá-las no simulador do iPhone 16 Pro Max).
   - Categoria **Finanças**, descrição, palavras-chave.
   - **URL da política de privacidade**: `https://<o-teu-site>/privacidade.html` (está em `public/privacidade.html`; troca `EMAIL_DE_CONTACTO` pelo teu email antes).
   - **Privacidade da app**: recolhe *Email*, *Nome* e *Outros dados financeiros*, associados ao utilizador, só para funcionalidade da app, sem rastreio.
   - **Informação para a revisão**: email e código da conta de revisão (ver abaixo).
6. Envia para revisão. A resposta costuma chegar em 1 a 3 dias.

### Conta de revisão

Os revisores da Apple e da Google não recebem os teus emails. No Render, define:

- `REVIEW_LOGIN_EMAIL`, por exemplo `review@pocket.app`
- `REVIEW_LOGIN_CODE`, 6 dígitos à tua escolha

Esse email entra sempre com esse código, sem receber email. Dá os dois aos revisores.

## Android

1. Instala o [Android Studio](https://developer.android.com/studio).
2. `npm run android` abre o projeto. ▶ corre num telemóvel ligado por cabo ou num emulador.
3. Para a Google Play (25 USD, uma vez): **Build › Generate Signed App Bundle**. Guarda a *keystore* e a palavra-passe num sítio seguro: sem elas não consegues publicar atualizações.
4. Na [Play Console](https://play.google.com/console), cria a app, carrega o `.aab` em *Teste interno* e preenche a *Segurança dos dados* com o mesmo que na Apple.

## Notificações

A app recebe notificações nativas: pagamentos do Atalho, falhas, alertas de orçamento e o resumo do mês. A API envia-as diretamente para a Apple (APNs) e para a Google (Firebase Cloud Messaging).

### iPhone (APNs)

1. Em [developer.apple.com](https://developer.apple.com/account/resources/authkeys/list) › *Keys* › **+**: dá-lhe um nome, ativa **Apple Push Notifications service (APNs)** e descarrega o ficheiro `.p8` (só dá para descarregar uma vez).
2. No Render, define:
   - `APNS_KEY`: o conteúdo do `.p8`, incluindo as linhas `-----BEGIN PRIVATE KEY-----` e `-----END PRIVATE KEY-----`.
   - `APNS_KEY_ID`: o *Key ID* (10 caracteres) dessa chave.
   - `APNS_TEAM_ID`: o *Team ID*, que aparece no canto superior direito de developer.apple.com.
   - `APNS_SANDBOX=true` só enquanto testas com a app instalada pelo Xcode. As builds do TestFlight e da App Store usam produção, sem esta variável.
3. O projeto já tem a autorização de notificações (`App/App.entitlements`). Com *Automatically manage signing*, o Xcode ativa as Push Notifications no identificador da app. Confirma em *Signing & Capabilities* que aparece **Push Notifications**.

### Android (Firebase Cloud Messaging)

1. Em [console.firebase.google.com](https://console.firebase.google.com) cria um projeto e acrescenta uma app **Android** com o identificador `pt.pocket.app`.
2. Descarrega o `google-services.json` e põe-no em `android/app/`. Sem ele, a app compila mas não recebe notificações.
3. Em *Project settings* › *Service accounts* › **Generate new private key**: descarrega o JSON da conta de serviço.
4. No Render, define `FCM_SERVICE_ACCOUNT` com o conteúdo desse JSON, numa só linha. Este ficheiro é secreto: não o ponhas no Git.

Depois, na app: Perfil › Notificações › **Ativar notificações** e **Enviar notificação de teste**.

## Depois de cada alteração

1. `npm run native:sync` (compila e copia para `ios/` e `android/`).
2. Aumenta o número da versão (Xcode › General › *Version* e *Build*; Android em `android/app/build.gradle`, `versionCode` e `versionName`).
3. Arquiva e envia como acima.

O ícone e o ecrã de arranque vêm de `assets/`. Se os mudares: `npm run native:assets`.

## Atalho partilhado (registo automático num toque)

Com um atalho partilhado, quem usa a Pocket liga o Apple Pay em cerca de um minuto: carrega em **Ligar este iPhone**, depois em **Copiar chave e instalar**, e cola a chave quando o atalho a pede. Sem o link, a app mostra os passos para criar o atalho à mão.

Cria-o uma vez no teu iPhone:

1. Atalhos › **+** › nome **Pocket**.
2. Ação **Texto**: deixa vazio por agora. Vai guardar a chave.
3. Ação **Obter conteúdo do URL**:
   - URL: `https://finance-app-api-zzpn.onrender.com/ingest`
   - Método **POST**, cabeçalho `Authorization` = `Bearer ` seguido da variável *Texto* (com o espaço depois de `Bearer`).
   - Corpo **JSON**: `amount` = *Montante*, `merchant` = *Comerciante*, `card` = *Cartão ou passe*, `external_id` = *Data atual* (formato ISO 8601). Os três primeiros são propriedades da *Entrada do atalho*: toca na variável e escolhe a propriedade.
   - Antes de partilhar, testa: cria a automação abaixo para ti e faz um pagamento.
4. Nos detalhes do atalho (ⓘ) › **Configurar pergunta de importação**: escolhe o campo *Texto* do passo 2 e escreve "Cola a tua chave da Pocket".
5. Partilhar › **Copiar link do iCloud**.
6. Põe o link em `.env.production`: `VITE_SHORTCUT_URL=https://www.icloud.com/shortcuts/...` e publica.

Cada pessoa cria depois a automação (a Apple não deixa partilhar automações): Atalhos › Automação › **+** › **Transação**, escolhe os cartões, **Executar imediatamente**, ação **Executar atalho** › *Pocket*, com a *Entrada do atalho*. A app mostra este passo.

A chave nunca fica no atalho partilhado: cada pessoa cola a sua ao instalar.
