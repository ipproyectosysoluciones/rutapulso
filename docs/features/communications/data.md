---
title: Communications — Data Model
owner: communications-team
sources:
  - apps/frontend/src/app/features/communications/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Communications — Data Model

## Entity-Relationship (ER Diagram)

```mermaid
erDiagram
    TENANT ||--o{ CONVERSATION : owns
    TENANT ||--o{ MESSAGE : owns
    TENANT ||--o{ TEMPLATE : owns
    TENANT ||--o{ CHANNEL_CONFIG : owns
    TENANT ||--o{ CONTACT : owns
    TENANT ||--o{ CAMPAIGN : owns
    TENANT ||--o{ CAMPAIGN_RECIPIENT : owns
    TENANT ||--o{ MESSAGE_LOG : owns
    
    CONVERSATION ||--o{ MESSAGE : contains
    CONTACT ||--o{ CONVERSATION : participates
    CONTACT ||--o{ MESSAGE_LOG : receives
    CAMPAIGN ||--o{ CAMPAIGN_RECIPIENT : targets
    TEMPLATE ||--o{ MESSAGE : uses
    CHANNEL_CONFIG ||--o{ MESSAGE : uses
    
    CONVERSATION {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid contact_id FK
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH|IN_APP"
        string status "OPEN|ASSIGNED|WAITING|CLOSED|ARCHIVED"
        uuid assigned_to FK
        string subject
        integer priority "LOW|NORMAL|HIGH|URGENT"
        jsonb tags
        timestamp last_message_at
        timestamp created_at
        timestamp updated_at
    }
    
    MESSAGE {
        uuid id PK
        uuid tenant_id FK
        uuid conversation_id FK
        uuid contact_id FK
        string direction "INBOUND|OUTBOUND"
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH|IN_APP"
        string type "TEXT|IMAGE|DOCUMENT|AUDIO|VIDEO|LOCATION|CONTACT|TEMPLATE|INTERACTIVE"
        text content
        jsonb metadata "template_vars, media_urls, quick_replies"
        string status "QUEUED|SENT|DELIVERED|READ|FAILED|BOUNCED"
        uuid template_id FK
        jsonb provider_data "message_id, provider, timestamps"
        timestamp sent_at
        timestamp delivered_at
        timestamp read_at
        timestamp failed_at
        string error_code
        string error_message
        timestamp created_at
        timestamp updated_at
    }
    
    CONVERSATION_PARTICIPANT {
        uuid id PK
        uuid tenant_id FK
        uuid conversation_id FK
        uuid contact_id FK
        uuid user_id FK
        string role "CUSTOMER|AGENT|BOT|SUPERVISOR"
        timestamp joined_at
        timestamp left_at
    }
    
    TEMPLATE {
        uuid id PK
        uuid tenant_id FK
        string name UK
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH"
        string category "UTILITY|MARKETING|AUTHENTICATION|SERVICE"
        string language "es-CO|es-CL|es-MX|es-AR|en"
        string subject
        text body
        jsonb variables "name, type, required, example"
        string header
        string footer
        jsonb buttons "text, payload, url"
        boolean approved "Meta approval for WhatsApp"
        string approval_status "PENDING|APPROVED|REJECTED"
        string rejection_reason
        boolean active
        timestamp created_at
        timestamp updated_at
    }
    
    CHANNEL_CONFIG {
        uuid id PK
        uuid tenant_id FK
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH|IN_APP"
        string provider "BAILEYS|META|RESEND|SENDGRID|TWILIO|FCM|APNS|VAPID"
        jsonb config "api_keys, webhook_urls, phone_numbers"
        boolean active
        boolean primary
        jsonb fallback_config "failover provider"
        timestamp created_at
        timestamp updated_at
    }
    
    CONTACT {
        uuid id PK
        uuid tenant_id FK
        string external_id "phone, email, user_id"
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH"
        string identifier "phone_number, email, user_id, chat_id"
        string name
        string avatar_url
        jsonb attributes "tags, segments, preferences"
        jsonb opt_in "channel: true/false"
        timestamp last_seen_at
        timestamp created_at
        timestamp updated_at
    }
    
    CAMPAIGN {
        uuid id PK
        uuid tenant_id FK
        string name
        string description
        string channel "WHATSAPP|TELEGRAM|EMAIL|SMS|PUSH|MULTI"
        uuid template_id FK
        jsonb audience "segment_id, filters, contact_ids[]"
        string status "DRAFT|SCHEDULED|SENDING|SENT|PAUSED|COMPLETED|FAILED"
        timestamp scheduled_at
        timestamp started_at
        timestamp completed_at
        jsonb metrics "sent, delivered, read, clicked, replied, failed"
        uuid created_by FK
        timestamp created_at
        timestamp updated_at
    }
    
    CAMPAIGN_RECIPIENT {
        uuid id PK
        uuid tenant_id FK
        uuid campaign_id FK
        uuid contact_id FK
        string status "PENDING|SENT|DELIVERED|READ|CLICKED|REPLIED|FAILED|OPT_OUT"
        timestamp sent_at
        timestamp delivered_at
        timestamp read_at
        timestamp clicked_at
        timestamp replied_at
        timestamp failed_at
        string error_message
        timestamp created_at
    }
    
    MESSAGE_LOG {
        uuid id PK
        uuid tenant_id FK
        uuid message_id FK
        uuid contact_id FK
        string event "QUEUED|SENT|DELIVERED|READ|CLICKED|REPLIED|FAILED|BOUNCED|OPT_OUT"
        jsonb details "provider_response, error, latency"
        timestamp occurred_at
    }
```

