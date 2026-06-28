# Architecture

Actor Role Assistant is a lightweight single-machine web application. It is designed as a research and MVP prototype rather than a production multi-user platform.

## High-Level Architecture

```mermaid
flowchart TD
    A["User uploads or pastes script"] --> B["Frontend UI"]
    B --> C["Script parser"]
    C --> D["Scene detection"]
    C --> E["Character detection"]
    C --> F["Dialogue/action extraction"]

    D --> G["Scene selection"]
    E --> H["Character selection"]
    G --> I["Analysis request"]
    H --> I

    I --> J["Node.js backend"]
    J --> K["Qwen via DashScope"]
    J --> L["Local heuristic fallback"]

    K --> M["Structured analysis JSON"]
    L --> M

    M --> N["Role-state card"]
    M --> O["Line intention notes"]
    M --> P["Emotion curve"]
    M --> Q["Actor Q&A"]

    N --> R["Visualization UI"]
    O --> R
    P --> R
    Q --> R
```

## Layers

### Frontend Layer

Files:

- `public/index.html`
- `public/index-en.html`
- `public/app.js`
- `public/app-en.js`
- `public/styles.css`

Responsibilities:

- file upload and text input;
- scene and character selection;
- client-side script parsing;
- rendering role-state cards;
- rendering line intention notes;
- drawing the emotion curve with Canvas;
- sending analysis and Q&A requests to the backend.

### Backend Layer

File:

- `server.js`

Responsibilities:

- serve static files;
- expose `/api/status`;
- expose `/api/analyze`;
- expose `/api/ask`;
- call Qwen through DashScope-compatible chat completions;
- retry public Qwen endpoint when workspace endpoint is invalid;
- provide local fallback analysis.

### Model Layer

The model layer uses Qwen through DashScope's OpenAI-compatible Chat Completions API:

```text
/compatible-mode/v1/chat/completions
```

The backend asks the model to return strict JSON for scene analysis. The frontend then maps the JSON into UI components.

### Fallback Layer

If the API key is missing or a model request fails, the app returns a heuristic analysis. This keeps the interface usable for demonstrations, offline testing, and billing-limited environments.

## Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Backend
    participant Q as Qwen API
    participant L as Local Fallback

    U->>F: Upload or paste script
    F->>F: Parse scenes, characters, lines
    U->>F: Select scene and character
    F->>S: POST /api/analyze
    alt Qwen configured and available
        S->>Q: Chat completion request
        Q-->>S: Structured JSON
    else Missing key or model failure
        S->>L: Build heuristic analysis
        L-->>S: Structured fallback JSON
    end
    S-->>F: Analysis result
    F-->>U: Render cards, notes, curve
```

## Core Analysis Schema

The analysis response contains:

- `stateCard`: playable role-state summary;
- `preEvents`: previous relevant events;
- `relationships`: relationship state and tension;
- `lineIntentions`: key line analysis;
- `emotionCurve`: emotional progression nodes;
- `sceneFunction`: dramatic function of the scene.

## Design Rationale

The system intentionally centers one actor, one character, and one scene. This avoids generic plot summarization and aligns with actor preparation, where the immediate task is to establish a playable state in a specific scene.
