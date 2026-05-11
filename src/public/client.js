// Cliente WebSocket - configuração

let ws;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_INTERVAL = 3000; // 3 segundos

// Rate limiting
let lastMessageTime = 0;
const MESSAGE_INTERVAL = 10000; // 10 segundos entre mensagens (conforme requisitos)
const ALERT_DURATION = 72 * 60 * 60 * 1000; // 72 horas em milissegundos

// Inicializar conexão WebSocket
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${protocol}//${window.location.host}`;
  
  ws = new WebSocket(url);

  ws.onopen = () => {
    console.log('✓ Conectado ao servidor');
    reconnectAttempts = 0;
    updateConnectionStatus('connected');
  };

  ws.onmessage = (event) => {
    try {
      const response = JSON.parse(event.data);
      console.log('Resposta do servidor:', response);

      // Processar confirmação de mensagem enviada
      if (response.type === 'confirmation') {
        showFeedback('✓ ' + response.message, 'success');
      }

      // Processar erro do servidor
      if (response.type === 'error') {
        showFeedback('✗ Erro: ' + response.message, 'error');
      }

      // Receber alertas em tempo real
      if (response.type === 'alert') {
        console.log(`📢 Alerta ${response.emergency ? '🚨 EMERGENCIAL' : '📨 normal'} recebido:`, response.text);
        displayAlert(response.text, response.emergency, response.timestamp);
      }

    } catch (error) {
      console.error('Erro ao processar resposta:', error);
    }
  };

  ws.onerror = (error) => {
    console.error('✗ Erro na conexão:', error);
    updateConnectionStatus('disconnected');
  };

  ws.onclose = () => {
    console.log('✗ Desconectado do servidor');
    updateConnectionStatus('disconnected');
    attemptReconnect();
  };
}