## Data Dictionary

### Conversation (Conversación)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `customer_id` | UUID | Customer | FK → customers (nullable) | - | System |
| `contact_id` | UUID | Contact | FK → contacts | - | System |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH, IN_APP | - | System |
| `status` | VARCHAR(20) | Status | OPEN, ASSIGNED, WAITING, CLOSED, ARCHIVED | - | System/User |
| `assigned_to` | UUID | Assigned agent | FK → users (nullable) | - | System |
| `subject` | VARCHAR(200) | Subject | Text | - | User/API |
| `priority` | VARCHAR(10) | Priority | LOW, NORMAL, HIGH, URGENT | - | User/API |
| `tags` | JSONB | Tags | ["support", "billing", "technical"] | - | User/API |
| `last_message_at` | TIMESTAMPTZ | Last message | ISO 8601 UTC | - | System |
| `created_at` | TIMESTAMPTZ | Creation | ISO 8601 UTC | - | System |
| `updated_at` | TIMESTAMPTZ | Last update | ISO 8601 UTC | - | System |

### Message (Mensaje)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `conversation_id` | UUID | Conversation | FK → conversations | - | System |
| `contact_id` | UUID | Contact | FK → contacts | - | System |
| `direction` | VARCHAR(10) | Direction | INBOUND, OUTBOUND | - | System |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH, IN_APP | - | System |
| `type` | VARCHAR(20) | Type | TEXT, IMAGE, DOCUMENT, AUDIO, VIDEO, LOCATION, CONTACT, TEMPLATE, INTERACTIVE | - | System |
| `content` | TEXT | Content | Text | - | System |
| `metadata` | JSONB | Metadata | {template_vars, media_urls, quick_replies} | - | System |
| `status` | VARCHAR(20) | Status | QUEUED, SENT, DELIVERED, READ, FAILED, BOUNCED | - | System |
| `template_id` | UUID | Template | FK → templates (nullable) | - | System |
| `provider_data` | JSONB | Provider data | {message_id, provider, timestamps} | - | System |
| `sent_at` | TIMESTAMPTZ | Sent time | ISO 8601 UTC | - | System |
| `delivered_at` | TIMESTAMPTZ | Delivered time | ISO 8601 UTC | - | System |
| `read_at` | TIMESTAMPTZ | Read time | ISO 8601 UTC | - | System |
| `failed_at` | TIMESTAMPTZ | Failed time | ISO 8601 UTC | - | System |
| `error_code` | VARCHAR(50) | Error code | Provider error code | - | System |
| `error_message` | TEXT | Error message | Text | - | System |

### Template (Plantilla)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(100) | Template name | Unique per tenant | - | User/API |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH | - | User/API |
| `category` | VARCHAR(20) | Category | UTILITY, MARKETING, AUTHENTICATION, SERVICE | - | User/API |
| `language` | VARCHAR(10) | Language | es-CO, es-CL, es-MX, es-AR, en | - | User/API |
| `subject` | VARCHAR(200) | Subject | For email | - | User/API |
| `body` | TEXT | Body template | Template with {{variables}} | - | User/API |
| `variables` | JSONB | Variables | [{name, type, required, example}] | - | User/API |
| `header` | TEXT | Header | For WhatsApp/Email | - | User/API |
| `footer` | TEXT | Footer | For WhatsApp/Email | - | User/API |
| `buttons` | JSONB | Buttons | [{text, payload, url}] | - | User/API |
| `approved` | BOOLEAN | Approved | Meta approval for WhatsApp | - | System |
| `approval_status` | VARCHAR(20) | Approval | PENDING, APPROVED, REJECTED | - | System |
| `rejection_reason` | TEXT | Rejection reason | Text | - | System |
| `active` | BOOLEAN | Active | true/false | - | User/API |

