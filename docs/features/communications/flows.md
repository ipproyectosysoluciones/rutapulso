---
title: Communications — Critical Flows
owner: communications-team
sources:
  - apps/frontend/src/app/features/communications/
  - docs/PRD.md
  - infrastructure/docker/
verified: 9f56310
status: current
---

# Communications — Critical Flows

## Flow 1: Outbound Message Sending (WhatsApp/Telegram/Email/SMS/Push)

```mermaid
sequenceDiagram
    participant User as User (Agent/Campaign)
    participant FE as Frontend
    participant API as Communications API
    participant Queue as Message Queue (Redis Streams)
    participant Provider as Provider (Baileys/Meta/Resend/Telegram)
    participant NATS as NATS
    participant Contact as Contact
    
    User->>FE: Compose/Send message
    FE->>API: POST /messages\n{contact_id, channel, template_id, variables}
    API->>API: Validate (contact exists, opt-in, template approved)
    API->>API: Render template with variables
    API->>Queue: Enqueue message (priority, retry config)
    API-->>FE: 202 Accepted {message_id}
    
    Queue->>Queue: Dequeue (rate limited)
    Queue->>Provider: Send via provider API
    Provider-->>Queue: Response (sent/failed)
    
    alt Success
        Queue->>Queue: Update message → SENT
        Queue->>NATS: Publish MessageSentEvent
    else Failure
        Queue->>Queue: Increment retry count
        Queue->>Queue: Schedule retry (exponential backoff)
        Queue->>NATS: Publish MessageFailedEvent
    end
    
    par Async
        NATS-->>Analytics: MessageSentEvent/MessageFailedEvent
    end
```

### Rate Limiting & Queue Management

```typescript
interface RateLimiter {
  channel: Channel;
  limits: {
    perSecond: number;
    perMinute: number;
    perHour: number;
    perDay: number;
  };
  current: {
    second: number;
    minute: number;
    hour: number;
    day: number;
  };
}

class RateLimitedQueue {
  private limiter: Map<Channel, RateLimiter>;
  
  async enqueue(message: OutboundMessage): Promise<void> {
    const limiter = this.getLimiter(message.channel);
    
    // Check limits
    if (!this.checkLimits(limiter)) {
      // Re-queue with delay
      const delay = this.calculateDelay(limiter);
      await this.scheduleRetry(message, delay);
      return;
    }
    
    // Increment counters
    this.incrementCounters(limiter);
    
    // Add to processing queue
    await this.processingQueue.add(message);
  }
  
  private checkLimits(limiter: RateLimiter): boolean {
    return (
      limiter.current.second < limiter.limits.perSecond &&
      limiter.current.minute < limiter.limits.perMinute &&
      limiter.current.hour < limiter.limits.perHour &&
      limiter.current.day < limiter.limits.perDay
    );
  }
}
```

### Provider-Specific Limits

| Provider | Channel | Per Second | Per Minute | Per Hour | Per Day |
|----------|---------|------------|------------|----------|---------|
| **Meta Business API** | WhatsApp | 30 | 1000 | 5000 | 10000 |
| **Baileys (WhatsApp Web)** | WhatsApp | 5 | 30 | 200 | 1000 |
| **Telegram Bot API** | Telegram | 30 | 1000 | 5000 | 100000 |
| **Resend** | Email | 10 | 100 | 1000 | 50000 |
| **SendGrid** | Email | 50 | 600 | 10000 | 100000 |
| **Twilio** | SMS | 1 | 30 | 500 | 10000 |
| **FCM/APNs** | Push | 100 | 1000 | 10000 | 100000 |
| **VAPID** | Web Push | 50 | 500 | 5000 | 50000 |

---

## Flow 2: Inbound Message Processing (WhatsApp/Telegram/Email)

