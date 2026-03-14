# Demo Walkthrough Script

Follow this sequence to demonstrate all key features of the AI Sales Agent system.

---

## 1. Login & Dashboard Overview

1. Open `http://localhost:3000`
2. Log in with `admin@salesagent.demo` / `Demo@2024Secure!`
3. Show the **Dashboard** with summary stats:
   - Chats today, Deals agreed, Escalations, Pending follow-ups, Active leads
4. Point out the **recent conversations**, **leads**, and **escalations** tables
5. Click the **notification bell** in the header to show alerts

---

## 2. Product Management

1. Navigate to **Products** from the sidebar
2. Show the product catalog with listed price vs floor price columns
3. Click **Add Product** to demonstrate the creation form
4. Show the floor price / listed price validation
5. Edit an existing product to show the update flow
6. Show activate/deactivate functionality

---

## 3. Successful Negotiation (WhatsApp)

1. Navigate to **Conversations**
2. Click the **WhatsApp** tab (green theme)
3. Click **+** to start a new conversation
4. Enter customer name: "John Smith"
5. Select a product (e.g., "Sony WH-1000XM5 Headphones" at $349)
6. Send: "Hi! I'm interested in the Sony headphones. What's your best price?"
7. AI responds with product info and listed price
8. Send: "Would you take $300?"
9. AI counter-offers (midpoint between $300 and $349)
10. Send: "Deal! I'll take $315"
11. AI accepts and asks for details
12. Send: "my name is John Smith, phone is 555-1234, best to call"
13. AI confirms → Lead is created!
14. Navigate to **Leads** → Show the new lead entry

---

## 4. Escalation Flow (Messenger)

1. Go back to **Conversations** → Click **Messenger** tab (blue theme)
2. Start new conversation: "Alice Brown"
3. Select product: "MacBook Air M3" ($1,099 listed, $899 floor)
4. Send: "Can you sell me the MacBook for $500?"
5. AI politely declines (below $899 floor price)
6. Show that the conversation is marked **ESCALATED**
7. Navigate to **Escalations** → Show the new escalation with:
   - Offered price ($500) vs Floor ($899) vs Listed ($1,099)
   - Mark as **Reviewed**

---

## 5. Returning Customer Flow

1. Go to **Conversations** → **WhatsApp** tab
2. Click an existing customer (e.g., "Alex Rivera")
3. Show the previous conversation history is preserved
4. Continue the conversation → Previous context is maintained
5. Point out the negotiation state shown in the header

---

## 6. Cross-Channel View

1. Switch between **Messenger**, **WhatsApp**, and **Instagram** tabs
2. Show how each channel has different visual theming
3. Show conversations specific to each channel

---

## 7. Activity Log

1. Navigate to **Activity Log**
2. Show the complete audit trail:
   - Admin login, product updates, conversations, offers, escalations, lead creation
3. Explain that this is critical for compliance and security

---

## 8. Settings & Security

1. Navigate to **Settings**
2. Point out:
   - AI provider is in **Mock** mode (switch to OpenAI via env)
   - All channels are **Simulated** (real adapters pluggable)
   - Security checklist showing all protective measures

---

## Key Selling Points to Emphasize

- ✅ **AI never goes below floor price** — backend enforces all pricing rules
- ✅ **Automatic lead capture** when deal is agreed
- ✅ **Automatic escalation** when price is too low
- ✅ **Customer context preserved** across conversations
- ✅ **Complete audit trail** for every action
- ✅ **Enterprise-grade security** (httpOnly cookies, CSP, rate limiting, input sanitization)
- ✅ **Production-ready architecture** — plug in real Meta APIs without restructuring
- ✅ **Multi-channel support** — Messenger, WhatsApp, Instagram
