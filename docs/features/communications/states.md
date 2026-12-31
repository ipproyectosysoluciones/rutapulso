---
title: Communications — State Machines
owner: communications-team
sources:
  - apps/frontend/src/app/features/communications/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Communications — State Machines

## Message Status

```mermaid
stateDiagram-v2
    [*] --> QUEUED : Message queued for sending
    
    QUEUED --> SENT : Provider accepts
    QUEUED --> FAILED : Provider rejects (validation, rate limit)
    
    SENT --> DELIVERED : Delivery receipt
    SENT --> FAILED : Delivery failed (timeout, error)
    SENT --> BOUNCED : Delivery rejected
    
    DELIVERED --> READ : Read receipt
    DELIVERED --> REPLIED : Customer replies
    
    READ --> REPLIED : Customer replies
    
    FAILED --> QUEUED : Retry (max 3x)
    FAILED --> [*] : Terminal (max retries)
    
    BOUNCED --> [*] : Terminal
    READ --> REPLIED : Customer replies
    REPLIED --> [*] : Terminal
    
    note right of QUEUED
        In queue awaiting provider.
        Respecting rate limits.
        Retry count = 0.
    end note
    
    note right of SENT
        Provider accepted.
        Awaiting delivery receipt.
        Timeout = 30s for delivery.
    end note
    
    note right of DELIVERED
        Delivered to device.
        Awaiting read receipt.
        Available for read receipt.
    end note
    
    note right of READ
        Customer opened.
        Read receipt sent.
        Available for reply.
    end note
    
    note right of REPLIED
        Customer replied.
        New inbound message created.
        Conversation updated.
    end note
    
    note right of FAILED
        Provider rejected or timeout.
        Retry count tracked.
        Max 3 retries.
    end note
    
    note right of BOUNCED
        Delivery rejected.
        Invalid number, opted out, blocked.
        No retry.
    end note
```

### Message Transitions

| Transition | Trigger | Guard | Code (TypeScript) |
|------------|---------|-------|-------------------|
| `QUEUED → SENT` | Provider accepts | Valid message, within rate limits | `message.markSent(providerResponse)` |
| `SENT → DELIVERED` | Delivery receipt | Provider webhook / polling | `message.markDelivered(providerData)` |
| `DELIVERED → READ` | Read receipt | Read receipt webhook | `message.markRead(readAt)` |
| `DELIVERED → REPLIED` | Customer replies | Inbound message received | `message.markReplied(inboundMessage)` |
| `SENT → FAILED` | Delivery timeout/error | No delivery receipt in 30s | `message.markFailed(error)` |
| `SENT → BOUNCED` | Delivery rejected | Provider webhook (invalid, opt-out) | `message.markBounced(bounceData)` |
| `FAILED → QUEUED` | Retry | Retry count < 3 | `message.retry()` |
| `FAILED → *` | Max retries | Retry count >= 3 | `message.markMaxRetries()` |

### Retry Logic

```typescript
const MAX_RETRIES = 3;
const RETRY_DELAYS = [60_000, 300_000, 900_000]; // 1min, 5min, 15min

async function processRetry(message: Message): Promise<void> {
  if (message.retryCount >= MAX_RETRIES) {
    await message.markMaxRetries();
    return;
  }
  
  const delay = RETRY_DELAYS[message.retryCount] || RETRY_DELAYS[MAX_RETRIES - 1];
  
  await sleep(delay);
  await message.incrementRetryCount();
  await message.markQueued();
  await queueMessage(message);
}
```

---

## Conversation Status

