# Hackathon Match Skill

## Description
This OpenClaw skill identifies missing skills for a specific opportunity (e.g., a hackathon) and scans the user's graph network to find the most compatible teammates.

## Inputs
- `requiredSkills`: Skills needed for the opportunity.
- `userSkills`: Skills possessed by the user.
- `graphNetwork`: List of accessible candidates and their attributes.

## Outputs
- `missingSkills`: Array of skills the user lacks.
- `recommendedTeammates`: Ranked list of candidates who fill the gap.
- `compatibilityScore`: Overall score of the best match.

## Compatibility Signals
- Skill gap overlap: Does this person have what the user lacks?
- Project similarity: Have they worked on similar tech stacks?
- Hackathon activity: Are they an active builder?
- Mutual trust: Do they have shared connections?
