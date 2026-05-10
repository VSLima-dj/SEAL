 
## Objetivo
* Permitir o envio de alertas em tempo real entre dispositivos conectados na mesma rede, complementando sistemas institucionais como o SUAP com comunicação rápida e emergencial.

## Usuários
* Professores
* Servidores da instituição (técnicos, faxineiros, etc)

## Requisitos funcionais?

* O sistema deve permitir o envio de mensagens para o sistema.

* O sistema deve distribuir a mensagem para todos os dispositivos .cadastrados no sistema educacional, ou conectados na rede.

* O sistema deve exibir as mensagens em tempo real.

* O sistema priorizar mensagens emergenciais.


* O sistema deve mandar notificações audiovisuais para o dispositivo

* mensagens emergenciais devem exibir notificações mais chamativas

* O sistema deve, após o envio da mensagem, receber um alert com a mensagem "A mensagem foi enviada".


## Requisitos não funcionais?
* Deve possuir um envio rápido

* Tempo de 10 segundos até o envio da próxima mensagem

* Mensagens emergenciais aparecem primeiro

## Regras
* A mensagem não pode ser vázia

* No máximo 200 caracteres

* A mensagem deve ser tipo texto ("string")

## Critérios de aceite
* A o enviar mensagens consideradas inválidas, o sistema não a enviará ao servidor.

* O sistema deve fucionar na rede cadastrada, ou na rede local

* A mensagem enviada deve ser exibida em tempo real, para todos os dispositivos.

* Os alertas permanecem na tela por 10 segundos

* Mensagens emergenciais devem aparecer primeiro antes das demais