### ChannelConfig (Configuración de Canal)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH, IN_APP | - | System |
| `provider` | VARCHAR(30) | Provider | BAILEYS, META, RESEND, SENDGRID, TWILIO, FCM, APNS, VAPID | - | User/API |
| `config` | JSONB | Config | {api_keys, webhook_urls, phone_numbers} | - | User/API |
| `active` | BOOLEAN | Active | true/false | - | User/API |
| `primary` | BOOLEAN | Primary | true/false | - | User/API |
| `fallback_config` | JSONB | Fallback | Failover provider config | - | User/API |

### Contact (Contacto)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `external_id` | VARCHAR(100) | External ID | Phone, email, user_id | - | User/API |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH | - | System |
| `identifier` | VARCHAR(100) | Identifier | Phone, email, user_id, chat_id | - | User/API |
| `name` | VARCHAR(200) | Name | Text | - | User/API |
| `avatar_url` | VARCHAR(500) | Avatar URL | URL | - | User/API |
| `attributes` | JSONB | Attributes | {tags, segments, preferences} | - | User/API |
| `opt_in` | JSONB | Opt-in | {channel: true/false} | - | User/API |
| `last_seen_at` | TIMESTAMPTZ | Last seen | ISO 8601 UTC | - | System |

### Campaign (Campaña)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `name` | VARCHAR(200) | Name | Text | - | User/API |
| `description` | TEXT | Description | Text | - | User/API |
| `channel` | VARCHAR(20) | Channel | WHATSAPP, TELEGRAM, EMAIL, SMS, PUSH, MULTI | - | User/API |
| `template_id` | UUID | Template | FK → templates | - | System |
| `audience` | JSONB | Audience | {segment_id, filters, contact_ids[]} | - | User/API |
| `status` | VARCHAR(20) | Status | DRAFT, SCHEDULED, SENDING, SENT, PAUSED, COMPLETED, FAILED | - | System |
| `scheduled_at` | TIMESTAMPTZ | Scheduled time | ISO 8601 UTC | - | User/API |
| `started_at` | TIMESTAMPTZ | Started time | ISO 8601 UTC | - | System |
| `completed_at` | TIMESTAMPTZ | Completed time | ISO 8601 UTC | - | System |
| `metrics` | JSONB | Metrics | {sent, delivered, read, clicked, replied, failed} | - | System |
| `created_by` | UUID | Creator | FK → users | - | System |

### MessageLog (Log de Mensajes)

| Field | Type | Meaning | Valid Values | Unit | Writer |
|-------|------|---------|--------------|------|--------|
| `id` | UUID | Unique identifier | UUID v4 | - | System |
| `tenant_id` | UUID | Tenant | Valid UUID | - | Middleware |
| `message_id` | UUID | Message | FK → messages | - | System |
| `contact_id` | UUID | Contact | FK → contacts | - | System |
| `event` | VARCHAR(30) | Event | QUEUED, SENT, DELIVERED, READ, CLICKED, REPLIED, FAILED, BOUNCED, OPT_OUT | - | System |
| `details` | JSONB | Details | {provider_response, error, latency} | - | System |
| `occurred_at` | TIMESTAMPTZ | Occurred at | ISO 8601 UTC | - | System |

## Value Objects (Domain)

| Value Object | Composition | Validations |
|--------------|-------------|-------------|
| `PhoneNumber` | string | E.164 format (+573001234567) |
| `EmailAddress` | string | RFC 5322 valid email |
| `WhatsAppID` | string | Phone number in E.164 (WhatsApp ID) |
| `TelegramID` | string | Numeric user ID or @username |
| `TemplateVariable` | {name, type, required, example} | type: string, number, date, currency |
| `MessageContent` | {text, media_urls[], quick_replies[]} | media_urls: valid URLs |
| `QuickReply` | {title, payload} | title ≤ 20 chars, payload ≤ 256 chars |
| `Button` | {text, payload, url, type} | type: reply, url, call, flow |

## Domain Events