```mermaid
sequenceDiagram
    participant Provider as Provider (Meta/Baileys/Telegram/Resend)
    participant Webhook as Webhook Endpoint
    participant API as Communications API
    participant NATS as NATS
    participant Conversation as Conversation Service
    participant Comms as Communications
    
    Provider->>Webhook: POST /webhook/{channel}\n{payload}
    Webhook->>API: Validate signature (HMAC/JWT)
    API->>API: Parse payload → Normalize message
    API->>API: Find/Create contact (by identifier)
    API->>API: Find/Create conversation
    API->>API: Create inbound message (status: DELIVERED)
    API->>NATS: Publish MessageReceivedEvent
    API-->>Webhook: 200 OK
    
    par Async
        NATS-->>Conversation: MessageReceivedEvent
        Conversation->>Conversation: Update conversation\n- last_message_at\n- status: OPEN/ASSIGNED
        NATS-->>Comms: MessageReceivedEvent
        Comms->>Comms: Real-time inbox update
        NATS-->>Automation: MessageReceivedEvent
        Automation->>Automation: Trigger workflows (keywords, intents)
    end
```

### WhatsApp Webhook (Baileys + Meta)

```typescript
// POST /webhook/whatsapp
app.post('/webhook/whatsapp', async (req, res) => {
  // 1. Verify Meta signature
  const signature = req.headers['x-hub-signature-256'];
  if (!verifyMetaSignature(req.body, signature)) {
    return res.status(401).send('Invalid signature');
  }
  
  // 2. Process each entry
  for (const entry of req.body.entry) {
    for (const change of entry.changes) {
      if (change.field === 'messages') {
        await processWhatsAppMessage(change.value);
      } else if (change.field === 'statuses') {
        await processWhatsAppStatus(change.value);
      }
    }
  }
  
  res.status(200).send('OK');
});

async function processWhatsAppMessage(value: any): Promise<void> {
  for (const msg of value.messages) {
    // Normalize message
    const normalized = {
      id: msg.id,
      from: msg.from,
      to: msg.to,
      timestamp: new Date(msg.timestamp * 1000),
      type: msg.type, // text, image, document, audio, video, location, contacts, interactive
      content: extractContent(msg),
      metadata: {
        whatsapp_id: msg.id,
        from_me: msg.from_me,
      }
    };
    
    // Process through unified pipeline
    await communicationsService.processInboundMessage({
      channel: 'WHATSAPP',
      provider: 'META',
      message: normalized,
    });
  }
}
```

### Telegram Webhook

```typescript
// POST /webhook/telegram
app.post('/webhook/telegram', async (req, res) => {
  // 1. Verify bot token (optional, via secret token in URL)
  // 2. Process update
  const update = req.body;
  
  if (update.message) {
    await processTelegramMessage(update.message);
  } else if (update.callback_query) {
    await processTelegramCallback(update.callback_query);
  } else if (update.edited_message) {
    await processTelegramEdit(update.edited_message);
  }
  
  res.status(200).send('OK');
});

async function processTelegramMessage(msg: any): Promise<void> {
  const normalized = {
    id: msg.message_id,
    from: msg.from.id.toString(),
    chat_id: msg.chat.id.toString(),
    timestamp: new Date(msg.date * 1000),
    type: getMessageType(msg), // text, photo, document, location, contact, etc.
    content: extractTelegramContent(msg),
    metadata: {
      telegram_message_id: msg.message_id,
      username: msg.from.username,
    }
  };
  
  await communicationsService.processInboundMessage({
    channel: 'TELEGRAM',
    provider: 'TELEGRAM_BOT_API',
    message: normalized,
  });
}
```

### Email Webhook (Resend/SendGrid)

