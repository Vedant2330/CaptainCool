import os
from google import genai
from google.genai import types
from pydantic import BaseModel
from typing import Type
import concurrent.futures

class BaseAgent:
    def __init__(self, name: str, system_instruction: str, response_schema: Type[BaseModel]):
        """
        BaseAgent acts as a reusable blueprint.
        Ensures all sub-modules speak directly to Gemini 2.5 Flash and return
        strictly formatted Pydantic models.
        """
        self.name = name
        self.system_instruction = system_instruction
        self.response_schema = response_schema
        
        # Strictly enforce GEMINI_API_KEY to prevent stale GOOGLE_API_KEY overrides
        api_key = os.getenv("GEMINI_API_KEY")
        
        try:
            if api_key:
                masked_key = f"{api_key[:6]}****{api_key[-3:]}" if len(api_key) > 9 else "****"
                print(f"INFO: GEMINI_API_KEY loaded successfully ({masked_key}) for module [{self.name}]")
                self.client = genai.Client(api_key=api_key)
                self.has_client = True
            else:
                print(f"WARNING: GEMINI_API_KEY missing. Activating Tactical Simulation Mode for [{self.name}]")
                self.client = None
                self.has_client = False
        except Exception:
            print(f"WARNING: Could not initialize Gemini Client. Activating Tactical Simulation Mode for [{self.name}]")
            self.client = None
            self.has_client = False

    def generate(self, prompt: str) -> BaseModel:
        """
        Sends the prompt to the orchestration model and strictly validates the returned JSON.
        """
        if not self.has_client:
            return self._mock_fallback(prompt, "Gemini client not initialized")
            
        try:
            # Enforce strict 8-second execution timeout using thread isolation
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                future = executor.submit(
                    self.client.models.generate_content,
                    model='gemini-2.5-flash',
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=self.system_instruction,
                        response_mime_type="application/json",
                        response_schema=self.response_schema,
                        temperature=0.3,
                    )
                )
                response = future.result(timeout=8.0)
            
            # Google GenAI ensures the response matches the pydantic schema.
            return self.response_schema.model_validate_json(response.text)
            
        except concurrent.futures.TimeoutError:
            print(f"WARNING: Timeout exceeded (8.0s) in module [{self.name}]. Falling back to Tactical Simulation Mode.")
            return self._mock_fallback(prompt, "Simulated Execution (Timeout)")
        except Exception:
            print(f"WARNING: Execution failed in module [{self.name}]. Falling back to Tactical Simulation Mode.")
            return self._mock_fallback(prompt, "Simulated Execution")

    def _mock_fallback(self, prompt: str, error_msg: str) -> BaseModel:
        """
        Sub-classes will override this method to provide high-quality fallback objects
        for their respective schemas when API keys are absent or requests fail.
        """
        raise NotImplementedError("Each reasoning module must implement its own mock fallback generator.")
