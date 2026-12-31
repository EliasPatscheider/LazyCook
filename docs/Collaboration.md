# Collaboration

[Home](Home.md)

## Working agreements

- Answer questions directly in the first sentence. Add technical details and recommendations where useful.
- Use South Tyrol, Italy as the default regional context.
- Write all vault content, titles and file names in English. Update the relevant notes alongside each change, explain decisions and summarize completed work in the project log.
- Only run read-only database queries. Prepare write scripts and migrations as files for Elias to execute. This also applies to local test databases.
- Run routine, low-risk shell commands independently. Always ask Elias before running risky commands.

## Interface preferences

Avoid pop-ups and dialogs. Use inline feedback or a dedicated page. Keep unambiguous actions icon-only except on the recipe detail page. On that page pair icons with visible labels, a matching outline and a lightly tinted background. Use neutral or primary colors for actions and reserve the error color for deleting a recipe. For risky or destructive actions, use a press-and-hold control with subtle progress feedback. Keep the duration available to screen readers. Releasing early or moving away must cancel the action.

## Performance comparisons

Prioritize responsiveness and efficient memory use. Elias prefers the faster option even when the gain is small and the code is more complex.

When choosing between a simpler implementation and a potentially faster one, follow these steps.

1. Implement both versions and check that they produce equivalent results.
2. Benchmark both in optimized builds with the same representative inputs and environment. Repeat runs to distinguish small gains from measurement noise.
3. Share the benchmark command, inputs, timings, variation and relevant memory measurements. Explain the maintenance cost and flag inconclusive results.
4. Let Elias choose which version to keep before finalizing the change. Record the decision and supporting measurements.