```mermaid
stateDiagram-v2
    [*] --> OPEN : New message (inbound/outbound)
    
    OPEN --> ASSIGNED : Agent assigned
    OPEN --> WAITING : Awaiting customer response
    OPEN --> CLOSED : Agent closes
    
    ASSIGNED --> WAITING : Agent waiting for customer
    ASSIGNED --> OPEN : Reassigned / Unassigned
    ASSIGNED --> CLOSED : Agent closes
    
    WAITING --> ASSIGNED : Customer responds
    WAITING --> OPEN : Agent takes over
    WAITING --> CLOSED : Auto-close after timeout
    
    CLOSED --> OPEN : Customer replies (reopen)
    CLOSED --> ARCHIVED : Archive after 30 days
    
    ARCHIVED --> [*] : Terminal
    
    note right of OPEN
        New conversation.
        Awaiting assignment.
        Auto-assignment rules apply.
    end note
    
    note right of ASSIGNED
        Agent owns conversation.
        SLA timer started.
        Agent responsible for response.
    end note
    
    note right of WAITING
        Awaiting customer reply.
        SLA paused.
        Auto-close after 48h (config).
    end note
    
    note right of CLOSED
        Resolved or abandoned.
        Can reopen if customer replies.
        Auto-archive after 30 days.
    end note
```

### Conversation Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `* → OPEN` | New inbound/outbound | New conversation created | `conversation.open()` |
| `OPEN → ASSIGNED` | Agent assigned | Agent available, rules match | `conversation.assign(agentID)` |
| `OPEN → WAITING` | Agent replies | Agent sends message | `conversation.wait()` |
| `OPEN → CLOSED` | Agent closes | Resolution provided | `conversation.close(agentID, reason)` |
| `ASSIGNED → WAITING` | Agent sends reply | Agent message sent | `conversation.wait()` |
| `WAITING → ASSIGNED` | Customer replies | Inbound message received | `conversation.assign(agentID)` |
| `WAITING → OPEN` | Agent takes over | Agent takes ownership | `conversation.takeOver(agentID)` |
| `WAITING → CLOSED` | Timeout | No response > 48h (config) | `conversation.autoClose()` |
| `CLOSED → OPEN` | Customer replies | Inbound message on closed | `conversation.reopen()` |
| `CLOSED → ARCHIVED` | Archive job | Closed > 30 days | `conversation.archive()` |

### SLA by Priority

| Priority | Response SLA | Resolution SLA | Escalation |
|----------|--------------|----------------|------------|
| **URGENT** | 15 min | 1 hour | 15 min → Team Lead |
| **HIGH** | 30 min | 4 hours | 30 min → Supervisor |
| **NORMAL** | 2 hours | 24 hours | 2 hours → Manager |
| **LOW** | 8 hours | 72 hours | 8 hours → Team Lead |

---

## Template Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create template
    
    DRAFT --> PENDING_APPROVAL : Submit for approval
    DRAFT --> ARCHIVED : Discard
    
    PENDING_APPROVAL --> APPROVED : Meta approves
    PENDING_APPROVAL --> REJECTED : Meta rejects
    PENDING_APPROVAL --> DRAFT : Withdraw / Edit
    
    APPROVED --> ACTIVE : Ready for use
    APPROVED --> ARCHIVED : Deprecated
    
    ACTIVE --> ARCHIVED : Deprecated / Expired
    ACTIVE --> PENDING_APPROVAL : Update submitted
    
    REJECTED --> DRAFT : Fix & resubmit
    REJECTED --> ARCHIVED : Abandon
    
    note right of DRAFT
        Drafting template.
        Variables defined.
        Not yet submitted.
    end note
    
    note right of PENDING_APPROVAL
        Submitted to Meta.
        Awaiting approval (24-48h).
        Cannot use for sending.
    end note
    
    note right of APPROVED
        Meta approved.
        Ready for sending.
        Can be used in campaigns.
    end note
    
    note right of REJECTED
        Meta rejected.
        Reason provided.
        Fix & resubmit.
    end note
    
    note right of ACTIVE
        In active use.
        Campaigns can use.
        Monitoring usage.
    end note
```

---

## Campaign Status

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create campaign
    
    DRAFT --> SCHEDULED : Schedule sending
    DRAFT --> SENDING : Send immediately
    
    SCHEDULED --> SENDING : Time reached
    SCHEDULED --> CANCELLED : Cancel before send
    
    SENDING --> SENT : All sent
    SENDING --> PAUSED : Pause requested
    SENDING --> FAILED : Critical error
    
    PAUSED --> SENDING : Resume
    PAUSED --> CANCELLED : Cancel
    
    SENT --> COMPLETED : All delivered/read
    SENT --> FAILED : Critical failure
    
    COMPLETED --> [*] : Terminal
    FAILED --> [*] : Terminal
    CANCELLED --> [*] : Terminal
    
    note right of DRAFT
        Building campaign.
        Audience selected.
        Template chosen.
    end note
    
    note right of SCHEDULED
        Scheduled for future.
        Queued for sending.
        Can cancel/modify.
    end note
    
    note right of SENDING
        Actively sending.
        Rate limited.
        Tracking metrics.
    end note
    
    note right of PAUSED
        Paused by user.
        Can resume.
        Queue preserved.
    end note
```