```typescript
// POST /webhook/email
app.post('/webhook/email', async (req, res) => {
  // Verify webhook signature (Resend: signing secret, SendGrid: public key)
  if (!verifyEmailWebhook(req.headers, req.body)) {
    return res.status(401).send('Invalid signature');
  }
  
  for (const event of req.body.events || req.body) {
    switch (event.type) {
      case 'delivered':
        await handleEmailDelivered(event);
        break;
      case 'opened':
        await handleEmailOpened(event);
        break;
      case 'clicked':
        await handleEmailClicked(event);
        break;
      case 'bounced':
        await handleEmailBounced(event);
        break;
      case 'spam_report':
        await handleEmailSpamReport(event);
        break;
      case 'unsubscribed':
        await handleEmailUnsubscribed(event);
        break;
    }
  }
  
  res.status(200).send('OK');
});
```

---

## Flow 3: Template Management & Approval

```mermaid
sequenceDiagram
    participant Admin as Admin
    participant FE as Frontend
    participant API as Communications API
    participant NATS as NATS
    participant Meta as Meta (WhatsApp)
    
    Admin->>FE: Create template\n(name, channel, body, variables, header, footer, buttons)
    FE->>API: POST /templates\n{name, channel, category, language, body, variables, header, footer, buttons}
    API->>API: Validate (variables match body, required fields)
    API->>API: Create template (status: DRAFT)
    API-->>FE: 201 Created {template_id}
    
    Admin->>FE: Submit for approval
    FE->>API: PATCH /templates/{id}/submit
    API->>API: Submit to Meta (WhatsApp) / Internal review (others)
    API->>API: Template → PENDING_APPROVAL
    API->>NATS: Publish TemplateSubmittedEvent
    API-->>FE: 200 OK
    
    par Meta Review
        Meta->>Webhook: Template status callback\n{template_id, status: APPROVED/REJECTED}
        Webhook->>API: Update template status
        API->>NAT: Publish TemplateApproved/RejectedEvent
    end
    
    Admin->>FE: Use template in campaign
```

### Template Rendering & Validation

```typescript
interface TemplateRenderer {
  render(template: Template, variables: Record<string, string>): RenderedTemplate;
  validate(template: Template, variables: Record<string, string>): ValidationResult;
}

function renderTemplate(template: Template, variables: Record<string, string>): RenderedTemplate {
  // 1. Validate all required variables provided
  for (const variable of template.variables) {
    if (variable.required && !(variable.name in variables)) {
      throw new ValidationError(`Missing required variable: ${variable.name}`);
    }
  }
  
  // 2. Render body
  let body = template.body;
  for (const [key, value] of Object.entries(variables)) {
    body = body.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  
  // 3. Render header/footer if present
  let header = template.header ? renderTemplate(template.header, variables) : '';
  let footer = template.footer ? renderTemplate(template.footer, variables) : '';
  
  // 4. Render buttons for interactive templates
  let buttons: RenderedButton[] = [];
  if (template.buttons) {
    for (const btn of template.buttons) {
      buttons.push({
        type: btn.type, // reply, url, call, flow
        text: renderTemplate(btn.text, variables),
        payload: btn.payload ? renderTemplate(btn.payload, variables) : undefined,
        url: btn.url ? renderTemplate(btn.url, variables) : undefined,
      });
    }
  
  return { subject: template.subject, body, header, footer, buttons };
}
```

---

## Flow 4: Campaign Management & Execution

```mermaid
sequenceDiagram
    participant Marketer as Marketer
    participant FE as Frontend
    participant API as Communications API
    participant Scheduler as Campaign Scheduler
    participant Queue as Message Queue
    participant NATS as NATS
    
    Marketer->>FE: Create campaign\n(name, audience, template, schedule)
    FE->>API: POST /campaigns\n{name, channel, template_id, audience, scheduled_at}
    API->>API: Validate (template approved, audience valid)
    API->>API: Create campaign (status: DRAFT)
    API-->>FE: 201 Created {campaign_id}
    
    Marketer->>FE: Schedule or Send now
    FE->>API: PATCH /campaigns/{id}/schedule\n{scheduled_at} OR PATCH /campaigns/{id}/send-now
    
    alt Schedule
        API->>Scheduler: Schedule job at scheduled_at
        Scheduler->>Queue: At scheduled_at → Enqueue campaign
    else Send Now
        API->>Queue: Enqueue campaign immediately
    end
    
    Queue->>Queue: Process campaign
    Queue->>Queue: For each recipient:\n  - Check opt-in\n  - Render template\n  - Enqueue message
    Queue->>NATS: Publish CampaignStartedEvent
    Queue-->>Campaign: Update status → SENDING
    
    par Per Recipient
        Queue->>Queue: Render template with variables
        Queue->>Provider: Send message
        Provider-->>Queue: Response
        Queue->>Queue: Update recipient status
    end
    
    Queue->>NAT: Publish CampaignCompletedEvent
    NATS-->>Analytics: Campaign metrics
```

