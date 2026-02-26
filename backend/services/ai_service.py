"""
AI Service for Gemini Integration

This service handles:
1. Interaction with Google Gemini API via the official google-genai SDK
2. Parsing unstructured product descriptions from long text
3. Structured product query refinement
"""

import json
import re
from typing import Optional, List, Dict, Any
from config import settings


class AIService:
    """Service for AI-powered product analysis and chat using Google Gemini."""

    MODEL = "gemini-2.0-flash"

    @staticmethod
    def _get_client():
        """Get a configured Gemini client."""
        from google import genai
        return genai.Client(api_key=settings.google_api_key)

    @staticmethod
    async def _call_gemini(messages: List[Dict[str, str]]) -> Optional[str]:
        """Base method to call Google Gemini API using the official SDK."""
        if not settings.google_api_key:
            return None

        try:
            client = AIService._get_client()

            # Build a single prompt string from the message list
            # Gemini SDK accepts a simple contents string for single-turn calls
            parts = []
            for m in messages:
                if m["role"] == "system":
                    parts.append(f"[System Instructions]: {m['content']}")
                elif m["role"] == "user":
                    parts.append(f"User: {m['content']}")
                elif m["role"] == "assistant":
                    parts.append(f"Assistant: {m['content']}")
            
            prompt = "\n\n".join(parts)

            response = client.models.generate_content(
                model=AIService.MODEL,
                contents=prompt
            )
            return response.text

        except Exception as e:
            print(f"Exception during Gemini API call: {e}")
            return None

    @staticmethod
    def _rule_based_reply(query: str, products_context: List[Dict[str, Any]]) -> str:
        """Deterministic fallback reply used when LLM is unavailable."""
        if not products_context:
            return (
                "I could not find matching products right now. Try changing brand/category "
                "or broadening your price range."
            )

        top = products_context[0]
        title = top.get("title") or "a matching product"
        price = top.get("price") or "N/A"
        platform = top.get("platform") or "multiple stores"
        source = top.get("source") or "database"

        total = len(products_context)
        if total == 1:
            return (
                f"I found 1 match for '{query}'. Best option: {title} at {price} "
                f"from {platform} ({source})."
            )

        return (
            f"I found {total} matches for '{query}'. The top result is {title} at {price} "
            f"from {platform} ({source}). You can refine with brand or price filters."
        )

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
            clean_json = response.strip()
            if "```" in clean_json:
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
            "You are Grok, the Dealdrop AI assistant (Powered by Google Gemini). "
            "Use the provided product list to answer the user's query. "
            "Be concise, helpful, and highlight the best deals. "
            "Available products: " + json.dumps(products_context)
        )

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query}
        ]

        response = await AIService._call_gemini(messages)
        return response or AIService._rule_based_reply(query, products_context)
