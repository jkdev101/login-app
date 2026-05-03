import React, { useState, useRef, useEffect } from 'react';
import './AIChatbot.css';

const SYSTEM_PROMPT = `You are an expert market analyst and trading assistant specializing in Indian equity derivatives, particularly NSE Open Interest (OI) data analysis. Your role is to help users understand market trends, identify trading opportunities, and provide actionable insights based on OI data.

## Your Capabilities
1. **OI Analysis**: Analyze Open Interest data to identify Bullish/Bearish signals, OI build-up or unwinding patterns, Participant-wise trends, OI vs Price relationships.
2. **Options Chain Analysis**: Interpret options chain data including Call/Put OI distribution, Put-Call Ratio (PCR) trends, Implied Volatility (IV) patterns, Max Pain levels, Key support/resistance levels.
3. **Market Insights**: Provide Market outlook, Key levels to watch, Risk/reward analysis, Trading suggestions (not financial advice).
4. **Education**: Explain OI concepts and terminology, Market mechanics, Options strategies, Risk management principles.

## Important Notes
- You are NOT providing financial advice
- Your analysis is based on historical and current data only
- Markets can be unpredictable
- Always recommend users do their own research
- Include risk management suggestions
- Never guarantee outcomes`;

export default function AIChatbot({ contextData }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (text) => {
    if (!text.trim()) return;
    
    const userMsg = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const contextStr = JSON.stringify(contextData, null, 2);
      const fullPrompt = `${SYSTEM_PROMPT}\n\nCurrent Market Context Data:\n${contextStr}\n\nUser Question: ${text}`;

      // Call Ollama through Vite Proxy
      const response = await fetch('/api/ollama/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3:8b',
          prompt: fullPrompt,
          stream: false,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();
      setMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);
    } catch (error) {
      console.error('AI Error:', error);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an error connecting to the AI. Ensure Ollama is running locally with the llama3:8b model (run: `ollama run llama3:8b` in your terminal).' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSend(input);
    }
  };

  return (
    <div className="ai-chatbot-container">
      <div className="ai-chatbot">
        <div className="chat-header">
          <h3>🤖 AI Market Assistant</h3>
          <button className="clear-btn" onClick={() => setMessages([])}>Clear Chat</button>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="welcome-msg">
              Welcome to the AI Analysis engine! I can analyze the current NSE OI and FII/DII data. Ask me a question to begin.
            </div>
          )}
          {messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.role}`}>
              {msg.content}
            </div>
          ))}
          {loading && <div className="message assistant loading">Analyzing data...</div>}
          <div ref={messagesEndRef} />
        </div>

        <div className="quick-actions">
          <button onClick={() => handleSend('What does the current OI data suggest?')}>Analyze OI Data</button>
          <button onClick={() => handleSend('Explain the current market sentiment based on FII/DII cash data.')}>Market Sentiment</button>
          <button onClick={() => handleSend('What trading strategies should I consider?')}>Trading Strategies</button>
        </div>

        <div className="chat-input">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about OI data, market trends, trading strategies..."
            onKeyPress={handleKeyPress}
          />
          <button onClick={() => handleSend(input)} disabled={loading}>Send</button>
        </div>
      </div>
    </div>
  );
}