### Campaign Scheduler

```typescript
interface CampaignScheduler {
  schedule(campaign: Campaign): void;
  cancel(campaignId: UUID): void;
  reschedule(campaignId: UUID, newTime: Date): void;
}

// Implementation with node-cron or similar
class CronCampaignScheduler implements CampaignScheduler {
  private jobs: Map<UUID, CronJob> = new Map();
  
  schedule(campaign: Campaign): void {
    const job = new CronJob(campaign.scheduledAt, async () => {
      await this.executeCampaign(campaign.id);
    });
    job.start();
    this.jobs.set(campaign.id, job);
  }
  
  async executeCampaign(campaignId: UUID): Promise<void> {
    const campaign = await this.campaignRepo.getById(campaignId);
    if (campaign.status !== 'SCHEDULED') return;
    
    await this.campaignRepo.update(campaignId, { status: 'SENDING', startedAt: new Date() });
    await this.eventPub.publish(CampaignStartedEvent({ campaignId }));
    
    // Process in batches
    const batchSize = 100;
    let offset = 0;
    
    while (true) {
      const recipients = await this.getRecipients(campaignId, offset, batchSize);
      if (recipients.length === 0) break;
      
      for (const recipient of recipients) {
        await this.enqueueMessage(campaign, recipient);
      }
      
      offset += batchSize;
    }
    
    await this.campaignRepo.update(campaignId, { 
      status: 'SENT', 
      completedAt: new Date() 
    });
    await this.eventPub.publish(CampaignCompletedEvent({ campaignId }));
  }
}
```

### Campaign Metrics Tracking

```typescript
interface CampaignMetrics {
  sent: number;
  delivered: number;
  read: number;
  clicked: number;
  replied: number;
  failed: number;
  bounced: number;
  optedOut: number;
}

async function updateCampaignMetrics(campaignId: UUID, event: MessageEvent): Promise<void> {
  const campaign = await campaignRepo.getById(campaignId);
  const metrics = campaign.metrics as CampaignMetrics;
  
  switch (event.type) {
    case 'SENT':
      metrics.sent++;
      break;
    case 'DELIVERED':
      metrics.delivered++;
      break;
    case 'READ':
      metrics.read++;
      break;
    case 'CLICKED':
      metrics.clicked++;
      break;
    case 'REPLIED':
      metrics.replied++;
      break;
    case 'FAILED':
      metrics.failed++;
      break;
    case 'BOUNCED':
      metrics.bounced++;
      break;
    case 'OPT_OUT':
      metrics.optedOut++;
      break;
  }
  
  await campaignRepo.update(campaignId, { metrics });
}
```

---

## Flow 5: Unified Inbox & Real-time Updates

```mermaid
sequenceDiagram
    participant Agent as Agent
    participant FE as Frontend (Angular)
    participant API as Communications API
    participant NATS as NATS
    participant WS as WebSocket Server
    
    Agent->>FE: Open Unified Inbox
    FE->>WS: Connect WebSocket (auth token)
    WS-->>FE: Connected
    
    FE->>API: GET /conversations?status=OPEN,ASSIGNED,WAITING
    API-->>FE: Conversations list
    
    par Real-time Updates
        NATS-->>WS: MessageReceivedEvent
        WS-->>FE: New message
        FE->>FE: Update conversation list
        
        NATS-->>WS: ConversationStatusChangedEvent
        WS-->>FE: Update conversation status
        
        NATS-->>WS: ConversationAssignedEvent
        WS-->>FE: Update assignment
    end
    
    Agent->>FE: Reply to conversation
    FE->>API: POST /conversations/{id}/messages
    API->>API: Create outbound message
    API->>NAT: Enqueue for sending
```

