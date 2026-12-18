# Cellarion Extended

<img src="custom_components/cellarion_extended/brand/icon.png" alt="Cellarion Extended" width="96">

**Home Assistant integration and Lovelace cards for Cellarion.** Visualize wine racks, find food pairings and manage bottles. Independent community project for cellarion.app. Requires [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). Card interface in Brazilian Portuguese.

## O que o projeto faz

- Reproduz racks retangulares e armários com prateleiras de larguras diferentes.
- Alterna a cor das garrafas entre tipo de vinho e maturidade.
- Mostra o rótulo quando disponível, a safra e o período de consumo.
- Pesquisa até três harmonizações entre as garrafas disponíveis, usando os pratos do perfil e priorizando maturidade e nota nos empates.
- Permite cadastrar garrafas de 750 ml, posicionar, mover e registrar consumo com confirmação. A câmera sugere campos por reconhecimento local de texto.

## Instalação

1. Configure a [integração original](https://github.com/jagduvi1/ha-cellarion) e confirme que a ação `cellarion.get_bottles` retorna o inventário. Copie o valor de `cellars[].id` da adega desejada. Não use o valor de `entry_id` como ID da adega.
2. Após a publicação, abra **HACS → ⋮ → Repositórios personalizados**. Cole `https://github.com/WillianContrimas/Cellarion-extended-HA` e selecione **Integração**. Baixe Cellarion Extended. Para instalar manualmente, copie somente a pasta completa `custom_components/cellarion_extended` para `/config/custom_components/`.
3. Reinicie o Home Assistant. Em **Configurações → Dispositivos e serviços → Adicionar integração**, procure Cellarion Extended. Informe o ID e um token pessoal do Cellarion com permissão `read`. Para cadastro e movimentação, inclua `write`. O consumo usa a permissão `consume` da integração original.
4. Em **Configurações → Painéis → Recursos**, cadastre **uma única vez** o módulo JavaScript `/cellarion_extended/cellarion.js?v=0.7.0`. Recarregue o navegador.
5. Confira a entidade `sensor.cellarion_extended_racks`. O estado indica o número de racks. Adicione um cartão manual e substitua o nome pelo do seu rack.

```yaml
type: custom:cellarion-rack
rack: Rack 1
geometry_entity: sensor.cellarion_extended_racks
```

### Atualização da série 0.5 ou 0.6

Faça backup. Substitua a pasta da integração inteira, incluindo a nova subpasta `www`. Reinicie e **edite** o recurso anterior `/local/cellarion.js` para usar o endereço do passo 4. Não cadastre dois módulos. Não é preciso atualizar arquivos em `/config/www` nem recriar a configuração existente.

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

A versão 0.7.0 está em validação. Usa exclusivamente o serviço hospedado em cellarion.app. Requer uma versão da integração original que ofereça o inventário e uma API com suporte a racks. Formatos modulares e outras geometrias especiais não são suportados. A busca usa palavras-chave locais, sem IA externa. A câmera depende do dispositivo, não armazena a foto no cadastro e pode errar a identificação.

As operações de escrita da interface exigem administrador. Cadastro e posicionamento são operações separadas. Se a segunda falhar, confira o inventário e procure a opção **Já cadastrada** antes de tentar outra vaga. O consumo altera a adega real. Nunca cole tokens no YAML do painel, em issues ou em logs públicos. Proteja os backups do Home Assistant.

## Desenvolvimento

O código distribuído fica em `custom_components/cellarion_extended/`, inclusive `www/cellarion.js`. Rode `python tools/check.py` e `node --test tests/cards.cjs`. O fluxo Validate executa também os validadores HACS e Hassfest no GitHub. Consulte [PUBLICACAO.md](PUBLICACAO.md) e [THIRD_PARTY.md](THIRD_PARTY.md).

## Licença

[MIT](LICENSE) para o código próprio. Os componentes de OCR mantêm suas [licenças originais](THIRD_PARTY.md).