// Tentar reconectar ao servidor
function attemptReconnect() {
  if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
    reconnectAttempts++;
    console.log(`Tentando reconectar... (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
    setTimeout(() => {
      initWebSocket();
    }, RECONNECT_INTERVAL);
  } else {
    console.error('Falha ao conectar. Máximo de tentativas atingido.');
  }
}

// Atualizar status de conexão
function updateConnectionStatus(status) {
  const statusElement = document.getElementById('connection-status');
  if (status === 'connected') {
    statusElement.textContent = '🟢 Conectado';
    statusElement.classList.remove('disconnected');
    statusElement.classList.add('connected');
    document.getElementById('send-button').disabled = false;
  } else {
    statusElement.textContent = '🔴 Desconectado';
    statusElement.classList.remove('connected');
    statusElement.classList.add('disconnected');
    document.getElementById('send-button').disabled = true;
  }
}

// Atualizar contagem de caracteres
function updateCharCount() {
  const input = document.getElementById('message-input');
  const count = document.getElementById('char-count');
  count.textContent = `${input.value.length}/200 caracteres`;
}

// Validar mensagem
function validateMessage(text) {
  // Verificar tipo de dado
  if (typeof text !== 'string') {
    return { valid: false, error: 'Mensagem deve ser um texto' };
  }

  // Verificar se está vazio
  if (!text || text.trim().length === 0) {
    return { valid: false, error: 'Mensagem não pode ser vazia' };
  }

  // Verificar tamanho mínimo (pelo menos 1 caractere após trim)
  if (text.trim().length < 1) {
    return { valid: false, error: 'Mensagem não pode conter apenas espaços' };
  }

  // Verificar tamanho máximo
  if (text.length > 200) {
    return { valid: false, error: 'Mensagem não pode ter mais de 200 caracteres' };
  }

  // Verificar caracteres de controle (exceto quebra de linha)
  if (/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/.test(text)) {
    return { valid: false, error: 'Mensagem contém caracteres inválidos' };
  }

  return { valid: true };
}

// Enviar mensagem via WebSocket
function sendMessage(text, recipients, alertType) {
  // Validar antes de enviar
  const validation = validateMessage(text);
  if (!validation.valid) {
    showFeedback(validation.error, 'error');
    return;
  }

  // Verificar rate limiting
  const now = Date.now();
  const timeSinceLastMessage = now - lastMessageTime;
  
  if (timeSinceLastMessage < MESSAGE_INTERVAL) {
    const secondsRemaining = Math.ceil((MESSAGE_INTERVAL - timeSinceLastMessage) / 1000);
    showFeedback(`Aguarde ${secondsRemaining}s antes de enviar outra mensagem`, 'error');
    return;
  }

  // Verificar conexão
  if (ws.readyState !== WebSocket.OPEN) {
    showFeedback('Conexão não estabelecida. Aguarde...', 'error');
    return;
  }

  // Se nenhum destinatário selecionado, usar "todos"
  const finalRecipients = recipients.length === 0 ? ['todos'] : recipients;
  const isEmergency = alertType === 'emergency';

  // Preparar dados da mensagem
  const message = {
    type: 'alert',
    text: text.trim(),
    recipients: finalRecipients,
    emergency: isEmergency,
    timestamp: new Date().toISOString()
  };

  try {
    // Enviar via WebSocket
    ws.send(JSON.stringify(message));
    console.log('Mensagem enviada:', message);
    lastMessageTime = Date.now();
    showFeedback('✓ Mensagem enviada com sucesso', 'success');
    
    // Limpar formulário
    document.getElementById('message-input').value = '';
    document.getElementById('recipients-select').selectedIndex = -1;
    document.querySelector('input[name="alert-type"][value="normal"]').checked = true;
    updateCharCount();
    
    // Desabilitar botão temporariamente
    const sendButton = document.getElementById('send-button');
    sendButton.disabled = true;
    setTimeout(() => {
      if (ws.readyState === WebSocket.OPEN) {
        sendButton.disabled = false;
      }
    }, MESSAGE_INTERVAL);
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error);
    showFeedback('Erro ao enviar mensagem', 'error');
  }
}

// Mostrar feedback ao usuário
function showFeedback(message, type) {
  const feedbackElement = document.getElementById('send-feedback');
  feedbackElement.textContent = message;
  feedbackElement.className = `send-feedback ${type}`;
  
  // Limpar feedback após 4 segundos
  setTimeout(() => {
    feedbackElement.textContent = '';
    feedbackElement.className = 'send-feedback';
  }, 4000);
}

// Formatar timestamp para hora legível
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

// Tocar som de alerta usando Web Audio API
function playAlertSound(isEmergency) {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    if (isEmergency) {
      // Som urgente para alertas emergenciais: 2 bips rápidos em frequência alta
      playBeep(audioContext, 800, 0.2, 100); // Frequência: 800Hz, Volume: 0.2, Duração: 100ms
      setTimeout(() => playBeep(audioContext, 800, 0.2, 100), 150);
      setTimeout(() => playBeep(audioContext, 1000, 0.25, 200), 300);
    } else {
      // Som suave para alertas normais: 1 bip em frequência média
      playBeep(audioContext, 600, 0.15, 150);
    }
  } catch (error) {
    console.warn('Não foi possível reproduzir som:', error);
  }
}

// Helper para tocar um beep individual
function playBeep(audioContext, frequency, volume, duration) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  
  gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration / 1000);
}

// Exibir notificação do navegador
function showBrowserNotification(title, options = {}) {
  // Verificar permissão de notificação
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      icon: '🔔',
      badge: '📢',
      tag: 'alert-notification',
      ...options
    });
  }
}

// Solicitar permissão de notificação ao inicializar
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().then((permission) => {
      if (permission === 'granted') {
        console.log('✓ Permissão de notificação concedida');
      }
    });
  }
}

// Exibir alerta na interface
function displayAlert(text, isEmergency, timestamp) {
  const container = document.getElementById('alerts-container');

  // Remover mensagem vazia se existir
  const emptyState = container.querySelector('.empty-state');
  if (emptyState) {
    emptyState.remove();
  }

  // Criar elemento do alerta
  const alertElement = document.createElement('div');
 alertElement.className = `alert-item ${isEmergency ? 'emergency' : 'normal'}`;

alertElement.innerHTML = `
  <div class="alert-left">
    <div class="alert-logo">
      IF
    </div>
  </div>

  <div class="alert-content">
    <div class="alert-title">
      Coordenação Pedagógica RL
    </div>

    <div class="alert-message">
      ${text}
    </div>
  </div>                                      

  <div class="alert-icon">
    ${isEmergency ? '⚠' :  ' '}
  </div>
`;

  // **TOCAR SOM DE ALERTA**
  playAlertSound(isEmergency);

  // **EXIBIR NOTIFICAÇÃO DO NAVEGADOR**
  if (isEmergency) {
    showBrowserNotification('🚨 ALERTA EMERGENCIAL', {
      body: text,
      tag: 'emergency-alert',
      requireInteraction: true // Mantém notificação até usuário interagir
    });
  } else {
    showBrowserNotification('📢 Novo Alerta', {
      body: text
    });
  }

  // Inserir alerta no início (alertas emergenciais ficam primeiro)
  if (isEmergency) {
    // Emergenciais sempre no topo
    container.insertBefore(alertElement, container.firstChild);
  } else {
    // Normais após os emergenciais
    const firstNormal = Array.from(container.children)
      .find(el => !el.classList.contains('emergency'));
    
    if (firstNormal) {
      container.insertBefore(alertElement, firstNormal);
    } else {
      container.appendChild(alertElement);
    }
  }

  // Remover alerta após 72 horas
  const alertId = setTimeout(() => {
    alertElement.style.opacity = '0';
    alertElement.style.transform = 'translateY(10px)';
    alertElement.style.transition = 'all 0.3s ease-out';
    
    setTimeout(() => {
      alertElement.remove();
      
      // Se não há mais alertas, mostrar mensagem vazia
      if (container.children.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-state';
        emptyMessage.textContent = 'Nenhuma mensagem no momento';
        container.appendChild(emptyMessage);
      }
    }, 300);
  }, ALERT_DURATION);

  // Permitir remover alerta manualmente se clicar
  alertElement.addEventListener('click', () => {
    clearTimeout(alertId);
    alertElement.style.opacity = '0';
    alertElement.style.transform = 'translateY(10px)';
    alertElement.style.transition = 'all 0.3s ease-out';
    
    setTimeout(() => {
      alertElement.remove();
      
      // Se não há mais alertas, mostrar mensagem vazia
      if (container.children.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-state';
        emptyMessage.textContent = 'Nenhuma mensagem no momento';
        container.appendChild(emptyMessage);
      }
    }, 300);
  });

  // Auto scroll para o alerta mais novo
  container.scrollTop = 0;
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', () => {
  initWebSocket();
  requestNotificationPermission();
  
  // Atualizar contagem de caracteres em tempo real
  const messageInput = document.getElementById('message-input');
  messageInput.addEventListener('input', updateCharCount);
  
  // Configurar listener do formulário
  const messageForm = document.getElementById('message-form');
  messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const text = document.getElementById('message-input').value;
    const recipientsSelect = document.getElementById('recipients-select');
    const recipients = Array.from(recipientsSelect.selectedOptions).map(opt => opt.value);
    const alertType = document.querySelector('input[name="alert-type"]:checked').value;
    
    sendMessage(text, recipients, alertType);
  });
});
