const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Caminho da pasta public
const publicPath = path.join(__dirname, 'public');

// Servidor HTTP com tratamento de requisições
const server = http.createServer((req, res) => {
  // Rota raiz: servir index.html
  if (req.url === '/') {
    const filePath = path.join(publicPath, 'index.html');
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end('Erro ao carregar página');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(content);
    });
    return;
  }

  // Servir arquivos estáticos (CSS, JS, etc)
  if (req.url.startsWith('/') && !req.url.includes('..')) {
    const filePath = path.join(publicPath, req.url);
    
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('Arquivo não encontrado');
        return;
      }

      // Definir tipo de conteúdo apropriado
      let contentType = 'text/plain';
      if (filePath.endsWith('.css')) contentType = 'text/css';
      if (filePath.endsWith('.js')) contentType = 'application/javascript';
      if (filePath.endsWith('.html')) contentType = 'text/html';

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    });
    return;
  }

  res.writeHead(404);
  res.end('Rota não encontrada');
});

// Configuração do servidor WebSocket
const wss = new WebSocket.Server({ 
  server,
  perMessageDeflate: false // Desabilitar compressão para melhor latência
});

// Lista para armazenar clientes conectados
const clients = [];

// Função para sanitizar texto (remover caracteres de controle e normalizar)
function sanitizeText(text) {
  if (typeof text !== 'string') return '';
  
  // Normalizar espaços múltiplos
  let sanitized = text.normalize('NFC');
  
  // Remover caracteres de controle
  sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '');
  
  // Remover espaços em branco extras no início e fim
  sanitized = sanitized.trim();
  
  return sanitized;
}

// Função para validar mensagem
function validateMessage(messageData) {
  // Verificar se é um objeto válido
  if (!messageData || typeof messageData !== 'object') {
    return { valid: false, error: 'Formato inválido' };
  }

  // Verificar se tem texto
  if (!messageData.text || typeof messageData.text !== 'string') {
    return { valid: false, error: 'Texto inválido' };
  }

  // Sanitizar texto
  const sanitized = sanitizeText(messageData.text);

  // Verificar se está vazio após sanitização
  if (sanitized.length === 0) {
    return { valid: false, error: 'Mensagem não pode ser vazia' };
  }

  // Verificar tamanho máximo
  if (sanitized.length > 200) {
    return { valid: false, error: 'Mensagem não pode ter mais de 200 caracteres' };
  }

  // Verificar emergency é booleano
  if (messageData.emergency !== undefined && typeof messageData.emergency !== 'boolean') {
    return { valid: false, error: 'Campo "emergency" inválido' };
  }

  // Verificar recipients - pode ser array ou undefined
  if (messageData.recipients && !Array.isArray(messageData.recipients)) {
    return { valid: false, error: 'Campo "recipients" deve ser um array' };
  }

  // Se recipients está vazio, usar "todos"
  const finalRecipients = (!messageData.recipients || messageData.recipients.length === 0) 
    ? ['todos'] 
    : messageData.recipients;

  return { valid: true, sanitizedText: sanitized, finalRecipients };
}

// Função para fazer broadcast de mensagem para todos os clientes
function broadcastAlert(messageData) {
  const alert = {
    type: 'alert',
    text: messageData.text,
    emergency: messageData.emergency || false,
    timestamp: messageData.timestamp || new Date().toISOString()
  };

  console.log(`📢 Broadcast ${alert.emergency ? '🚨 EMERGENCIAL' : '📨 normal'}:`, alert.text);

  // Enviar para todos os clientes conectados
  wss.clients.forEach((client) => {
    if (client.readyState === require('ws').OPEN) {
      client.send(JSON.stringify(alert));
    }
  });
}

// Evento: nova conexão WebSocket
wss.on('connection', (ws) => {
  console.log('Cliente conectado');
  clients.push(ws);

  // Evento: recebimento de mensagem
  ws.on('message', (data) => {
    try {
      // Parse JSON da mensagem
      const messageData = JSON.parse(data);
      console.log('Mensagem recebida:', messageData);

      // Validar mensagem
      const validation = validateMessage(messageData);
      if (!validation.valid) {
        console.warn('Mensagem inválida:', validation.error);
        ws.send(JSON.stringify({
          type: 'error',
          message: validation.error
        }));
        return;
      }

      // Enviar confirmação ao cliente
      ws.send(JSON.stringify({
        type: 'confirmation',
        message: 'A mensagem foi enviada',
        timestamp: new Date().toISOString()
      }));

      // Distribuir para todos os clientes (broadcast) com texto sanitizado
      broadcastAlert({
        text: validation.sanitizedText,
        recipients: validation.finalRecipients,
        emergency: messageData.emergency || false,
        timestamp: messageData.timestamp
      });

    } catch (error) {
      console.error('Erro ao processar mensagem:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Erro ao processar mensagem'
      }));
    }
  });

  // Evento: desconexão
  ws.on('close', () => {
    console.log('Cliente desconectado');
    const index = clients.indexOf(ws);
    if (index > -1) clients.splice(index, 1);
  });

  // Evento: erro
  ws.on('error', (error) => {
    console.error('Erro WebSocket:', error);
  });
});

// Manter conexões WebSocket vivas com ping/pong
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, 30000); // A cada 30 segundos

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });
});

// Configuração da porta
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Servidor iniciado na porta ${PORT}`);
});
