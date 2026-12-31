const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/chat/ask`;
export async function sendMessageToAI(message) {
  try {
    const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
    if (!response.ok) throw new Error('Chat is unavailable');
    return await response.text();
  } catch (error) {
    return 'I cannot connect right now. You can browse Events or check My Bookings.';
  }
}
