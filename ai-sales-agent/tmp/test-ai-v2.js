async function test() {
  const API_URL = 'http://localhost:4000/api';
  
  console.log('--- Logging in ---');
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@salesagent.demo',
      password: 'Demo@2024Secure!'
    })
  });
  const loginData = await loginRes.json();
  const setCookie = loginRes.headers.get('set-cookie');
  console.log('Login successful');

  console.log('\n--- Getting Products ---');
  const productsRes = await fetch(`${API_URL}/products`, {
    headers: { 'Cookie': setCookie }
  });
  const productsData = await productsRes.json();
  const mobile = productsData.data.find(p => p.name === 'mobile');

  console.log('\n--- Creating Conversation ---');
  const convRes = await fetch(`${API_URL}/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': setCookie },
    body: JSON.stringify({
      customerName: 'Humanity Test',
      channel: 'MESSENGER',
      productId: mobile.id
    })
  });
  const convData = await convRes.json();
  const convId = convData.data.id;

  async function sendMessage(text) {
    console.log(`\nUser: ${text}`);
    const msgRes = await fetch(`${API_URL}/conversations/${convId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': setCookie },
      body: JSON.stringify({ content: text })
    });
    const msgData = await msgRes.json();
    console.log('AI Response:', msgData.data.aiMessage.content);
    console.log('Decision Type:', msgData.data.decision.decisionType);
  }

  // 1. Availability check (Should be natural, NO $300 hallucination)
  await sendMessage("Is this mobile still available?");
  
  // 2. Pricing check (Should use VALUED AT)
  await sendMessage("How much for it?");

  // 3. Low offer (Should trigger manager phrase ONLY NOW)
  await sendMessage("I can give you $400.");

  // 4. Follow up status check (Should be natural)
  await sendMessage("So is it available for delivery today?");
}

test().catch(console.error);
