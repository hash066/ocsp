# Relationship Score Skill

## Description
This OpenClaw skill calculates the relationship strength between a user and a target persona based on mutual connections, shared colleges, shared interests, and hackathons. 

## Inputs
- `userProfile`: The profile of the user initiating contact.
- `targetPersona`: The profile of the target individual.
- `graphData`: Network connections and shared contexts.

## Outputs
- `relationshipType`: String indicating `warm`, `semi-warm`, or `cold`.
- `relationshipScore`: Numeric score representation of trust.
- `sharedContext`: Array of reasons (e.g., "mutual connection").

## Rules
- Same college: +25
- Mutual connection: +20
- Same interests: +10
- Shared projects: +20

Classification:
- > 60 = Warm
- > 30 = Semi-Warm
- Else = Cold
