# Referral Path Skill

## Description
This OpenClaw skill analyzes the social graph to find the most trusted introduction path between the user and the target persona. It prepares the data for future Neo4j integration by scoring edges based on trust heuristics.

## Inputs
- `userProfile`: Profile of the initiating user.
- `graphData`: Network connections, mutuals, and shared groups.
- `targetPersona`: Profile of the target individual.

## Outputs
- `reachable`: Boolean indicating if a trusted path exists.
- `bestPath`: Array of nodes representing the intro chain.
- `trustScore`: Numeric representation of path quality.
- `mutuals`: Array of shared connections.
- `recommendedIntroducers`: Curated list of best people to ask for an intro.

## Rules & Heuristics
- Direct mutual connection: +50 trust
- Shared community/group: +30 trust
- 2nd degree connection (no shared context): +10 trust
- Prefer intermediaries with high interaction frequency (future).
