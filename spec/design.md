## Arquitetura

O sistema utiliza arquitetura cliente-servidor em rede local.

* Cliente: navegador (HTML + JS)

* Servidor: Node.js

*  Comunicação: WebSocket com uso de servidores Broadcast

## Cliente
* Interface de envio de alertas

* Exibição de mensagens

* Notificação audiovisual

## Servidor
* Recebe mensagens

* Valida mensagens

* Distribui para todos os clientes

## WebSocket
* Comunicação em tempo real, mantendo uma conexão estável e em tempo real.

## Node.Js
* atua na validação de mensagens e permite o fucionamento do JS de forma que independe a o navegador.

## Broadcast
* técnica um-pra-muito que recebe mensagens do servidor e envia para os demais que estão na conexão das redes da instituição.

## Fluxo de funcionamento

1. Usuário digita mensagem
2. Cliente envia via WebSocket
3. Servidor recebe
4. Servidor valida
5. Servidor envia para todos
6. Clientes recebem o alerta