### Campaign Transitions

| Transition | Trigger | Guard | Code |
|------------|---------|-------|------|
| `DRAFT → SCHEDULED` | Schedule | scheduled_at > now | `campaign.schedule(at)` |
| `DRAFT → SENDING` | Send now | Valid audience, template | `campaign.sendNow()` |
| `SCHEDULED → SENDING` | Time reached | Scheduler triggers | `scheduler.trigger(campaignID)` |
| `SENDING → SENT` | All sent | All recipients processed | `campaign.complete()` |
| `SENDING → PAUSED` | User pauses | User action | `campaign.pause()` |
| `SENDING → FAILED` | Critical error | Fatal error (auth, quota) | `campaign.fail(error)` |
| `PAUSED → SENDING` | Resume | User action | `campaign.resume()` |
| `SENT → COMPLETED` | All delivered/read | Metrics finalized | `campaign.complete()` |

---

## CampaignRecipient Status

```mermaid
stateDiagram-v2
    [*] --> PENDING : Campaign starts
    
    PENDING --> SENT : Provider accepts
    PENDING --> FAILED : Provider rejects
    
    SENT --> DELIVERED : Delivery receipt
    SENT --> FAILED : Delivery failed
    SENT --> BOUNCED : Delivery rejected
    
    DELIVERED --> READ : Read receipt
    DELIVERED --> CLICKED : Link clicked
    DELIVERED --> REPLIED : Customer replies
    
    READ --> CLICKED : Link clicked
    READ --> REPLIED : Customer replies
    
    FAILED --> PENDING : Retry (max 3x)
    FAILED --> [*] : Terminal (max retries)
    
    BOUNCED --> [*] : Terminal
    CLICKED --> REPLIED : Customer replies
    REPLIED --> [*] : Terminal
    
    note right of PENDING
        Queued for sending.
        Rate limiting applied.
    end note
    
    note right of SENT
        Provider accepted.
        Awaiting delivery.
    end note
    
    note right of DELIVERED
        Delivered to device.
        Awaiting read/interaction.
    end note
    
    note right of READ
        Customer opened.
        Read receipt received.
    end note
    
    note right of CLICKED
        Link/button clicked.
        Tracked for analytics.
    end note
    
    note right of REPLIED
        Customer replied.
        New conversation created.
    end note
    
    note right of FAILED
        Provider rejected.
        Retry queued (max 3).
    end note
    
    note right of BOUNCED
        Invalid/opted out.
        Contact marked opted-out.
        No retry.
    end note
```

---

## ChannelConfig Status

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Configure & activate
    
    ACTIVE --> INACTIVE : Deactivate
    ACTIVE --> ERROR : Health check fails
    
    INACTIVE --> ACTIVE : Reactivate
    INACTIVE --> DELETED : Delete config
    
    ERROR --> ACTIVE : Health restored
    ERROR --> INACTIVE : Disable on error
    
    DELETED --> [*] : Terminal
    
    note right of ACTIVE
        Healthy.
        Processing messages.
        Primary or fallback.
    end note
    
    note right of ERROR
        Health check failed.
        Auto-failover to fallback.
        Alert sent to ops.
    end note
