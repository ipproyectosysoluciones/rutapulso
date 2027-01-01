---
title: Communications — Unified Messaging
owner: communications-team
sources:
  - apps/frontend/src/app/features/communications/
  - docs/PRD.md
  - infrastructure/docker/
  (Note: Backend Communications module not yet implemented - planned)
verified: 9f56310
status: current
---

# Communications — Unified Messaging

## What it does

Unified multi-channel communications: WhatsApp (Baileys + Meta), Telegram, Email, Push, SMS. Includes unified inbox, templates, campaigns, and chatbot automation.

## Who it's for

- **Operations Manager:** Centralized view, agent assignment, SLA tracking
- **Support Agent:** Multi-channel inbox, quick replies, conversation history
- **Marketing:** Campaign builder, template management, analytics
- **Driver/Client:** Preferred channel (WhatsApp/Telegram/Email/Push)

## Main Use Cases

1. **WhatsApp Dual Provider:** Baileys (WebSocket, free) + Meta Business API (official, HSM templates)
2. **Automatic Failover:** Baileys down → Meta API, Meta error → Baileys
3. **Template Management (HSM):** Meta approval, variables, languages, categories
4. **Telegram Bot:** Channels/Groups, Mini Apps (checklists), Inline buttons
5. **Email:** Resend/SendGrid/SMTP, MJML templates, tracking, queue
6. **Push Notifications:** VAPID + FCM + APNs, segmentation, actions
7. **SMS (Backup):** Twilio/Vonage/local providers, critical alerts only

## Components (C4 Level 3)

```mermaid
flowchart TB
    subgraph Core["Core Domain Services (Go)"]
        MsgUC["Message Use Cases"]
        TemplateUC["Template Use Cases"]
        CampaignUC["Campaign Use Cases"]
        ChannelUC["Channel Config Use Cases"]
        Router["WhatsApp Router\n(Failover + Cost Optimization)"]
    end
    
    subgraph Domain["Domain"]
        ConversationAgg["Conversation Aggregate"]
        MessageAgg["Message Aggregate"]
        TemplateAgg["Template Aggregate"]
        ChannelAgg["ChannelConfig Aggregate"]
        Events["MessageSent, MessageDelivered, MessageRead, TemplateApproved"]
    end
    
    subgraph External["External Providers"]
        MetaWA["Meta Business API\nWhatsApp Official\nHSM Templates"]
        Baileys["Baileys (WhatsApp Web)\nWebSocket Multi-device"]
        Telegram["Telegram Bot API\nWebhook + Polling"]
        EmailProv["Resend / SendGrid / SMTP"]
        PushProv["FCM / APNs / VAPID"]
    end
    
    subgraph Storage["Storage"]
        PG[("PostgreSQL\nconversations, messages,\ntemplates, channels, contacts")]
        S3[("S3/MinIO\nMedia, Attachments")]
        NATS[("NATS\nEvents")]
    end
    
    MsgUC --> ConversationAgg
    TemplateUC --> TemplateAgg
    CampaignUC --> CampaignAgg
    ChannelUC --> ChannelAgg
    
    ConversationAgg --> PG
    MessageAgg --> PG
    TemplateAgg --> PG
    ChannelAgg --> PG
    
    MsgUC --> NATS
    TemplateUC --> NATS
    CampaignUC --> NATS
    ChannelUC --> NATS
    
    MsgUC --> MetaWA
    MsgUC --> Baileys
    MsgUC --> Telegram
    MsgUC --> EmailProv
    MsgUC --> PushProv
```

| Component | Responsibility | Code |
|---|---|---|
| **Message Use Cases** | Send/receive, rendering, status tracking | `apps/backend-go/internal/communications/application/message_usecase.go` (planned) |
| **Template Use Cases** | CRUD, variables, Meta approval, rendering | `apps/backend-go/internal/communications/application/template_usecase.go` (planned) |
| **Campaign Use Cases** | Audience, scheduling, metrics, sending | `apps/backend-go/internal/communications/application/campaign_usecase.go` (planned) |
| **Channel Config Use Cases** | Provider setup, health checks, failover | `apps/backend-go/internal/communications/application/channel_config_usecase.go` (planned) |
| **WhatsApp Router** | Dual provider, failover, cost optimization | `apps/backend-go/internal/communications/whatsapp/router.go` (planned) |
| **Frontend Unified Inbox** | Multi-channel threads, assignment, real-time | `apps/frontend/src/app/features/communications/inbox/` |

## Depends on / Used by

- **Uses:** CRM (contacts), Auth (tenant context), Finance (payment notifications), Maintenance (alerts)
- **Used by:** CRM (client comms), Maintenance (WO alerts), Finance (payment reminders), Automation (n8n triggers)

## See also

- [Data](data.md) — Schema, Templates, Events
- [States](states.md) — Message, Conversation, Template, Campaign States
- [Flows](flows.md) — Flows: Sending, Inbound, Campaigns, Failover
- ADRs: [ADR-0007](../../adr/0007-whatsapp-dual-provider.md), [ADR-0008](../../adr/0008-n8n-automation.md)