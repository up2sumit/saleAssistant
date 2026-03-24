import { prisma } from '../../database/prisma/client';
import { BadRequestError, NotFoundError } from '../../core/errors';
import {
  ConversationStatus,
  SenderType,
  AuditAction,
  ActorType,
  NotificationType,
  EscalationReason,
  EscalationStatus,
  NegotiationDecisionType,
  LeadStatus,
} from 'shared-types';
import { NegotiationService } from '../../services/negotiation/negotiation.service';
import { getAIProvider } from '../../services/ai/ai.service';
import { AuditService } from '../audit-logs/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { CustomerService } from '../customers/customer.service';
import { CreateConversationInput } from './conversation.validator';
import { logger } from '../../core/logger';

export class ConversationService {
  static async getAll(
    filters?: { channel?: string; status?: string },
    pagination?: { skip: number; take: number },
  ): Promise<[Awaited<ReturnType<typeof prisma.conversation.findMany>>, number]> {
    const where: Record<string, unknown> = {};
    if (filters?.channel) where.channel = filters.channel;
    if (filters?.status) where.status = filters.status;

    const [data, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        include: { customer: true, product: true },
        orderBy: { updatedAt: 'desc' },
        skip: pagination?.skip,
        take: pagination?.take,
      }),
      prisma.conversation.count({ where }),
    ]);
    return [data, total];
  }

  static async getById(id: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        customer: true,
        product: true,
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!conversation) throw new NotFoundError('Conversation not found');
    return {
      ...conversation,
      messages: conversation.messages.map(m => ({
        ...m,
        metadata: m.metadata ? JSON.parse(m.metadata) : null,
      })),
    };
  }

  static async create(data: CreateConversationInput) {
    // Find or create customer (supports returning customers)
    const customer = await CustomerService.findOrCreate({
      name: data.customerName,
      channel: data.channel,
      phone: data.customerPhone,
      email: data.customerEmail,
    });

    // Check for existing active conversation on same channel (ignoring product for switch detection)
    const existingConvo = await prisma.conversation.findFirst({
      where: {
        customerId: customer.id,
        channel: data.channel,
        status: {
          notIn: [ConversationStatus.CLOSED, ConversationStatus.DEAL_AGREED],
        },
      },
      include: { customer: true, product: true, messages: { orderBy: { createdAt: 'asc' } } },
    });

    if (existingConvo) {
      logger.info(`🔍 [Conversation Lookup] Found active convo ${existingConvo.id} for customer ${customer.id}. Current Product: ${existingConvo.currentProductId}, New Product: ${data.productId}`);
      
      // PRODUCT SWITCH DETECTION: If a new productId is provided and it differs from the current one
      if (data.productId && existingConvo.currentProductId !== data.productId) {
        logger.info(`🔄 [Product Switch] Redirecting convo ${existingConvo.id} from ${existingConvo.currentProductId} to ${data.productId}`);
        
        await prisma.conversation.update({
          where: { id: existingConvo.id },
          data: { 
            currentProductId: data.productId,
            status: ConversationStatus.PRODUCT_DISCUSSION, // Reset to discussion for new product
            lastOfferedPrice: null, // Wipe old price negotiations
            agreedPrice: null,
            escalated: false,
            messages: {
              deleteMany: {} // WIPE HISTORY ON PRODUCT SWITCH
            }
          }
        });
        
        // Refresh the conversation object with the NEW product info
        const updatedConvo = await prisma.conversation.findUnique({
          where: { id: existingConvo.id },
          include: { customer: true, product: true, messages: { orderBy: { createdAt: 'asc' } } }
        });
        
        if (updatedConvo) {
          return {
            ...updatedConvo,
            messages: updatedConvo.messages.map(m => ({
              ...m,
              metadata: m.metadata ? JSON.parse(m.metadata) : null,
            })),
          };
        }
      }

      return {
        ...existingConvo,
        messages: existingConvo.messages.map(m => ({
          ...m,
          metadata: m.metadata ? JSON.parse(m.metadata) : null,
        })),
      };
    }

    const conversation = await prisma.conversation.create({
      data: {
        customerId: customer.id,
        channel: data.channel,
        status: ConversationStatus.NEW_INQUIRY,
        currentProductId: data.productId || null,
      },
      include: { customer: true, product: true },
    });

    logger.info(`✨ [New Conversation] Created convo ${conversation.id} for product ${data.productId}`);

    await AuditService.log({
      action: AuditAction.CONVERSATION_STARTED,
      actorType: ActorType.CUSTOMER,
      actorId: customer.id,
      entityType: 'Conversation',
      entityId: conversation.id,
      metadata: { channel: data.channel, customerName: data.customerName },
    });

    return { ...conversation, messages: [] };
  }

  /**
   * Process a customer message:
   * 1. Save the customer message
   * 2. Run negotiation engine to get business decision
   * 3. Generate AI response based on decision
   * 4. Save AI response
   * 5. Handle side effects (escalation, lead capture, notifications)
   */
  static async sendMessage(conversationId: string, content: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        customer: true,
        product: true,
        messages: { orderBy: { createdAt: 'asc' }, take: 20 },
      },
    });

    if (!conversation) throw new NotFoundError('Conversation not found');

    // 1. Save customer message
    const customerMessage = await prisma.message.create({
      data: {
        conversationId,
        senderType: SenderType.CUSTOMER,
        content,
      },
    });

    // 2. Run negotiation engine
    const decision = NegotiationService.evaluate({
      conversationStatus: conversation.status as ConversationStatus,
      customerMessage: content,
      product: conversation.product
        ? {
            id: conversation.product.id,
            name: conversation.product.name,
            description: conversation.product.description,
            listedPrice: conversation.product.listedPrice,
            floorPrice: conversation.product.floorPrice,
            quantity: conversation.product.quantity,
          }
        : null,
      lastOfferedPrice: conversation.lastOfferedPrice,
      collectedDetails: {
        name: conversation.customer.name,
        phone: conversation.customer.phone || undefined,
      },
    });

    // 3. Generate AI response
    const aiProvider = getAIProvider();
    const conversationHistory = conversation.messages.map(m => ({
      role: m.senderType === SenderType.CUSTOMER ? 'user' : 'assistant',
      content: m.content,
    }));

    // Check if returning customer (has other conversations)
    const otherConversations = await prisma.conversation.findMany({
      where: {
        customerId: conversation.customerId,
        id: { not: conversationId },
        status: { in: [ConversationStatus.DEAL_AGREED, ConversationStatus.CLOSED] },
        agreedPrice: { not: null },
      },
      orderBy: { updatedAt: 'desc' },
      take: 1,
    });

    const historicalAgreedPrice = otherConversations.length > 0 ? otherConversations[0].agreedPrice : null;

    const aiResponseText = await aiProvider.generateResponse({
      customerMessage: content,
      decision,
      conversationHistory,
      channel: conversation.channel,
      customerName: conversation.customer.name,
      isReturningCustomer: otherConversations.length > 0 || await prisma.conversation.count({
        where: { customerId: conversation.customerId, id: { not: conversationId } }
      }) > 0,
      lastOfferedPrice: conversation.lastOfferedPrice,
      agreedPrice: historicalAgreedPrice || conversation.agreedPrice,
      collectedDetails: {
        name: conversation.customer.name,
        phone: conversation.customer.phone || undefined,
        email: conversation.customer.email || undefined,
        preferredContactMethod: conversation.customer.preferredContactMethod || undefined,
      },
    });

    // 4. Save AI response
    const aiMessage = await prisma.message.create({
      data: {
        conversationId,
        senderType: SenderType.AI,
        content: aiResponseText,
        metadata: JSON.stringify({
          decisionType: decision.decisionType,
          counterOffer: decision.counterOffer,
          escalationRequired: decision.escalationRequired,
        }),
      },
    });

    // 5. Update conversation state
    const offeredPrice = NegotiationService.extractPrice(content);
    const updateData: Record<string, unknown> = {};

    if (decision.statusTransition) {
      updateData.status = decision.statusTransition;
    }
    if (offeredPrice !== null) {
      updateData.lastOfferedPrice = offeredPrice;

      await AuditService.log({
        action: AuditAction.OFFER_SUBMITTED,
        actorType: ActorType.CUSTOMER,
        actorId: conversation.customerId,
        entityType: 'Conversation',
        entityId: conversationId,
        metadata: { offeredPrice, productId: conversation.currentProductId },
      });
    }
    if (decision.decisionType === NegotiationDecisionType.ACCEPT && offeredPrice) {
      updateData.agreedPrice = offeredPrice;
    }
    if (decision.escalationRequired) {
      updateData.escalated = true;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: updateData,
      });
    }

    // 6. Handle escalation
    if (decision.escalationRequired && conversation.product && offeredPrice !== null) {
      await this.createEscalation(
        conversationId,
        conversation.customerId,
        conversation.product.id,
        offeredPrice,
        conversation.product.floorPrice
      );
    }

    // 7. Handle lead capture on deal acceptance
    if (
      decision.decisionType === NegotiationDecisionType.ACCEPT &&
      conversation.product &&
      offeredPrice
    ) {
      // Don't create lead yet - wait for customer details
      // Lead will be created when details are captured
      logger.info(`Deal conditionally accepted for conversation ${conversationId} at $${offeredPrice}`);
    }

    // 8. Handle customer detail capture
    if (
      decision.decisionType === NegotiationDecisionType.CAPTURE_DETAILS &&
      conversation.product &&
      NegotiationService.isProvidingDetails(content)
    ) {
      await this.createLead(
        conversationId,
        conversation.customerId,
        conversation.product.id,
        conversation.lastOfferedPrice || conversation.agreedPrice,
        conversation.agreedPrice,
        content
      );
    }

    return {
      customerMessage: {
        ...customerMessage,
        metadata: null,
      },
      aiMessage: {
        ...aiMessage,
        metadata: aiMessage.metadata ? JSON.parse(aiMessage.metadata) : null,
      },
      decision: {
        decisionType: decision.decisionType,
        counterOffer: decision.counterOffer,
        escalationRequired: decision.escalationRequired,
        statusTransition: decision.statusTransition,
      },
    };
  }

  static async getMessages(conversationId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) throw new NotFoundError('Conversation not found');

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });

    return messages.map(m => ({
      ...m,
      metadata: m.metadata ? JSON.parse(m.metadata) : null,
    }));
  }

  static async updateStatus(conversationId: string, status: ConversationStatus) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) throw new NotFoundError('Conversation not found');

    return prisma.conversation.update({
      where: { id: conversationId },
      data: { status },
    });
  }

  static async setProduct(conversationId: string, productId: string) {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) throw new NotFoundError('Conversation not found');

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundError('Product not found');

    return prisma.conversation.update({
      where: { id: conversationId },
      data: {
        currentProductId: productId,
        status: ConversationStatus.PRODUCT_DISCUSSION,
      },
    });
  }

  private static async createEscalation(
    conversationId: string,
    customerId: string,
    productId: string,
    offeredPrice: number,
    floorPrice: number
  ) {
    const escalation = await prisma.escalation.create({
      data: {
        conversationId,
        customerId,
        productId,
        offeredPrice,
        floorPrice,
        reason: EscalationReason.BELOW_FLOOR_PRICE,
        status: EscalationStatus.PENDING,
      },
    });

    await AuditService.log({
      action: AuditAction.NEGOTIATION_ESCALATED,
      actorType: ActorType.SYSTEM,
      entityType: 'Escalation',
      entityId: escalation.id,
      metadata: { offeredPrice, floorPrice, conversationId },
    });

    await NotificationService.create({
      type: NotificationType.ESCALATION_CREATED,
      title: 'New Escalation',
      message: `Customer offered $${offeredPrice} (floor: $${floorPrice}). Review needed.`,
      metadata: { escalationId: escalation.id, conversationId },
    });

    return escalation;
  }

  private static async createLead(
    conversationId: string,
    customerId: string,
    productId: string,
    proposedPrice: number | null,
    agreedPrice: number | null,
    detailsText: string
  ) {
    // Extract details from customer message - more robust regexes
    const nameMatch = detailsText.match(/(?:name is|i'm|i am)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i) 
      || detailsText.match(/^([A-Za-z]+(?:\s+[A-Za-z]+)?)(?=\s+[\d\-+() ])/m)
      || detailsText.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/m);
    
    const phoneMatch = detailsText.match(/(?:phone|number|call|reach|contact)\s*(?:is|:)?\s*([\d\-+() ]{7,})/i)
      || detailsText.match(/(\+?[\d\-() ]{7,}\d)/);
      
    const emailMatch = detailsText.match(/(?:email|mail)\s*(?:is|:)?\s*(\S+@\S+\.\S+)/i);

    // Update customer with details if found
    const updateData: Record<string, string> = {};
    if (nameMatch) updateData.name = nameMatch[1].trim();
    if (phoneMatch) updateData.phone = phoneMatch[1].trim();
    if (emailMatch) updateData.email = emailMatch[1].trim();

    if (Object.keys(updateData).length > 0) {
      await prisma.customer.update({
        where: { id: customerId },
        data: updateData,
      });
    }

    // Atomic decrement of product quantity
    let updatedProduct;
    try {
      updatedProduct = await prisma.product.update({
        where: { id: productId, quantity: { gt: 0 } },
        data: {
          quantity: { decrement: 1 },
        },
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        logger.warn(`OutOfStock error occurred during final lead creation for conversation ${conversationId}`);
        throw new BadRequestError('Sorry, this item was just sold to another customer. We are now out of stock.');
      }
      throw error;
    }

    // If stock is exhausted, mark product as INACTIVE (optional but good for visibility)
    if (updatedProduct.quantity === 0) {
      await prisma.product.update({
        where: { id: productId },
        data: { status: 'INACTIVE' },
      });
    }

    const lead = await prisma.lead.create({
      data: {
        customerId,
        conversationId,
        productId,
        proposedPrice,
        agreedPrice,
        status: LeadStatus.NEW,
        summary: `Customer details captured. Quantity decremented atomically. ${detailsText.substring(0, 500)}`,
      },
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { status: ConversationStatus.DEAL_AGREED },
    });

    await AuditService.log({
      action: AuditAction.LEAD_CREATED,
      actorType: ActorType.SYSTEM,
      entityType: 'Lead',
      entityId: lead.id,
      metadata: { conversationId, proposedPrice, agreedPrice, newQuantity: updatedProduct.quantity },
    });

    await NotificationService.create({
      type: NotificationType.LEAD_CREATED,
      title: 'New Lead Captured! 🎉',
      message: `Deal closed for $${agreedPrice}. Stock for ${updatedProduct.name} is now ${updatedProduct.quantity}.`,
      metadata: { leadId: lead.id, conversationId },
    });

    return lead;
  }
}