```

### Health Check Logic

```typescript
async function checkChannelHealth(config: ChannelConfig): Promise<ChannelHealth> {
  const checks = [];
  
  // 1. Provider API reachable
  checks.push(await checkProviderAPI(config.provider, config.config));
  
  // 2. Auth valid
  checks.push(await checkAuth(config.provider, config.config));
  
  // 2. Webhook reachable (if applicable)
  if (config.config.webhook_url) {
    checks.push(await checkWebhook(config.config.webhook_url));
  }
  
  // 4. Rate limit not exceeded
  checks.push(await checkRateLimit(config));
  
  const healthy = checks.every(c => c.healthy);
  
  return {
    healthy,
    checks,
    lastCheck: new Date(),
    recommendedAction: healthy ? 'none' : 'failover'
  };
}
```

### Failover Logic

```mermaid
stateDiagram-v2
    [*] --> PRIMARY_ACTIVE : Primary healthy
    
    PRIMARY_ACTIVE --> FALLBACK_ACTIVE : Primary unhealthy
    PRIMARY_ACTIVE --> PRIMARY_ACTIVE : Health check passes
    
    FALLBACK_ACTIVE --> PRIMARY_ACTIVE : Primary recovers
    FALLBACK_ACTIVE --> FALLBACK_ACTIVE : Fallback healthy
    
    note right of PRIMARY_ACTIVE
        Primary provider handling.
        Fallback on standby.
        Health checks every 30s.
    end note
    
    note right of FALLBACK_ACTIVE
        Fallback provider active.
        Primary recovering.
        Alert sent to ops.
        Attempt primary recovery every 5min.
    end note
```

### Failover Trigger

```typescript
async function evaluateFailover(config: ChannelConfig): Promise<void> {
  const primaryHealth = await checkChannelHealth(config.primary);
  const fallbackHealth = await checkChannelHealth(config.fallback);
  
  if (!primaryHealth.healthy && fallbackHealth.healthy) {
    // Trigger failover
    await config.update({ activeProvider: 'fallback' });
    await notifyOps('Failover triggered: primary unhealthy, fallback active');
  } else if (primaryHealth.healthy && config.activeProvider === 'fallback') {
    // Recover primary
    await config.update({ activeProvider: 'primary' });
    await notifyOps('Failover recovered: primary healthy');
  }
}
```

---

## Contact Opt-in Status

```mermaid
stateDiagram-v2
    [*] --> OPTED_IN : Contact consents
    
    OPTED_IN --> OPTED_OUT : Contact opts out
    OPTED_IN --> EXPIRED : Consent expires (config)
    
    OPTED_OUT --> OPTED_IN : Contact re-consents
    OPTED_OUT --> [*] : Terminal (permanent)
    
    EXPIRED --> OPTED_IN : Re-consent
    EXPIRED --> [*] : Terminal
    
    note right of OPTED_IN
        Consent given.
        Can receive marketing.
        Timestamp recorded.
    end note
    
    note right of OPTED_OUT
        Explicit opt-out.
        No marketing messages.
        Immediate processing.
    end note
    
    note right of EXPIRED
        Consent expired.
        Requires re-consent.
        Grace period ended.
    end note