### WebSocket Connection Management

```typescript
class WebSocketManager {
  private connections: Map<string, WebSocket> = new Map();
  private subscriptions: Map<string, Set<string>> = new Map(); // userId -> conversationIds
  
  async handleConnection(ws: WebSocket, userId: string): Promise<void> {
    this.connections.set(userId, ws);
    
    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      this.handleMessage(userId, msg);
    });
    
    ws.on('close', () => {
      this.connections.delete(userId);
      this.subscriptions.delete(userId);
    });
  }
  
  private handleMessage(userId: string, msg: any): void {
    switch (msg.type) {
      case 'SUBSCRIBE':
        this.subscribe(userId, msg.conversationIds);
        break;
      case 'UNSUBSCRIBE':
        this.unsubscribe(userId, msg.conversationIds);
        break;
      case 'MARK_READ':
        this.markMessagesRead(userId, msg.messageIds);
        break;
      case 'TYPING':
        this.broadcastTyping(userId, msg.conversationId);
        break;
    }
  }
  
  broadcastToConversation(conversationId: string, event: any): void {
    for (const [userId, subs] of this.subscriptions) {
      if (subs.has(conversationId)) {
        const ws = this.connections.get(userId);
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(event));
        }
      }
    }
  }
}
```

---

## Flow 6: Automated Responses & Chatbot (n8n Integration)

```mermaid
sequenceDiagram
    participant Customer as Customer
    participant API as Communications API
    participant NATS as NATS
    participant n8n as n8n Workflow
    participant FE as Frontend
    
    Customer->>API: Inbound message (WhatsApp/Telegram/Email)
    API->>API: Process inbound → Create message
    API->>NATS: Publish MessageReceivedEvent
    
    NATS-->>n8n: MessageReceivedEvent
    n8n->>n8n: Execute workflow\n- Intent classification (keywords/ML)\n- Entity extraction\n- Knowledge base lookup\n- Decision logic
    
    alt Auto-reply
        n8n->>API: POST /messages (auto-reply)
        API->>API: Create outbound message
        API->>NAT: Enqueue for sending
    else Escalate to Agent
        n8n->>API: PATCH /conversations/{id}/assign\n{agent_id: "bot-escalation"}
        API->>NATS: Publish ConversationAssignedEvent
    else Create Ticket
        n8n->>API: POST /tickets\n{conversation_id, category, priority}
    end
    
    n8n->>NATS: Publish WorkflowExecutedEvent
```

### n8n Workflow Example (Intent Classification)

```json
{
  "name": "Auto-reply Workflow",
  "nodes": [
    {
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "parameters": { "path": "inbound-message", "httpMethod": "POST" }
    },
    {
      "name": "Classify Intent",
      "type": "n8n-nodes-base.function",
      "parameters": {
        "functionCode": "const text = items[0].json.body.text.toLowerCase();\nif (text.includes('precio') || text.includes('costo')) return 'PRICING';\nif (text.includes('horario') || text.includes('hora')) return 'HOURS';\nif (text.includes('ubicacion') || text.includes('donde')) return 'LOCATION';"
      }
    },
    {
      "name": "Switch Intent",
      "type": "n8n-nodes-base.switch",
      "parameters": {
        "rules": {
          "values": ["PRICING", "HOURS", "LOCATION", "SUPPORT"]
        }
      }
    },
    {
      "name": "Pricing Reply",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "url": "https://api.rutapulso.com/messages",
        "method": "POST",
        "jsonParameters": true,
        "options": {},
        "parameters": {
          "conversation_id": "={{$json.conversation_id}}",
          "text": "Nuestros precios varían según el servicio. ¿Podrías decirme qué necesitas?"
        }
      }
    }
  ],
  "connections": {
    "Webhook": { "main": [["Classify Intent"]] },
    "Classify Intent": { "main": [["Switch Intent"]] },
    "Switch Intent": {
      "main": [
        ["Pricing Reply"],
        ["Hours Reply"],
        ["Location Reply"],
        ["Escalate to Agent"]
      ]
    }
  }
}
```

