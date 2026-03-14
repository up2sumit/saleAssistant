"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables for the seed script
dotenv_1.default.config();
const prisma = new client_1.PrismaClient();
async function seed() {
    console.log('🌱 Seeding demo data...\n');
    // ==========================================
    // 1. Admin User
    // ==========================================
    const adminPassword = await bcryptjs_1.default.hash('Demo@2024Secure!', 12);
    const admin = await prisma.adminUser.upsert({
        where: { email: 'admin@salesagent.demo' },
        update: {},
        create: {
            email: 'admin@salesagent.demo',
            password: adminPassword,
            name: 'Demo Admin',
            role: 'ADMIN',
        },
    });
    console.log('✅ Admin user created:', admin.email);
    // ==========================================
    // 2. Products
    // ==========================================
    const products = await Promise.all([
        prisma.product.create({
            data: {
                name: 'iPhone 15 Pro Max 256GB',
                description: 'Brand new Apple iPhone 15 Pro Max with 256GB storage. Natural Titanium color. Comes with original box and warranty.',
                listedPrice: 1199,
                floorPrice: 999,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'MacBook Air M3 2024',
                description: 'Apple MacBook Air with M3 chip, 8GB RAM, 256GB SSD. Midnight color. Barely used, excellent condition.',
                listedPrice: 1099,
                floorPrice: 899,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'Sony WH-1000XM5 Headphones',
                description: 'Industry-leading noise cancellation headphones. Black color. Includes carrying case and cables.',
                listedPrice: 349,
                floorPrice: 249,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'PlayStation 5 Slim Bundle',
                description: 'PS5 Slim Digital Edition with 2 controllers and 3 games included. Perfect condition.',
                listedPrice: 449,
                floorPrice: 349,
                category: 'Gaming',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'Samsung 65" QLED 4K Smart TV',
                description: 'Samsung QN65Q80C 65-inch QLED 4K Smart TV. 2024 model. Wall mount included.',
                listedPrice: 899,
                floorPrice: 699,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'DJI Mini 4 Pro Drone',
                description: 'DJI Mini 4 Pro with Fly More Combo. Under 249g. Omnidirectional obstacle sensing.',
                listedPrice: 759,
                floorPrice: 599,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'Vintage Oak Dining Table',
                description: 'Beautiful solid oak dining table, seats 6. Mid-century modern design. Minor wear marks.',
                listedPrice: 650,
                floorPrice: 450,
                category: 'Furniture',
                status: 'ACTIVE',
            },
        }),
        prisma.product.create({
            data: {
                name: 'Canon EOS R6 Mark II Body',
                description: 'Full-frame mirrorless camera body. 24.2MP, 4K 60fps video. Shutter count under 5000.',
                listedPrice: 1899,
                floorPrice: 1499,
                category: 'Electronics',
                status: 'ACTIVE',
            },
        }),
    ]);
    console.log(`✅ ${products.length} products created`);
    // ==========================================
    // 3. Demo Customers
    // ==========================================
    const customer1 = await prisma.customer.create({
        data: {
            name: 'Sarah Johnson',
            phone: '+1-555-0101',
            email: 'sarah@example.com',
            preferredContactMethod: 'WhatsApp',
            sourceChannel: 'WHATSAPP',
        },
    });
    const customer2 = await prisma.customer.create({
        data: {
            name: 'Mike Chen',
            phone: '+1-555-0202',
            email: 'mike.chen@example.com',
            preferredContactMethod: 'Messenger',
            sourceChannel: 'MESSENGER',
        },
    });
    const customer3 = await prisma.customer.create({
        data: {
            name: 'Emma Wilson',
            email: 'emma.w@example.com',
            sourceChannel: 'INSTAGRAM',
        },
    });
    const customer4 = await prisma.customer.create({
        data: {
            name: 'Alex Rivera',
            phone: '+1-555-0404',
            sourceChannel: 'WHATSAPP',
        },
    });
    console.log('✅ 4 demo customers created');
    // ==========================================
    // 4. Demo Conversations
    // ==========================================
    // Conversation 1: Successful negotiation (WhatsApp)
    const conv1 = await prisma.conversation.create({
        data: {
            customerId: customer1.id,
            channel: 'WHATSAPP',
            status: 'DEAL_AGREED',
            currentProductId: products[0].id, // iPhone
            lastOfferedPrice: 1050,
            agreedPrice: 1050,
        },
    });
    await prisma.message.createMany({
        data: [
            { conversationId: conv1.id, senderType: 'CUSTOMER', content: 'Hi! I saw the iPhone 15 Pro Max listing. Is it still available?' },
            { conversationId: conv1.id, senderType: 'AI', content: 'Hello! Yes, the iPhone 15 Pro Max 256GB is still available. It\'s in excellent condition with the original box and warranty. The listed price is $1,199. Would you like to know more about it?' },
            { conversationId: conv1.id, senderType: 'CUSTOMER', content: 'It looks great! Would you consider $1000 for it?' },
            { conversationId: conv1.id, senderType: 'AI', content: 'Thank you for your interest! I appreciate the offer. Given the condition and included warranty, how about we meet at $1,099? That\'s a great deal for a Pro Max with full warranty.' },
            { conversationId: conv1.id, senderType: 'CUSTOMER', content: 'How about $1050? That\'s my best offer.' },
            { conversationId: conv1.id, senderType: 'AI', content: 'Deal! $1,050 works for me. 🎉 To finalize, I\'ll need your details. Could you please share your full name, phone number, and preferred contact method?' },
            { conversationId: conv1.id, senderType: 'CUSTOMER', content: 'My name is Sarah Johnson, phone is +1-555-0101, best to reach me on WhatsApp.' },
            { conversationId: conv1.id, senderType: 'AI', content: 'Thank you, Sarah! I\'ve recorded your details. Our team will reach out via WhatsApp shortly to arrange the pickup/delivery. Great doing business with you!' },
        ],
    });
    // Create lead for this successful deal
    await prisma.lead.create({
        data: {
            customerId: customer1.id,
            conversationId: conv1.id,
            productId: products[0].id,
            proposedPrice: 1050,
            agreedPrice: 1050,
            status: 'DEAL_AGREED',
            summary: 'Sarah negotiated iPhone 15 Pro Max from $1,199 to $1,050. Deal agreed via WhatsApp.',
        },
    });
    // Conversation 2: Escalation (Messenger) - price too low
    const conv2 = await prisma.conversation.create({
        data: {
            customerId: customer2.id,
            channel: 'MESSENGER',
            status: 'ESCALATED',
            currentProductId: products[1].id, // MacBook
            lastOfferedPrice: 600,
            escalated: true,
        },
    });
    await prisma.message.createMany({
        data: [
            { conversationId: conv2.id, senderType: 'CUSTOMER', content: 'Hey, I\'m interested in that MacBook Air. What\'s the lowest you can go?' },
            { conversationId: conv2.id, senderType: 'AI', content: 'Hi Mike! The MacBook Air M3 is an amazing machine. It\'s barely used and in excellent condition. The listed price is $1,099. What price range were you thinking?' },
            { conversationId: conv2.id, senderType: 'CUSTOMER', content: 'I can do $600 cash today.' },
            { conversationId: conv2.id, senderType: 'AI', content: 'I appreciate the offer, Mike. Unfortunately, $600 is below what we can accept for this MacBook. The M3 chip model is still very new. I\'d need at least $899 to make this work. Would you be open to something in that range?' },
        ],
    });
    await prisma.escalation.create({
        data: {
            conversationId: conv2.id,
            customerId: customer2.id,
            productId: products[1].id,
            offeredPrice: 600,
            floorPrice: 899,
            reason: 'BELOW_FLOOR_PRICE',
            status: 'PENDING',
        },
    });
    // Conversation 3: Instagram inquiry (in progress)
    const conv3 = await prisma.conversation.create({
        data: {
            customerId: customer3.id,
            channel: 'INSTAGRAM',
            status: 'PRODUCT_DISCUSSION',
            currentProductId: products[2].id, // Sony headphones
        },
    });
    await prisma.message.createMany({
        data: [
            { conversationId: conv3.id, senderType: 'CUSTOMER', content: 'Love those Sony headphones in your post! Are they still available? ✨' },
            { conversationId: conv3.id, senderType: 'AI', content: 'Hey Emma! Yes, the Sony WH-1000XM5 headphones are available! They have the best noise cancellation in the industry and come with the carrying case. Listed at $349. Would you like to make an offer? 🎧' },
        ],
    });
    // Conversation 4: Returning customer (WhatsApp)
    const conv4 = await prisma.conversation.create({
        data: {
            customerId: customer4.id,
            channel: 'WHATSAPP',
            status: 'NEGOTIATION_IN_PROGRESS',
            currentProductId: products[3].id, // PS5
            lastOfferedPrice: 380,
        },
    });
    await prisma.message.createMany({
        data: [
            { conversationId: conv4.id, senderType: 'CUSTOMER', content: 'Hi, I was looking at the PS5 bundle earlier. Can we talk about the price?' },
            { conversationId: conv4.id, senderType: 'AI', content: 'Welcome back, Alex! The PS5 Slim Bundle with 2 controllers and 3 games is a great deal at $449. What number did you have in mind?' },
            { conversationId: conv4.id, senderType: 'CUSTOMER', content: 'Would you take $380?' },
            { conversationId: conv4.id, senderType: 'AI', content: 'I hear you, Alex. How about $415? That includes 2 controllers and 3 games which would cost over $200 on their own. It\'s a really solid bundle deal.' },
        ],
    });
    console.log('✅ 4 demo conversations created');
    // ==========================================
    // 5. Notifications
    // ==========================================
    await prisma.notification.createMany({
        data: [
            {
                type: 'LEAD_CREATED',
                title: 'New Lead: Sarah Johnson',
                message: 'Sarah agreed to purchase iPhone 15 Pro Max at $1,050 via WhatsApp.',
                read: false,
            },
            {
                type: 'ESCALATION_CREATED',
                title: 'Escalation: Mike Chen',
                message: 'Mike offered $600 for MacBook Air (floor: $899). Manual review needed.',
                read: false,
            },
            {
                type: 'DEAL_AGREED',
                title: 'Deal Agreed!',
                message: 'iPhone 15 Pro Max sold to Sarah Johnson for $1,050.',
                read: true,
            },
        ],
    });
    console.log('✅ 3 demo notifications created');
    // ==========================================
    // 6. Audit Logs
    // ==========================================
    await prisma.auditLog.createMany({
        data: [
            {
                action: 'ADMIN_LOGIN',
                actorType: 'ADMIN',
                actorId: admin.id,
                entityType: 'AdminUser',
                entityId: admin.id,
                metadata: JSON.stringify({ email: 'admin@salesagent.demo' }),
            },
            {
                action: 'PRODUCT_CREATED',
                actorType: 'ADMIN',
                actorId: admin.id,
                entityType: 'Product',
                entityId: products[0].id,
                metadata: JSON.stringify({ name: 'iPhone 15 Pro Max 256GB' }),
            },
            {
                action: 'CONVERSATION_STARTED',
                actorType: 'CUSTOMER',
                actorId: customer1.id,
                entityType: 'Conversation',
                entityId: conv1.id,
                metadata: JSON.stringify({ channel: 'WHATSAPP' }),
            },
            {
                action: 'LEAD_CREATED',
                actorType: 'SYSTEM',
                entityType: 'Lead',
                metadata: JSON.stringify({ conversationId: conv1.id }),
            },
            {
                action: 'NEGOTIATION_ESCALATED',
                actorType: 'SYSTEM',
                entityType: 'Escalation',
                metadata: JSON.stringify({ conversationId: conv2.id, offeredPrice: 600 }),
            },
        ],
    });
    console.log('✅ 5 demo audit logs created');
    console.log('\n🎉 Seed complete! Demo credentials:');
    console.log('   Email:    admin@salesagent.demo');
    console.log('   Password: Demo@2024Secure!\n');
}
seed()
    .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed-demo-data.js.map