# Cellarion Extended

<img src="custom_components/cellarion_extended/brand/icon.png" alt="Cellarion Extended" width="96">

**Integração e cards para Home Assistant.** Visualize racks, encontre harmonizações e gerencie garrafas. Projeto independente para cellarion.app. Requer [ha-cellarion](https://github.com/jagduvi1/ha-cellarion).

[English](README.md)

## O que o projeto faz

- Reproduz racks retangulares e armários com prateleiras de larguras diferentes.
- Alterna a cor das garrafas entre tipo de vinho e maturidade.
- Mostra o rótulo quando disponível, a safra e o período de consumo.
- Pesquisa até três harmonizações entre as garrafas disponíveis, usando os pratos do perfil e priorizando maturidade e nota nos empates.
- Permite cadastrar garrafas de 750 ml, posicionar, mover e registrar consumo com confirmação. A câmera sugere campos por reconhecimento local de texto.

## Instalação

1. Configure a [integração original](https://github.com/jagduvi1/ha-cellarion) e confirme que a ação `cellarion.get_bottles` retorna o inventário. Copie o valor de `cellars[].id` da adega desejada. Não use o valor de `entry_id` como ID da adega.
2. Abra **HACS → ⋮ → Repositórios personalizados**. Cole `https://github.com/WillianContrimas/Cellarion-extended-HA` e selecione **Integração**. Baixe Cellarion Extended. Para instalar manualmente, copie somente a pasta completa `custom_components/cellarion_extended` para `/config/custom_components/`.
3. Reinicie o Home Assistant. Em **Configurações → Dispositivos e serviços → Adicionar integração**, procure Cellarion Extended. Informe o ID e um token pessoal do Cellarion com permissão `read`. Para cadastro e movimentação, inclua `write`. O consumo usa a permissão `consume` da integração original.
4. Em **Configurações → Painéis → Recursos**, cadastre **uma única vez** o módulo JavaScript `/cellarion_extended/cellarion.js?v=1.0.1`. Recarregue o navegador.
5. Confira a entidade `sensor.cellarion_extended_racks`. O estado indica o número de racks. Adicione um cartão manual e substitua o nome pelo do seu rack.

```yaml
type: custom:cellarion-rack
rack: Rack 1
geometry_entity: sensor.cellarion_extended_racks
```

## Ler um rótulo com o iPhone

O cadastro manual e a busca de rótulos funcionam sem atalho. Para fotografar, entre no app Home Assistant Companion no iPhone com a mesma conta administradora do painel e permita as notificações desse servidor.

1. Abra o aplicativo **Atalhos** no iPhone, toque em **+** e dê ao atalho o nome exato `Cellarion OCR`.
2. Adicione **Tirar Foto**. Escolha uma foto, a câmera traseira e a prévia da câmera.
3. Adicione **Extrair Texto da Imagem**. Confira se a entrada é a variável azul **Foto** da ação anterior. Deixe essa ação por último. O Companion usa o resultado automaticamente.
4. Salve o atalho. No Home Assistant, abra uma vaga do rack ou o card de cadastro. Selecione **Novo rótulo → iPhone · Ler por notificação**.
5. Escolha seu iPhone e toque em **Fotografar por notificação · retorno automático**. Toque na **nova notificação** para iniciar o atalho, permita o acesso à câmera e fotografe a frente do rótulo.
6. Ao voltar ao painel, confira o texto reconhecido. Toque nas sugestões para indicar produtor, vinho, uvas e safra. Complete os campos, escolha o tipo e toque em **Revisar cadastro**. Confirme somente após conferir os dados.

Para testar sem cadastrar, pare na revisão. Consulte [diagnóstico e privacidade](VISION.md) se a notificação ou o texto não chegar. O iPhone envia o texto reconhecido ao Home Assistant. Não é preciso contratar uma API de IA.

## Atualizar para a versão 1.0.1

Faça backup do Home Assistant. Atualize o Cellarion Extended pelo HACS ou substitua a pasta completa da integração na instalação manual. Reinicie o HA, edite o recurso JavaScript existente conforme o passo 4 da instalação e recarregue o painel. Remova cartões de teste e recursos duplicados. O atalho de duas ações da 0.7.13 continua válido. Se o atalho antigo tiver Dicionário, Executar ação ou Abrir App, deixe somente as duas ações acima.

Para vinhos de sobremesa, escolha **Late Harvest · Sobremesa**. O catálogo usa o tipo `dessert`. Ao informar um preço em BRL, preencha a cotação em reais por dólar e confira o valor convertido em USD antes de salvar.

## Cards

| Tipo | Uso |
| --- | --- |
| `custom:cellarion-rack` | Nome exato ou ID em `rack`, sensor em `geometry_entity`. Para esconder o cadastro pelo rack, use `allow_add: false`. |
| `custom:cellarion-pairing` | Experimente “risoto de cogumelos” ou “cordeiro assado”. |
| `custom:cellarion-summary` | Total, compras com preço informado e avaliações na escala de cinco. |
| `custom:cellarion-chart` | Selecione `view: type`, `phase`, `region` ou `maturity`. |
| `custom:cellarion-add` | Cadastro avulso sem posição. |

Veja o [exemplo de painel](painel.yaml). Ajuste os nomes. Para várias contas, indique o `entry_id` da integração original nos cards. O painel consulta o inventário a cada minuto e o sensor consulta a geometria a cada 15 minutos.

## Limitações e segurança

A integração usa exclusivamente o serviço hospedado em cellarion.app. Requer uma versão da integração original que ofereça o inventário e uma API com suporte a racks. Formatos modulares e outras geometrias especiais não são suportados. A busca usa palavras-chave locais, sem IA externa. A câmera depende do dispositivo, não armazena a foto no cadastro e pode errar a identificação.

As operações de escrita da interface exigem administrador. Cadastro e posicionamento são operações separadas. Se a segunda falhar, confira o inventário e procure a opção **Já cadastrada** antes de tentar outra vaga. O consumo altera a adega real. Nunca cole tokens no YAML do painel, em issues ou em logs públicos. Proteja os backups do Home Assistant.

## Desenvolvimento

O código distribuído fica em `custom_components/cellarion_extended/`, inclusive `www/cellarion.js`. Rode `python tools/check.py` e `node --test tests/cards.cjs`. O fluxo Validate executa também os validadores HACS e Hassfest no GitHub. Consulte [PUBLISHING.md](PUBLISHING.md) e [THIRD_PARTY.md](THIRD_PARTY.md).

## Licença

[MIT](LICENSE) para o código próprio.

## Cadastro e busca

Digite os dados ou use [a leitura por notificação do iPhone](VISION.md). Em **Buscar rótulo existente**, digite parte do produtor ou do vinho. A ordem das palavras e os acentos são opcionais. Toque em um rótulo para cadastrar uma nova garrafa. Em uma vaga, **Já cadastrada** posiciona uma garrafa sem criar outra. Confira a safra antes de confirmar.
