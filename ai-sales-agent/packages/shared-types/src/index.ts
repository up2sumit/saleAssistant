// ============================================
// Shared Type Definitions - AI Sales Agent
// ============================================

// ---------- Enums ----------

export const Channel = {
  MESSENGER: 'MESSENGER',
  WHATSAPP: 'WHATSAPP',
  INSTAGRAM: 'INSTAGRAM',
} as const;
export type Channel = (typeof Channel)[keyof typeof Channel];

export const ConversationStatus = {
  NEW_INQUIRY: 'NEW_INQUIRY',
  PRODUCT_DISCUSSION: 'PRODUCT_DISCUSSION',
  NEGOTIATION_IN_PROGRESS: 'NEGOTIATION_IN_PROGRESS',
  AWAITING_CUSTOMER_DETAILS: 'AWAITING_CUSTOMER_DETAILS',
  DEAL_AGREED: 'DEAL_AGREED',
  ESCALATED: 'ESCALATED',
  CLOSED: 'CLOSED',
} as const;
export type ConversationStatus = (typeof ConversationStatus)[keyof typeof ConversationStatus];

export const SenderType = {
  CUSTOMER: 'CUSTOMER',
  AI: 'AI',
  ADMIN: 'ADMIN',
  SYSTEM: 'SYSTEM',
} as const;
export type SenderType = (typeof SenderType)[keyof typeof SenderType];

export const LeadStatus = {
  NEW: 'NEW',
  QUALIFIED: 'QUALIFIED',
  DEAL_AGREED: 'DEAL_AGREED',
  OWNER_PENDING: 'OWNER_PENDING',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
} as const;
export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const EscalationStatus = {
  PENDING: 'PENDING',
  REVIEWED: 'REVIEWED',
  RESOLVED: 'RESOLVED',
} as const;
export type EscalationStatus = (typeof EscalationStatus)[keyof typeof EscalationStatus];

export const EscalationReason = {
  BELOW_FLOOR_PRICE: 'BELOW_FLOOR_PRICE',
  UNCLEAR_REQUEST: 'UNCLEAR_REQUEST',
  MANUAL_REVIEW: 'MANUAL_REVIEW',
} as const;
export type EscalationReason = (typeof EscalationReason)[keyof typeof EscalationReason];

export const ProductStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;
export type ProductStatus = (typeof ProductStatus)[keyof typeof ProductStatus];

export const NotificationType = {
  LEAD_CREATED: 'LEAD_CREATED',
  ESCALATION_CREATED: 'ESCALATION_CREATED',
  DEAL_AGREED: 'DEAL_AGREED',
  SYSTEM_ALERT: 'SYSTEM_ALERT',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const AuditAction = {
  ADMIN_LOGIN: 'ADMIN_LOGIN',
  ADMIN_LOGOUT: 'ADMIN_LOGOUT',
  ADMIN_CREATED: 'ADMIN_CREATED',
  ADMIN_UPDATED: 'ADMIN_UPDATED',
  ADMIN_DEACTIVATED: 'ADMIN_DEACTIVATED',
  PRODUCT_CREATED: 'PRODUCT_CREATED',
  PRODUCT_UPDATED: 'PRODUCT_UPDATED',
  PRODUCT_DEACTIVATED: 'PRODUCT_DEACTIVATED',
  CONVERSATION_STARTED: 'CONVERSATION_STARTED',
  OFFER_SUBMITTED: 'OFFER_SUBMITTED',
  NEGOTIATION_ESCALATED: 'NEGOTIATION_ESCALATED',
  LEAD_CREATED: 'LEAD_CREATED',
  LEAD_STATUS_UPDATED: 'LEAD_STATUS_UPDATED',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const ActorType = {
  ADMIN: 'ADMIN',
  SYSTEM: 'SYSTEM',
  CUSTOMER: 'CUSTOMER',
} as const;
export type ActorType = (typeof ActorType)[keyof typeof ActorType];

// ---------- Negotiation Decision ----------

export const NegotiationDecisionType = {
  ACCEPT: 'ACCEPT',
  COUNTER_OFFER: 'COUNTER_OFFER',
  REJECT: 'REJECT',
  ESCALATE: 'ESCALATE',
  ASK_CLARIFICATION: 'ASK_CLARIFICATION',
  PROVIDE_INFO: 'PROVIDE_INFO',
  CAPTURE_DETAILS: 'CAPTURE_DETAILS',
} as const;
export type NegotiationDecisionType = (typeof NegotiationDecisionType)[keyof typeof NegotiationDecisionType];

export interface NegotiationDecision {
  decisionType: NegotiationDecisionType;
  allowed: boolean;
  counterOffer?: number;
  escalationRequired: boolean;
  needCustomerDetails: boolean;
  statusTransition?: ConversationStatus;
  explanationForAI: string;
  offeredPrice?: number;
  productInfo?: {
    name: string;
    description: string;
    listedPrice: number;
    floorPrice: number;
    quantity: number;
  };
}

// ---------- API DTOs ----------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  description: string;
  listedPrice: number;
  floorPrice: number;
  category: string | null;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  listedPrice: number;
  floorPrice: number;
  category?: string;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  listedPrice?: number;
  floorPrice?: number;
  category?: string;
  status?: ProductStatus;
}

export interface CustomerDTO {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  preferredContactMethod: string | null;
  sourceChannel: Channel;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDTO {
  id: string;
  customerId: string;
  channel: Channel;
  status: ConversationStatus;
  currentProductId: string | null;
  lastOfferedPrice: number | null;
  agreedPrice: number | null;
  escalated: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: CustomerDTO;
  product?: ProductDTO | null;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderType: SenderType;
  content: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface SendMessageRequest {
  content: string;
  senderType: SenderType;
}

export interface CreateConversationRequest {
  customerName: string;
  channel: Channel;
  customerPhone?: string;
  customerEmail?: string;
}

export interface LeadDTO {
  id: string;
  customerId: string;
  conversationId: string;
  productId: string;
  proposedPrice: number | null;
  agreedPrice: number | null;
  status: LeadStatus;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: CustomerDTO;
  product?: ProductDTO;
  conversation?: ConversationDTO;
}

export interface EscalationDTO {
  id: string;
  conversationId: string;
  customerId: string;
  productId: string;
  offeredPrice: number;
  floorPrice: number;
  reason: EscalationReason;
  status: EscalationStatus;
  createdAt: string;
  updatedAt: string;
  customer?: CustomerDTO;
  product?: ProductDTO;
  conversation?: ConversationDTO;
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogDTO {
  id: string;
  action: AuditAction;
  actorType: ActorType;
  actorId: string | null;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface DashboardSummary {
  chatsToday: number;
  dealsToday: number;
  escalationsToday: number;
  pendingFollowUp: number;
  totalActiveLeads: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------- API Response Wrapper ----------

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
