# iPhone · leitura por notificação

Use a conta administradora no app Home Assistant Companion, com notificações permitidas. No Atalhos crie **Cellarion OCR** com duas ações, nesta ordem.

1. **Tirar Foto** com a câmera traseira.
2. **Extrair Texto da Imagem** usando a foto anterior. Deixe esta ação por último.

Abra uma vaga ou o card de cadastro e selecione **Novo rótulo → iPhone · Ler por notificação**. Selecione seu iPhone e toque em **Fotografar por notificação · retorno automático**. Toque na notificação e fotografe o rótulo. Confira as sugestões ao voltar ao HA. O cadastro exige confirmação separada.

A foto permanece no iPhone. O texto circula no evento ios.shortcut_run e pode ser visto por ouvintes desse evento. O card aguarda até cinco minutos. Se a leitura falhar, preencha os campos manualmente. O nome do atalho permanece igual ao da versão 0.7.13.

# iPhone · notification scanning

Use the Home Assistant Companion app with an administrator account and notifications enabled. Create **Cellarion OCR** in Shortcuts with **Take Photo** followed by **Extract Text from Image** as the final action. Select your phone under **New wine → iPhone · Scan by notification**. Send the notification and tap it. Review suggestions before saving. The photo stays on your device. The extracted text is visible to listeners of ios.shortcut_run.

[Companion documentation](https://companion.home-assistant.io/docs/integrations/siri-shortcuts/#executing-a-shortcut-via-home-assistant-notifications)


## Diagnóstico

- Sem iPhone na lista? Confira se o Companion registrou uma ação `notify.mobile_app_...` no mesmo servidor e se as notificações estão autorizadas.
- Sem retorno? Inicie pelo aviso recebido, mantenha o nome exato do atalho e confira se a segunda ação recebe a foto. Uma execução iniciada diretamente no Atalhos não está vinculada à vaga.
- Em **Ferramentas do desenvolvedor → Eventos**, escute `ios.shortcut_run` durante um novo teste. Verifique `status`, `result` e a presença de `input.request_id`. Oculte identificadores e o texto do rótulo ao compartilhar capturas.

## Troubleshooting

- If your phone is missing, check for its `notify.mobile_app_...` action on the same server and allow notifications.
- If no text returns, launch from the new notification, check the exact shortcut name and verify that the second action receives the photo. Starting in Shortcuts directly bypasses the slot association.
- In **Developer Tools → Events**, listen for `ios.shortcut_run` during a fresh attempt. Check `status`, `result` and the presence of `input.request_id`. Redact identifiers and label text before sharing screenshots.