| Event | Payload | Trigger |
|-------|---------|---------|
| `MessageQueued` | {message_id, conversation_id, contact_id, channel, template_id} | Message queued for sending |
| `MessageSent` | {message_id, provider, provider_message_id, sent_at} | Provider accepts message |
| `MessageDelivered` | {message_id, delivered_at, provider_data} | Delivery receipt |
| `MessageRead` | {message_id, read_at} | Read receipt |
| `MessageFailed` | {message_id, error_code, error_message, failed_at} | Provider rejects |
| `MessageBounced` | {message_id, bounce_type, reason, bounced_at} | Delivery failed |
| `MessageOptOut` | {message_id, contact_id, opt_out_at} | Contact opts out |
| `ConversationAssigned` | {conversation_id, assigned_to, assigned_by} | Agent assigned |
| `ConversationClosed` | {conversation_id, closed_by, reason} | Conversation closed |
| `CampaignStarted` | {campaign_id, total_recipients, started_at} | Campaign sending starts |
| `CampaignCompleted` | {campaign_id, sent, delivered, failed, completed_at} | Campaign finished |
| `TemplateApproved` | {template_id, approved_at, approved_by} | Template approved |
| `TemplateRejected` | {template_id, reason, rejected_at} | Template rejected |
| `ContactOptIn` | {contact_id, channel, opted_in_at} | Contact opts in |
| `ContactOptOut` | {contact_id, channel, opted_out_at, reason} | Contact opts out |

## Recommended Indexes (PostgreSQL)

```sql
-- Conversation
CREATE INDEX idx_conversations_tenant_status ON conversations (tenant_id, status);
CREATE INDEX idx_conversations_tenant_contact ON conversations (tenant_id, contact_id);
CREATE INDEX idx_conversations_tenant_assigned ON conversations (tenant_id, assigned_to);
CREATE INDEX idx_conversations_tenant_last_msg ON conversations (tenant_id, last_message_at DESC);

-- Message
CREATE INDEX idx_messages_tenant_conversation ON messages (tenant_id, conversation_id);
CREATE INDEX idx_messages_tenant_contact ON messages (tenant_id, contact_id);
CREATE INDEX idx_messages_tenant_status ON messages (tenant_id, status);
CREATE INDEX idx_messages_tenant_channel_time ON messages (tenant_id, channel, created_at DESC);
CREATE INDEX idx_messages_template ON messages (template_id) WHERE template_id IS NOT NULL;

-- Template
CREATE INDEX idx_templates_tenant_channel ON templates (tenant_id, channel);
CREATE INDEX idx_templates_tenant_category ON templates (tenant_id, category);
CREATE INDEX idx_templates_tenant_active ON templates (tenant_id, active);

-- ChannelConfig
CREATE INDEX idx_channel_configs_tenant_channel ON channel_configs (tenant_id, channel);
CREATE INDEX idx_channel_configs_tenant_provider ON channel_configs (tenant_id, provider);

-- Contact
CREATE INDEX idx_contacts_tenant_channel_id ON contacts (tenant_id, channel, identifier);
CREATE INDEX idx_contacts_tenant_name ON contacts (tenant_id, name);
CREATE INDEX idx_contacts_tenant_opt_in ON contacts USING GIN (opt_in);

-- Campaign
CREATE INDEX idx_campaigns_tenant_status ON campaigns (tenant_id, status);
CREATE INDEX idx_campaigns_tenant_scheduled ON campaigns (tenant_id, scheduled_at) WHERE status = 'SCHEDULED';

-- CampaignRecipient
CREATE INDEX idx_campaign_recipients_campaign ON campaign_recipients (campaign_id);
CREATE INDEX idx_campaign_recipients_contact ON campaign_recipients (contact_id);
CREATE INDEX idx_campaign_recipients_status ON campaign_recipients (status);

-- MessageLog
CREATE INDEX idx_message_logs_tenant_message ON message_logs (tenant_id, message_id);
CREATE INDEX idx_message_logs_tenant_contact ON message_logs (tenant_id, contact_id);
CREATE INDEX idx_message_logs_tenant_event_time ON message_logs (tenant_id, event, occurred_at DESC);
```

## Business Rules (Invariants)

1. **Contact uniqueness**: One contact per (tenant, channel, identifier)
2. **Opt-in required**: Marketing messages require opt-in per channel
3. **Template approval**: WhatsApp templates must be Meta-approved
4. **Rate limiting**: Respect provider rate limits (WhatsApp: 1000/24h per number)
5. **Opt-out handling**: Immediate opt-out processing, no further marketing
6. **Template variables**: All variables must be provided at send time
7. **Media handling**: Media uploaded to S3/MinIO, URLs in message metadata
8. **Failover**: Automatic failover between providers (Baileys → Meta for WhatsApp)
9. **Rate limiting**: Per-contact, per-channel rate limits
10. **Encryption**: Message content encrypted at rest for PII channels
11. **Retention**: Message logs retained 2 years, conversations 7 years
12. **GDPR/Local compliance**: Right to deletion, data portability per country

## Code Generation

- **TypeScript:** Generated from Protobuf/OpenAPI → `packages/types/src/communications/`
- **Zod Schemas:** For API validation → `packages/schemas/src/communications/`
- **OpenAPI Spec:** For provider integrations → `packages/schemas/openapi/`