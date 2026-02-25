"""
AI Service for Grok Integration

This service handles:
1. Interaction with xAI Grok API
2. Parsing unstructured product descriptions from long text
3. Structured product query refinement
"""

import json
import httpx
from typing import Optional, List, Dict, Any
from config import settings

class AIService:
    """Service for AI-powered product analysis and chat using Google Gemini."""
    
    BASE_URL = "https://generativelanguage.googleapis.com/v1/models"
    MODEL = "gemini-2.0-flash"

    @staticmethod
    async def _call_gemini(messages: List[Dict[str, str]]) -> Optional[str]:
        """Base method to call Google Gemini API."""
        if not settings.google_api_key:
            return "Google API key not configured. Please add it to your environment."

        # Extract system prompt and build chat history
        system_prompt = next((m["content"] for m in messages if m["role"] == "system"), None)
        
        chat_contents = []
        
        # Inject system prompt as the first user message (compatible with v1 stable API)
        if system_prompt:
            chat_contents.append({
                "role": "user",
                "parts": [{"text": f"[Instructions]: {system_prompt}"}]
            })
            # Add a model acknowledgment to keep conversation valid
            chat_contents.append({
                "role": "model",
                "parts": [{"text": "Understood! I'll follow those instructions."}]
            })
        
        # Add actual conversation messages
        for m in messages:
            if m["role"] == "system":
                continue
            chat_contents.append({
                "role": "model" if m["role"] == "assistant" else "user",
                "parts": [{"text": m["content"]}]
            })

        payload = {"contents": chat_contents}
        url = f"{AIService.BASE_URL}/{AIService.MODEL}:generateContent?key={settings.google_api_key}"

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(
                    url,
                    headers={"Content-Type": "application/json"},
                    json=payload
                )
                if response.status_code != 200:
                    print(f"Gemini API Error: {response.status_code} - {response.text}")
                    return None
                
                data = response.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
            except Exception as e:
                print(f"Exception during Gemini API call: {e}")
                return None

    @staticmethod
    async def parse_product_text(text: str) -> Dict[str, Any]:
        """
        Parse a long paragraph to extract product details using Gemini.
        """
        system_prompt = (
            "You are a shopping assistant for Dealdrop. "
            "Extract product details from the user's text. "
            "Return the result EXCLUSIVELY as a JSON object with the following keys: "
            "product_name, min_price, max_price, colors (list), categories (list), brand. "
            "If a value is not found, use null."
        )
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Extract details from this text: {text}"}
        ]
        
        response = await AIService._call_gemini(messages)
        if not response:
            return {}

        try:
            # Clean response in case there's markdown code blocks
            clean_json = response.strip()
            if "```" in clean_json:
                # More robust cleaning for Gemini which often uses blocks
                import re
                match = re.search(r'\{.*\}', clean_json, re.DOTALL)
                if match:
                    clean_json = match.group(0)
            return json.loads(clean_json)
        except json.JSONDecodeError:
            print(f"Failed to parse JSON from AI: {response}")
            return {}

    @staticmethod
    async def chat_with_context(query: str, products_context: List[Dict[str, Any]]) -> str:
        """
        Chat with Gemini using retrieved product data as context.
        """
        system_prompt = (
            "You are Grok, the Dealdrop AI assistant (Powered by Gemini). "
            "Use the provided product list to answer the user's query. "
            "Be concise, helpful, and highlight the best deals. "
            "Available products: " + json.dumps(products_context)
        )
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query}
        ]
        
        response = await AIService._call_gemini(messages)
        return response or "I'm sorry, I'm having trouble connecting to my brain right now."