---

## Flow 6: Failover & High Availability

```mermaid
sequenceDiagram
    participant Monitor as Health Monitor
    participant Primary as Primary Provider (Meta)
    participant Fallback as Fallback Provider (Baileys)
    participant Queue as Message Queue
    participant NATS as NATS
    participant Ops as Operations Team
    
    Monitor->>Monitor: Health check every 30s\n- Provider API reachable\n- Auth valid\n- Rate limit OK\n- Webhook responsive
    
    alt Primary Unhealthy + Fallback Healthy
        Monitor->>Queue: Update active provider → FALLBACK
        Monitor->>NATS: Publish ProviderFailoverEvent
        NATS-->>Ops: Alert: Failover to Baileys
        Queue->>Queue: Re-queue pending messages to fallback
    end
    
    alt Primary Recovers
        Monitor->>Queue: Update active provider → PRIMARY
        Monitor->>NATS: Publish ProviderFailoverEvent
        NATS-->>Ops: Alert: Recovered to Meta
        Queue->>Queue: Drain fallback queue to primary
    end
```

### Provider Health Check

```typescript
interface ProviderHealth {
  healthy: boolean;
  lastCheck: Date;
  checks: {
    apiReachable: boolean;
    authValid: boolean;
    rateLimitOk: boolean;
    webhookResponsive: boolean;
    latencyMs: number;
  };
  latencyP99: number;
  errorRate: number;
}

class ProviderHealthMonitor {
  private providers: Map<string, ProviderConfig> = new Map();
  
  async checkAll(): Promise<void> {
    for (const [name, config] of this.providers) {
      const health = await this.checkProvider(config);
      const previous = this.getHealth(name);
      
      if (!health.healthy && previous?.healthy) {
        // Trigger failover
        await this.triggerFailover(name, health);
      } else if (health.healthy && !previous?.healthy) {
        // Recover
        await this.recoverProvider(name);
      }
      
      this.updateHealth(name, health);
    }
    
    private async checkProvider(config: ProviderConfig): Promise<ProviderHealth> {
      const start = Date.now();
      
      const checks = await Promise.allSettled([
        this.checkApiReachable(config),
        this.checkAuthValid(config),
        this.checkRateLimit(config),
        this.checkWebhook(config),
      ]);
      
      const healthy = checks.every(r => r.status === 'fulfilled' && r.value);
      const latencyMs = Date.now() - start;
      
      return {
        healthy: checks.every(r => r.status === 'fulfilled' && r.value),
        lastCheck: new Date(),
        checks: {
          apiReachable: checks[0].status === 'fulfilled' && checks[0].value,
          authValid: checks[1].status === 'fulfilled' && checks[1].value,
          rateLimitOk: checks[2].status === 'fulfilled' && checks[2].value,
          webhookResponsive: checks[3].status === 'fulfilled' && checks[3].value,
        },
        latencyMs,
        errorRate: await this.getErrorRate(name),
      };
    }
  }
}
```

---

## Flow 7: Analytics & Reporting

