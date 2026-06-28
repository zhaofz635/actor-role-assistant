# API Reference

The app exposes a small local HTTP API from `server.js`.

Default base URL:

```text
http://localhost:5177
```

## GET `/api/status`

Returns model configuration status.

### Response

```json
{
  "provider": "qwen",
  "configured": true,
  "model": "qwen-plus",
  "baseUrl": "https://dashscope.aliyuncs.com/compatible-mode/v1"
}
```

## POST `/api/analyze`

Generates actor-focused scene analysis for a selected character.

### Request Body

```json
{
  "scriptTitle": "The Late Return",
  "character": "Maya",
  "scene": {
    "title": "Scene 1 Living Room Night",
    "text": "Maya: You're home early.\nEthan: Traffic was light.",
    "characters": ["Maya", "Ethan"],
    "lines": [
      {
        "id": "scene_1_L1",
        "type": "dialogue",
        "speaker": "Maya",
        "text": "You're home early."
      }
    ]
  },
  "previousScenes": [],
  "followingScenes": []
}
```

### Response

```json
{
  "source": "ai",
  "analysis": {
    "stateCard": {
      "character": "Maya",
      "sceneTitle": "Scene 1 Living Room Night",
      "whoAmI": "...",
      "givenCircumstances": "...",
      "beforeSceneState": "...",
      "objective": "...",
      "obstacles": ["..."],
      "tactics": ["..."],
      "hiddenEmotion": "...",
      "cannotSay": "...",
      "performanceFocus": "..."
    },
    "preEvents": [],
    "relationships": [],
    "lineIntentions": [],
    "emotionCurve": [],
    "sceneFunction": {}
  }
}
```

If the model fails:

```json
{
  "source": "fallback",
  "warning": "AI request failed, local heuristic analysis was used: ...",
  "analysis": {}
}
```

## POST `/api/ask`

Answers actor-focused questions about the current scene and character.

### Request Body

```json
{
  "question": "What is my objective in this scene?",
  "character": "Maya",
  "scene": {
    "title": "Scene 1",
    "text": "Maya: You're home early."
  },
  "analysis": {
    "stateCard": {
      "objective": "..."
    }
  }
}
```

### Response

```json
{
  "source": "ai",
  "answer": "Your immediate objective is..."
}
```

Fallback response:

```json
{
  "source": "fallback",
  "answer": "AI request failed, using local analysis..."
}
```

## Error Handling

The backend catches API failures and attempts to return structured fallback data instead of breaking the UI.

Common model errors:

- billing or overdue payment;
- invalid workspace endpoint;
- network timeout;
- malformed API key;
- model response not parseable as JSON.
