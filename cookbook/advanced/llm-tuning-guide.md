# 🚀 LLM Tuning Guide

> Customize the message-gen service to match YOUR writing voice, not a generic AI tone.

---

## The Problem

Every person writes differently. A message that sounds natural coming from a 22-year-old builder in Bangalore will sound fake coming from a 35-year-old PM in San Francisco. YouGet's message-gen must adapt to *your* voice, not just the target's personality.

## How Voice Calibration Works

### Step 1: Collect Voice Samples
Provide 3-5 examples of messages you've actually sent (LinkedIn DMs, emails, WhatsApp messages). These become your "voice anchors."

```
Example voice samples:

1. "hey man, saw ur project on github. the way you handle websocket
   reconnection is sick. im building something similar, mind if i
   pick ur brain for 5 min?"

2. "Hi Priya, Kunal connected us. I worked on the data pipeline at
   onfinance for a bit and I think we might have overlapping interests.
   Let me know if you're free for a quick chat."

3. "yo just shipped the MVP. 48 hours, zero sleep, runs in prod.
   check it: [link]. feedback welcome."
```

### Step 2: Voice Analysis
The system extracts your voice fingerprint:

| Trait | Your Pattern |
|---|---|
| Formality | Low-Medium (uses "ur", "yo", informal greetings) |
| Sentence length | Short (avg 12 words) |
| Contractions | Always |
| Emoji usage | Rare |
| CTA style | Ultra-casual ("mind if i...?", "let me know") |
| Capitalization | Inconsistent (authentic) |

### Step 3: Few-Shot Prompt Injection
Your voice samples are injected into the message-gen LLM prompt as few-shot examples:

```
System: You are generating outreach messages for a user.
The user writes in a casual, direct style. Short sentences.
Uses lowercase naturally. Contractions always. No corporate speak.

Here are examples of how this user actually writes:
[voice sample 1]
[voice sample 2]
[voice sample 3]

Now generate a message to [Target] about [Topic] in THIS user's voice.
```

## Advanced: Style Overrides

You can override the voice for specific scenarios:

```
Generate a message to a VP at PayPal.
Override voice: more formal than usual. Keep it under 50 words.
Still me, just dialed up slightly.
```

The system interpolates between your natural voice and the formality level requested.

## Tips

1. **Don't try to sound "professional."** Sound like yourself. Authenticity converts.
2. **Provide real samples, not polished ones.** Typos and lowercase are features, not bugs.
3. **Update your samples every 6 months.** Your voice evolves.
4. **Different voices for different channels.** Your LinkedIn voice might be slightly more formal than your WhatsApp voice. Provide samples for each.