```mermaid
sequenceDiagram
    participant Job as Daily Job (02:00)
    participant Analytics as Analytics Engine
    participant DW as Data Warehouse
    participant NATS as NATS
    
    Job->>Analytics: Generate daily metrics
    Analytics->>DW: Query message logs, conversations, campaigns
    Analytics->>Analytics: Compute metrics:
      - Volume (sent, delivered, read, replied)
      - Delivery rate (delivered/sent)
      - Read rate (read/delivered)
      - Reply rate (replied/delivered)
      - Bounce rate (bounced/sent)
      - Opt-out rate
      - Avg response time (agent)
      - Resolution time (conversation)
      - Campaign ROI
    Analytics->>DW: Upsert daily metrics
    Analytics->>NATS: Publish AnalyticsComputedEvent
    NATS-->>Dashboard: Update dashboards
```

### Key Metrics Definitions

```typescript
interface CommunicationMetrics {
  // Volume
  totalSent: number;
  totalDelivered: number;
  totalRead: number;
  totalReplied: number;
  totalFailed: number;
  totalBounced: number;
  totalOptOuts: number;
  
  // Rates
  deliveryRate: number;      // delivered / sent
  readRate: number;          // read / delivered
  replyRate: number;         // replied / delivered
  failureRate: number;       // failed / sent
  bounceRate: number;        // bounced / sent
  optOutRate: number;        // opt_outs / delivered
  
  // Performance
  avgDeliveryTimeMs: number;  // sent → delivered
  avgReadTimeMs: number;      // delivered → read
  avgResponseTimeMs: number;  // inbound → agent reply
  avgResolutionTimeMs: number; // conversation open → close
  
  // By Channel
  byChannel: Record<Channel, ChannelMetrics>;
  
  // By Campaign
  byCampaign: Record<string, CampaignMetrics>;
}
```

### Dashboard Queries

```sql
-- Daily delivery rate by channel
SELECT 
  channel,
  COUNT(*) FILTER (WHERE status = 'SENT') as sent,
  COUNT(*) FILTER (WHERE status = 'DELIVERED') as delivered,
  ROUND(COUNT(*) FILTER (WHERE status = 'DELIVERED') * 100.0 / 
        NULLIF(COUNT(*) FILTER (WHERE status = 'SENT'), 0), 2) as delivery_rate
FROM messages
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY channel;

-- Agent response time
SELECT 
  u.name as agent,
  AVG(EXTRACT(EPOCH FROM (m2.created_at - m1.created_at))) * 1000 as avg_response_ms
FROM messages m1
JOIN messages m2 ON m1.conversation_id = m2.conversation_id
JOIN users u ON m2.sender_id = u.id
WHERE m1.direction = 'INBOUND'
  AND m2.direction = 'OUTBOUND'
  AND m1.created_at >= NOW() - INTERVAL '24 hours'
GROUP BY u.id, u.name;

-- Campaign ROI
SELECT 
  c.name,
  c.channel,
  COUNT(cr.id) as sent,
  SUM(CASE WHEN cr.status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered,
  SUM(CASE WHEN cr.status = 'READ' THEN 1 ELSE 0 END) as read,
  SUM(CASE WHEN cr.status = 'REPLIED' THEN 1 ELSE 0 END) as replied,
  ROUND(SUM(CASE WHEN cr.status = 'REPLIED' THEN 1 ELSE 0 END) * 100.0 / 
        NULLIF(SUM(CASE WHEN cr.status = 'DELIVERED' THEN 1 ELSE 0 END), 0), 2) as reply_rate
FROM campaigns c
JOIN campaign_recipients cr ON c.id = cr.campaign_id
WHERE c.created_at >= NOW() - INTERVAL '30 days'
GROUP BY c.id, c.name, c.channel
ORDER BY reply_rate DESC;
```

---

## Related Decisions

- [Communications Data](data.md) — Schema, Templates, Events
- [Communications States](states.md) — Message, Conversation, Template, Campaign states
- [CRM Flows](../crm/flows.md) — CRM communications integration
- [Automation Flows](../automation/flows.md) — n8n workflow triggers
- [ADR-0007](../../adr/0007-whatsapp-dual-provider.md): WhatsApp dual provider
- [ADR-0008](../../adr/0008-n8n-automation.md): n8n automation