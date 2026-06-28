# User Guide

This guide explains how to use Actor Role Assistant as an actor-facing script analysis tool.

## 1. Start the App

```bash
cd actor-role-assistant
npm start
```

Open one of the following pages:

- Chinese UI: `http://localhost:5177/`
- English UI: `http://localhost:5177/index-en.html`

## 2. Upload or Paste a Script

The MVP supports plain-text scripts. You can:

- upload a `.txt`, `.md`, `.fountain`, or `.script` file;
- paste the script directly into the text area;
- load the built-in sample script.

Recommended format:

```text
Scene 1 Living Room Night
Maya: You're home early.
Ethan: Traffic was light.

Scene 2 Bedroom Late Night
Maya: I was looking for the keys.
Ethan: You don't trust me.
```

## 3. Parse the Script

Click `Parse Script`. The app detects:

- scene headings;
- character names;
- dialogue lines;
- action or stage notes.

## 4. Select a Scene and Character

Use the scene and character dropdowns. The system analyzes one selected character in one selected scene. This keeps the output focused on the actor's immediate performance task.

## 5. Generate Role State

Click `Generate Role State`. The system returns:

- role-state card;
- key line intention notes;
- emotion curve;
- optional warning if the model API fails and local fallback is used.

## 6. Read the Role-State Card

The role-state card answers actor-centered questions:

- Who am I in this scene?
- What are the given circumstances?
- What just happened before this scene?
- What do I want?
- What blocks me?
- What tactics do I use?
- What emotion am I hiding?
- What can I not say directly?
- What is the performance focus?

## 7. Review Line Intention Notes

For each key line, the system attempts to identify:

- surface meaning;
- real intention;
- subtext;
- emotional state;
- tactic;
- impact on the other character.

## 8. Use the Emotion Curve

The emotion curve shows how the character's emotional intensity changes across the scene. Use it to avoid playing a single static emotion from beginning to end.

## 9. Ask Actor-Focused Questions

Use the Q&A assistant to ask questions such as:

- What is my objective in this scene?
- Why am I angry here?
- What is the subtext of this line?
- What is my relationship with the other character?
- Why do I stop speaking at the end?

## Notes

The tool is an assistant, not a replacement for actor judgment, director guidance, or dramaturgical research. Treat model output as a rehearsal prompt that should be tested physically and emotionally in performance.