```

### Opt-out Processing

```typescript
async function processOptOut(contactId: UUID, channel: Channel, reason?: string): Promise<void> {
  const contact = await contactRepo.getById(contactId);
  
  // 1. Update opt-in status
  contact.optIn[channel] = false;
  contact.optOutAt = new Date();
  contact.optOutReason = reason;
  await contactRepo.update(contact);
  
  // 2. Suppress from all campaigns
  await campaignRecipientRepo.suppressByContact(contactId, channel);
  
  // 3. Add to suppression list
  await suppressionListRepo.add(contact.identifier, channel);
  
  // 4. Event for analytics
  await eventPub.publish(ContactOptOutEvent({
    contactId,
    channel,
    reason,
    optedOutAt: new Date(),
  }));
  
  // 4. Immediate: cancel any queued messages
  await messageQueue.cancelByContact(contactId, channel);
}
```

---

## Code Mapping by Transition

| Entity | Transition | TypeScript File | Function | Tests |
|--------|------------|-----------------|----------|-------|
| Message | QUEUED → SENT | `message.service.ts` | `markSent()` | `TestMessage_MarkSent` |
| Message | SENT → DELIVERED | `message.service.ts` | `markDelivered()` | `TestMessage_MarkDelivered` |
| Message | DELIVERED → READ | `message.service.ts` | `markRead()` | `TestMessage_MarkRead` |
| Message | DELIVERED → REPLIED | `message.service.ts` | `markReplied()` | `TestMessage_MarkReplied` |
| Message | SENT → FAILED | `message.service.ts` | `markFailed()` | `TestMessage_MarkFailed` |
| Message | FAILED → QUEUED | `message.service.ts` | `retry()` | `TestMessage_Retry` |
| Message | SENT → BOUNCED | `message.service.ts` | `markBounced()` | `TestMessage_MarkBounced` |
| Conversation | OPEN → ASSIGNED | `conversation.service.ts` | `assign()` | `TestConv_Assign` |
| Conversation | ASSIGNED → WAITING | `conversation.service.ts` | `wait()` | `TestConv_Wait` |
| Conversation | WAITING → ASSIGNED | `conversation.service.ts` | `reassign()` | `TestConv_Reassign` |
| Conversation | * → CLOSED | `conversation.service.ts` | `close()` | `TestConv_Close` |
| Template | DRAFT → PENDING_APPROVAL | `template.service.ts` | `submitForApproval()` | `TestTemplate_Submit` |
| Template | PENDING_APPROVAL → APPROVED | `template.service.ts` | `approve()` | `TestTemplate_Approve` |
| Template | PENDING_APPROVAL → REJECTED | `template.service.ts` | `reject()` | `TestTemplate_Reject` |
| Campaign | DRAFT → SCHEDULED | `campaign.service.ts` | `schedule()` | `TestCampaign_Schedule` |
| Campaign | SCHEDULED → SENDING | `campaign.service.ts` | `startSending()` | `TestCampaign_StartSending` |
| Campaign | SENDING → SENT | `campaign.service.ts` | `complete()` | `TestCampaign_Complete` |
| CampaignRecipient | PENDING → SENT | `campaign.service.ts` | `markSent()` | `TestCR_Sent` |
| CampaignRecipient | SENT → DELIVERED | `campaign.service.ts` | `markDelivered()` | `TestCR_Delivered` |
| CampaignRecipient | DELIVERED → READ | `campaign.service.ts` | `markRead()` | `TestCR_Read` |
| ChannelConfig | ACTIVE → ERROR | `channel.service.ts` | `healthCheck()` | `TestChannel_HealthCheck` |
| ChannelConfig | PRIMARY_ACTIVE → FALLBACK_ACTIVE | `channel.service.ts` | `failover()` | `TestChannel_Failover` |
| Contact | OPTED_IN → OPTED_OUT | `contact.service.ts` | `optOut()` | `TestContact_OptOut` |

## Findings (Transitions vs Code)

| Finding | Description | Severity | Action |
|---------|-------------|----------|--------|
| **COM-01** | Code allows `BOUNCED → QUEUED` (retry bounced) | High | Add guard `if msg.Status == BOUNCED { return error }` |
| **COM-02** | `READ` message can transition to `SENT` in code | High | Add guard `if msg.Status == READ { return error }` |
| **COM-03** | Conversation `CLOSED` can transition to `ASSIGNED` without reopen | Medium | Require explicit `reopen()` call |
| **COM-04** | Template `REJECTED` can transition to `APPROVED` without resubmit | High | Add guard `if tmpl.Status == REJECTED { return error }` |
| **COM-05** | Campaign `FAILED` can transition to `SENDING` without fix | High | Add guard `if cmp.Status == FAILED { return error }` |
| **COM-06** | ChannelConfig `ERROR` can transition to `ACTIVE` without health check | Medium | Require `healthCheck()` pass before recovery |
| **COM-07** | Contact `OPTED_OUT` can transition to `OPTED_IN` without re-consent | High | Require explicit consent action |

## Related Decisions

- [Communications Data](data.md) — Schema, Templates, Events
- [Communications Flows](flows.md) — Ingestion, Sending, Campaigns, Failover
- [CRM Flows](../crm/flows.md) — CRM communications integration
- [Automation Flows](../automation/flows.md) — n8n workflow triggers
- [ADR-0007](../../adr/0007-whatsapp-dual-provider.md): WhatsApp dual provider
- [ADR-0008](../../adr/0008-n8n-automation.md): n8n automation