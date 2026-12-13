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

## Depois de cada alteração

1. `npm run native:sync` (compila e copia para `ios/` e `android/`).
2. Aumenta o número da versão (Xcode › General › *Version* e *Build*; Android em `android/app/build.gradle`, `versionCode` e `versionName`).
3. Arquiva e envia como acima.

O ícone e o ecrã de arranque vêm de `assets/`. Se os mudares: `npm run native:assets`.
