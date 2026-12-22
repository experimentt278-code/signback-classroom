# SignBack Classroom

Signed practice for interpreting students, with a qualified signer in the loop.

A teacher sets a short vocabulary lesson. Each student signs one clip per term and attaches it. A qualified signer watches every clip, writes back what the student actually signed, confirms it or sends it back with one thing to fix. The student sees the signer's words, never a machine's guess. The teacher sees who is ready.

Built for the Agora Edtech Sprint (VisionTech), December 2026.

## What is new here, and what came from SignBack

SignBack, built earlier in December for the Sign-Speak IRIS 5 hackathon, is a signer-review tool: it takes a short ASL clip, produces a draft in English, renders the draft back into signing so the signer can check what the machine believes they said, and only hands on a confirmed line. Its consent gate and its review-before-publish step are the foundation of this product, and the disclosure is deliberate: this entry reuses that work rather than pretending to start from nothing.

What is new in this repository: the classroom workflow (teacher lesson, per-item student submissions, item-level feedback, progress for the teacher), the three-role interface, the glossary, the progress view, a named reviewer with a four-point rubric, a review-to-resubmission loop, the "needs reteaching" ranking, and a reference clip per term shown beside the student's clip while the signer works.

## What it deliberately does not do

It does not recognise sign language automatically. In a two-day build, an automatic recogniser would either be a demo that only works on one recorded clip or a claim we cannot support, and for assessment the difference between "probably right" and "right" matters. The human review step is the product decision, not a shortcut.

## Run it

Static site, no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8899
```

Then open http://127.0.0.1:8899/. Use the Teacher / Student / Signer buttons to move between the three views. State lives in the browser's localStorage; clips never leave the machine.

## Honest limits

- Single-device prototype. There is no server, no accounts and no authentication.
- Clips are held in the browser session; they are not uploaded or stored.
- Sample submissions are labelled as samples.
- Pricing and market claims in the pitch are proposals, not validated demand.
