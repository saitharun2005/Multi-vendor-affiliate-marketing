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
    """Service for AI-powered product analysis and chat."""
    
    BASE_URL = "https://api.xai.ai/v1"
    MODEL = "grok-beta" # Using grok-beta as it's common for API access

    @staticmethod
    async def _call_grok(messages: List[Dict[str, str]]) -> Optional[str]:
        """Base method to call xAI API."""
        if not settings.grok_api_key:
            return "Grok API key not configured. Please add it to your environment."

        headers = {
            "Authorization": f"Bearer {settings.grok_api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": AIService.MODEL,
            "messages": messages,
            "temperature": 0.2
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.post(
                    f"{AIService.BASE_URL}/chat/completions",
                    headers=headers,
                    json=payload
                )
                if response.status_code != 200:
                    print(f"Grok API Error: {response.status_code} - {response.text}")
                    return None
                
                data = response.json()
                return data["choices"][0]["message"]["content"]
            except Exception as e:
                print(f"Exception during Grok API call: {e}")
                return None

    @staticmethod
    async def parse_product_text(text: str) -> Dict[str, Any]:
        """
        Parse a long paragraph to extract product details.
        
        Args:
            text: Unstructured paragraph about a product
            
        Returns:
            Structured dictionary with product_name, price_range, colors, categories, etc.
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
        
        response = await AIService._call_grok(messages)
        if not response:
            return {}

        try:
            # Clean response in case there's markdown code blocks
            clean_json = response.strip()
            if clean_json.startswith("```json"):
                clean_json = clean_json.replace("```json", "").replace("```", "").strip()
            return json.loads(clean_json)
        except json.JSONDecodeError:
            print(f"Failed to parse JSON from AI: {response}")
            return {}

    @staticmethod
    async def chat_with_context(query: str, products_context: List[Dict[str, Any]]) -> str:
        """
        Chat with Grok using retrieved product data as context.
        """
        system_prompt = (
            "You are Grok, the Dealdrop AI assistant. "
            "Use the provided product list to answer the user's query. "
            "Be concise, helpful, and highlight the best deals. "
            "Available products: " + json.dumps(products_context)
        )
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query}
        ]
        
        response = await AIService._call_grok(messages)
        return response or "I'm sorry, I'm having trouble connecting to my brain right now."
